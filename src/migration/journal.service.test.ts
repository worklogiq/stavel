import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import type { MigrationPlan } from '../framework.types.js';
import { successorFixture } from '../lifecycle/successor.fixture.js';
import { planDigest } from '../planning/plan-digest.service.js';
import { writerLockName } from './coordination.service.js';
import { readJournal } from './journal.service.js';
import { hash, read, rootFixture, write } from './migration.fixture.js';
import { applyPlan, resumeMigration, rollbackMigration } from './migration.service.js';
import { selectionStage } from './transition.service.js';
import { snapshotHash } from './snapshot.service.js';

if (process.env.STAVEL_SUCCESSOR_TEST_INPUT) {
  const plan = JSON.parse(fs.readFileSync(process.env.STAVEL_SUCCESSOR_TEST_INPUT, 'utf8'));
  assert.throws(
    () => applyPlan(plan, { failAfterOperations: plan.operations.length - 1 }),
    /injected filesystem failure/,
  );
  process.exit(73);
}

function fixture(t: TestContext) {
  const root = rootFixture();
  t.after(() => fs.rmSync(path.dirname(root), { recursive: true, force: true }));
  const plan = successorFixture(root);
  const tracker = plan.successorSelection!.trackerPath;
  const original = read(root, tracker)!;
  const candidate = plan.operations.find((op) => op.path.endsWith('/packet.manifest.json'))!;
  const journal = `.stavel/journals/${plan.id}.json`;
  return { plan, root, tracker, original, candidate, recovery: { root, journal } };
}

function assertApplied(plan: MigrationPlan) {
  for (const op of plan.operations) assert.equal(hash(read(plan.root, op.path)!), op.afterHash);
  assert.equal(read(plan.root, writerLockName), null);
}

test('selection publishes the tracker last even when the path sorts before candidate files', (t) => {
  const { plan, root, tracker, original, candidate, recovery } = fixture(t);
  assert.ok(tracker.localeCompare(candidate.path, 'en') < 0);
  assert.equal(applyPlan(plan, { dryRun: true }).changed, plan.operations.length);
  assert.deepEqual(read(root, tracker), original);
  assert.equal(read(root, candidate.path), null);
  applyPlan(plan);
  const { journal } = readJournal(root, recovery.journal);
  assert.equal(journal.files.at(-1)?.path, tracker);
  assert.equal(journal.completedPaths.at(-1), tracker);
  assertApplied(plan);
  rollbackMigration(recovery);
  assert.deepEqual(read(root, tracker), original);
  for (const op of plan.operations)
    if (op.path !== tracker) assert.equal(read(root, op.path), null);
});

test('restart after selection validation must read the candidate again before publishing', (t) => {
  const { root, plan, tracker, original, candidate, recovery } = fixture(t);
  const input = path.join(path.dirname(root), 'selector.json');
  fs.writeFileSync(input, JSON.stringify(plan));
  const child = spawnSync(process.execPath, [process.argv[1]], {
    env: { ...process.env, STAVEL_SUCCESSOR_TEST_INPUT: input },
    encoding: 'utf8',
    timeout: 30000,
  });
  assert.equal(child.status, 73, child.stderr);
  assert.deepEqual(read(root, tracker), original);
  assert.equal(hash(read(root, candidate.path)!), candidate.afterHash);
  const stage = selectionStage(plan.id, tracker);
  write(
    root,
    stage,
    Buffer.from(plan.operations.find((op) => op.path === tracker)!.content!, 'base64'),
  );
  const load = fs.readFileSync;
  try {
    // Reject decoding the on-disk manifest without changing its raw bytes.
    // Checksums or a cached plan alone cannot observe a new reader failure.
    fs.readFileSync = ((...args: Parameters<typeof load>) => {
      const bytes = load(...args);
      if (args[0] === path.join(root, candidate.path) && Buffer.isBuffer(bytes))
        bytes.toString = () => '{';
      return bytes;
    }) as typeof load;
    assert.throws(() => resumeMigration(recovery), /packet manifest is invalid JSON/);
  } finally {
    fs.readFileSync = load;
  }
  assert.deepEqual(read(root, tracker), original);
  assert.equal(resumeMigration(recovery).state, 'complete');
  assert.equal(read(root, stage), null);
  assertApplied(plan);
});

for (const point of ['before-create', 'during-creation', 'after-publication'] as const) {
  test(`interrupted selection: ${point} resumes one checked transaction`, (t) => {
    const { plan, tracker, root, original, recovery } = fixture(t);
    const limit =
      point === 'before-create' ? 0 : point === 'during-creation' ? 1 : plan.operations.length;
    assert.throws(
      () => applyPlan(plan, { failAfterOperations: limit }),
      /injected filesystem failure/,
    );
    assert.ok(read(root, writerLockName));
    if (point === 'after-publication') assert.notDeepEqual(read(root, tracker), original);
    else assert.deepEqual(read(root, tracker), original);
    assert.equal(resumeMigration(recovery).state, 'complete');
    assertApplied(plan);
    assert.equal(resumeMigration(recovery).state, 'complete');
    assertApplied(plan);
  });
}

test('recovery refuses reordered selector transitions even if the snapshot is recomputed', (t) => {
  const { plan, root, recovery, tracker, original } = fixture(t);
  assert.throws(() => applyPlan(plan, { failAfterOperations: 0 }), /injected filesystem failure/);
  const { journal } = readJournal(root, recovery.journal);
  journal.files.unshift(journal.files.pop()!);
  journal.snapshotSha256 = snapshotHash(journal);
  write(root, recovery.journal, JSON.stringify(journal));
  assert.throws(() => resumeMigration(recovery), /publication order/);
  assert.deepEqual(read(root, tracker), original);
});

test('intervening edits or disappearance of an acknowledged candidate prevent recovery', (t) => {
  const { root, plan, candidate, recovery, tracker, original } = fixture(t);
  assert.throws(
    () => applyPlan(plan, { failAfterOperations: plan.operations.length - 1 }),
    /injected filesystem failure/,
  );
  const expected = read(root, candidate.path)!;
  write(root, candidate.path, 'manual edit');
  for (const recover of [resumeMigration, rollbackMigration]) {
    assert.throws(() => recover(recovery), /user work changed/);
    assert.equal(read(root, candidate.path)?.toString(), 'manual edit');
  }
  fs.unlinkSync(path.join(root, candidate.path));
  assert.throws(() => resumeMigration(recovery), /inconsistent successor/);
  assert.deepEqual(read(root, tracker), original);
  write(root, candidate.path, expected);
  assert.equal(rollbackMigration(recovery).state, 'rolled-back');
  assert.deepEqual(read(root, tracker), original);
});

test('a selector plan cannot silently fall back to ordinary migration or omit selection', (t) => {
  const { plan, root, tracker, original } = fixture(t);
  for (const item of [
    { ...plan, schemaVersion: 4 as const },
    { ...plan, successorSelection: undefined },
    { ...plan, operations: plan.operations.filter((op) => op.path !== tracker) },
  ]) {
    item.id = planDigest(item);
    assert.throws(() => applyPlan(item), /successor selection/);
  }
  assert.equal(read(root, writerLockName), null);
  assert.deepEqual(read(root, tracker), original);
});
