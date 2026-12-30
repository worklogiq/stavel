import { guardFreshAuthoring } from './authoring-version.service.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fixturePlan, rootFixture, read, write } from '../migration/migration.fixture.js';
import { applyPlan, recover } from '../migration/migration.service.js';
import { directoryInputs, transitionsFor, snapshotHash } from '../migration/snapshot.service.js';
import { saveJournal } from '../migration/journal.service.js';
import { migrationLock } from '../migration/coordination.service.js';
import type { Journal } from '../migration/migration.types.js';
import { planDigest } from './plan-digest.service.js';

const value = '# Historical member\n\n<!-- mdcomposer:meta\nkind: story\nstate: draft\n-->\n';
test('current and unclassified saved story creation cannot be applied, even by generic migration', () => {
  for (const [path, body] of [
    ['team/custom.md', value],
    ['design/packet.manifest.json', JSON.stringify({ stories: ['custom.md'] })],
  ]) {
    const root = rootFixture(),
      plan = fixturePlan(root, [{ kind: 'create', path, value: body }]);
    assert.throws(() => guardFreshAuthoring(plan), /retired/);
    assert.throws(
      () => applyPlan(plan),
      path.endsWith('.md') ? /retired/ : /invalid review subject/,
    );
    delete plan.authoringVersion;
    plan.id = planDigest(plan);
    assert.throws(
      () => guardFreshAuthoring(plan),
      path.endsWith('.md') ? /Unclassified/ : /retired/,
    );
    assert.throws(
      () => applyPlan(plan),
      path.endsWith('.md') ? /Unclassified/ : /invalid review subject/,
    );
    assert(!fs.existsSync(root));
  }
});
test('exact old journal can finish or restore after cutover without enabling a fresh preview', () => {
  for (const direction of ['before', 'after'] as const) {
    const root = rootFixture(),
      path = 'legacy.md',
      plan = fixturePlan(root, [{ kind: 'create', path, value }]);
    delete plan.authoringVersion;
    plan.id = planDigest(plan);
    const name = '.stavel/journals/' + plan.id + '.json';

    const files = transitionsFor(plan);
    const journal: Journal = {
      schemaVersion: 1,
      plan,
      state: 'applying',
      files,
      completedPaths: [],
      createdDirectories: [],
      directoryInputs: directoryInputs(root, files),
    };
    journal.snapshotSha256 = snapshotHash(journal);
    saveJournal(root, name, journal);
    assert.throws(() => recover({ root, journal: name }, 'after'), /writer lock/);
    migrationLock(root, plan, name);
    recover({ root, journal: name }, direction);
    assert.equal(read(root, path)?.toString(), direction === 'after' ? value : undefined);
    if (direction === 'before') assert.throws(() => applyPlan(plan), /Unclassified/);
  }
});
test('legacy decision writers cannot downgrade, erase or detach history', () => {
  const root = rootFixture(),
    path = '.stavel-config/custom.json';
  write(root, path, JSON.stringify({ schemaVersion: 2, reviewRef: 'history.json', decisions: [] }));
  for (const version of [2, 6] as const) {
    for (const replacement of [
      undefined,
      { schemaVersion: 1, decisions: [] },
      { schemaVersion: 2, decisions: [] },
    ]) {
      const plan = fixturePlan(root, [
        replacement
          ? { kind: 'update', path, value: JSON.stringify(replacement) }
          : { kind: 'delete', path },
      ]);
      plan.schemaVersion = version;
      plan.id = planDigest(plan);
      assert.throws(() => applyPlan(plan), /downgrade/);
      assert.match(read(root, path)!.toString(), /history.json/);
    }
  }
});

test('rewrites, moves and unrelated tombstones cannot create replacement stories', () => {
  for (const original of [value, '# Guide']) {
    const root = rootFixture(),
      path = 'out.md',
      replacement = value + 'Changed';
    write(root, path, original);
    for (const plan of [
      fixturePlan(root, [{ kind: 'update', path, value: replacement }]),
      fixturePlan(root, [{ kind: 'move', from: path, path: 'other.md', value: replacement }]),
      fixturePlan(root, [
        { kind: 'delete', path },
        { kind: 'create', path: 'sub/out.md', value: replacement },
      ]),
    ])
      assert.throws(() => applyPlan(plan), /retired/);
    assert.equal(read(root, path)?.toString(), original);
  }
});
