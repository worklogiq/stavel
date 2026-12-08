import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { applyPlan, rollbackMigration, resumeMigration } from '../migration/migration.service.js';
import {
  philosophyPlanningFixture,
  philosophyTemplate,
  requiredPhilosophyPlan,
  writePhilosophyFile,
} from './philosophy-planning.fixture.js';
import { planPhilosophyPack } from './philosophy-planning.service.js';
import { readPhilosophyLock } from './philosophy-lock.service.js';
import { inspectPhilosophyStatus } from './philosophy-status.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { jsonText } from '../filesystem/filesystem.service.js';
import type {
  PhilosophyPackPlanningOptions,
  PhilosophyPackPlanningResult,
} from './philosophy-planning.types.js';

function reviewed(options: PhilosophyPackPlanningOptions, result: PhilosophyPackPlanningResult) {
  assert.equal(result.state, 'review-required');
  if (result.state !== 'review-required') throw new Error('Expected exact selection review');
  options.semanticReviews = result.proposals.map((proposal) => ({
    id: proposal.id,
    target: proposal.target,
    sha256: proposal.reviewSha256,
    source: 'test:reviewed-concrete-selection-migration',
  }));
  return requiredPhilosophyPlan(planPhilosophyPack(options));
}

test('explicit same-revision selection addition expands the closure without replacing accepted version bytes', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const update = fixture.options('update');
  update.selections.push({
    id: 'testing',
    target: 'docs/internal/philosophies/testing.philosophy.md',
    template: philosophyTemplate,
  });
  update.selectionMigration = { source: 'user:explicit-addition', retainedRemovals: [] };
  const plan = reviewed(update, planPhilosophyPack(update));
  applyPlan(plan);
  const targets = update.selections.map((item) => path.join(fixture.root, item.target));
  const bytes = targets.map((file) => fs.readFileSync(file));
  const times = targets.map((file) => fs.statSync(file).mtimeMs);
  assert.throws(() => applyPlan(plan), /stale source inventory/);
  assert.equal(
    resumeMigration({ root: fixture.root, journal: `.stavel/journals/${plan.id}.json` }).state,
    'complete',
  );
  const replan = requiredPhilosophyPlan(
    planPhilosophyPack({ ...update, selectionMigration: undefined, semanticReviews: undefined }),
  );
  assert.equal(replan.operations.length, 0);
  applyPlan(replan);
  for (const [index, target] of targets.entries()) {
    assert.deepEqual(fs.readFileSync(target), bytes[index]);
    assert.equal(fs.statSync(target).mtimeMs, times[index]);
  }
  assert.deepEqual(
    readPhilosophyLock(fixture.root).packs[0].selections.map((item) => item.id),
    ['design', 'testing'],
  );
  assert.equal(inspectPhilosophyStatus({ root: fixture.root }).state, 'intact');
});

test('selection migration refuses standing policy conflicts until desired maps are explicitly aligned', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const update = fixture.options('update');
  update.selections.push({
    id: 'testing',
    target: 'docs/testing.md',
    template: philosophyTemplate,
  });
  update.selectionMigration = { source: 'user:add-with-aligned-policy', retainedRemovals: [] };
  const config = {
    ...locateDistribution().config,
    philosophies: {
      packs: [
        {
          id: fixture.manifest.id,
          source: { repository: update.source.repository, ref: update.source.ref },
          selections: fixture.options().selections.map(({ id, target }) => ({ id, target })),
        },
      ],
    },
  };
  const policyFile = 'stavel.config.json';
  writePhilosophyFile(fixture.root, policyFile, jsonText(config));
  const lock = fs.readFileSync(path.join(fixture.root, '.stavel-config/philosophies.lock.json'));
  assert.throws(() => planPhilosophyPack(update), /conflicts with standing policy/);
  assert.deepEqual(
    fs.readFileSync(path.join(fixture.root, '.stavel-config/philosophies.lock.json')),
    lock,
  );
  assert.equal(fs.existsSync(path.join(fixture.root, 'docs/testing.md')), false);
  config.philosophies.packs[0].selections = update.selections.map(({ id, target }) => ({
    id,
    target,
  }));
  writePhilosophyFile(fixture.root, policyFile, jsonText(config));
  applyPlan(reviewed(update, planPhilosophyPack(update)));
  const removal = fixture.options('update');
  removal.selections = [];
  removal.selectionMigration = {
    source: 'user:retire-with-aligned-policy',
    retainedRemovals: update.selections.map(({ id, target }) => ({ id, target })),
  };
  assert.throws(() => planPhilosophyPack(removal), /conflicts with standing policy/);
  config.philosophies.packs = [];
  writePhilosophyFile(fixture.root, policyFile, jsonText(config));
  applyPlan(reviewed(removal, planPhilosophyPack(removal)));
  assert.deepEqual(readPhilosophyLock(fixture.root).packs, []);
});

test('retiring one pack preserves other accepted locks, dirty authored policies and all source caches', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const first = fixture.options();
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(first)));
  const firstPack = readPhilosophyLock(fixture.root).packs[0];
  fixture.manifest.id = 'another.pack';
  fixture.advance('1.0.0');
  const second = fixture.options();
  second.selections[0].target = 'docs/another.philosophy.md';
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(second)));
  fs.appendFileSync(
    path.join(fixture.root, second.selections[0].target),
    '\nPreserve concurrent authored work.\n',
  );
  const before = fs.readFileSync(path.join(fixture.root, second.selections[0].target));
  const secondPack = readPhilosophyLock(fixture.root).packs.find(
    (item) => item.id === 'another.pack',
  )!;
  fixture.git('checkout', first.source.revision);
  const removal: PhilosophyPackPlanningOptions = {
    ...first,
    mode: 'update',
    selections: [],
    selectionMigration: {
      source: 'user:retire-first-pack',
      retainedRemovals: first.selections.map(({ id, target }) => ({ id, target })),
    },
  };
  applyPlan(reviewed(removal, planPhilosophyPack(removal)));
  assert.deepEqual(readPhilosophyLock(fixture.root).packs, [secondPack]);
  assert.deepEqual(fs.readFileSync(path.join(fixture.root, second.selections[0].target)), before);
  for (const pack of [firstPack, secondPack])
    assert.ok(fs.existsSync(path.join(fixture.root, pack.cachePath, 'philosophy-pack.json')));
});

test('addition over existing unmanaged policy requires its own exact reconciliation review', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const target = 'docs/internal/philosophies/testing.philosophy.md';
  writePhilosophyFile(
    fixture.root,
    target,
    '# Existing policy\n\nKeep accepted testing obligation.\n',
  );
  const update = fixture.options('update');
  update.selections.push({
    id: 'testing',
    target,
    template: philosophyTemplate + '\nKeep accepted testing obligation.\n',
  });
  update.selectionMigration = { source: 'user:explicit-addition', retainedRemovals: [] };
  const proposal = planPhilosophyPack(update);
  assert.equal(proposal.state, 'review-required');
  if (proposal.state !== 'review-required') return;
  assert.equal(
    proposal.proposals.find((item) => item.id === 'testing')?.reason,
    'existing-unmanaged-policy',
  );
  applyPlan(reviewed(update, proposal));
  assert.match(
    fs.readFileSync(path.join(fixture.root, target), 'utf8'),
    /Keep accepted testing obligation/,
  );
  assert.throws(() => planPhilosophyPack(update), /actual update selection change/);
});

test('partial retirement preserves local bytes and binds every retirement into remaining reviews', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const both = fixture.options();
  both.selections.push({
    id: 'testing',
    target: 'docs/internal/philosophies/testing.philosophy.md',
    template: philosophyTemplate,
  });
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(both)));
  fs.appendFileSync(
    path.join(fixture.root, fixture.target),
    '\r\nAuthored obligation and exception retained.\r\n',
  );
  const update = fixture.options('update');
  update.selections = both.selections.filter((item) => item.id === 'testing');
  update.selectionMigration = {
    source: 'user:retain-design-locally',
    retainedRemovals: [{ id: 'design', target: fixture.target }],
  };
  const first = planPhilosophyPack(update);
  assert.equal(first.state, 'review-required');
  if (first.state !== 'review-required') return;
  const testingProof = first.proposals.find((item) => item.id === 'testing')!;
  assert.equal(testingProof.reason, 'selection-mapping-change');
  fs.appendFileSync(
    path.join(fixture.root, fixture.target),
    '\nAnother actual authored requirement.\n',
  );
  update.semanticReviews = first.proposals.map((item) => ({
    id: item.id,
    target: item.target,
    sha256: item.reviewSha256,
    source: 'test:old-proof',
  }));
  const stale = planPhilosophyPack(update);
  assert.equal(stale.state, 'review-required');
  if (stale.state !== 'review-required') return;
  assert.notEqual(
    stale.proposals.find((item) => item.id === 'testing')!.reviewSha256,
    testingProof.reviewSha256,
  );
  applyPlan(reviewed(update, stale));
  const text = fs.readFileSync(path.join(fixture.root, fixture.target), 'utf8');
  assert.match(text, /# Design/);
  assert.ok(
    text.endsWith(
      '\r\nAuthored obligation and exception retained.\r\n\nAnother actual authored requirement.\n',
    ),
  );
  assert.deepEqual(
    readPhilosophyLock(fixture.root).packs[0].selections.map((item) => item.id),
    ['testing'],
  );
});

test('selection changes require exact explicit provenance and removal sets, and additions require templates', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const removal = fixture.options('update');
  removal.selections = [];
  assert.throws(() => planPhilosophyPack(removal), /preservation migration/);
  removal.selectionMigration = {
    source: ' ',
    retainedRemovals: [{ id: 'design', target: fixture.target }],
  };
  assert.throws(() => planPhilosophyPack(removal), /real source/);
  removal.selectionMigration = { source: 'user:remove', retainedRemovals: [] };
  assert.throws(() => planPhilosophyPack(removal), /exactly match/);
  removal.selectionMigration.retainedRemovals = [
    { id: 'design', target: fixture.target },
    { id: 'design', target: fixture.target },
  ];
  assert.throws(() => planPhilosophyPack(removal), /exactly match/);
  const addition = fixture.options('update');
  addition.selections.push({ id: 'testing', target: 'docs/testing.md' });
  addition.selectionMigration = { source: 'user:add', retainedRemovals: [] };
  assert.throws(() => planPhilosophyPack(addition), /explicit authored template/);
  addition.mode = 'adopt';
  assert.throws(() => planPhilosophyPack(addition), /explicit update/);
});

test('retargets, removed target reuse, case-fold aliases and source caches refuse without mutation', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const before = fs.readFileSync(path.join(fixture.root, fixture.target));
  const retarget = fixture.options('update');
  retarget.selections[0].target = 'docs/retargeted.md';
  retarget.selectionMigration = { source: 'user:unsupported-retarget', retainedRemovals: [] };
  assert.throws(() => planPhilosophyPack(retarget), /retarget/);
  for (const target of [
    fixture.target,
    fixture.target.toUpperCase(),
    `${fixture.target}/child.md`,
    'Tools/Vendor/Philosophies/forbidden.md',
  ]) {
    const reuse = fixture.options('update');
    reuse.selections = [{ id: 'testing', target, template: philosophyTemplate }];
    reuse.selectionMigration = {
      source: 'user:unsupported-reuse',
      retainedRemovals: [{ id: 'design', target: fixture.target }],
    };
    assert.throws(
      () => planPhilosophyPack(reuse),
      /duplicate|collision|parent|outside the source cache/,
    );
  }
  assert.deepEqual(fs.readFileSync(path.join(fixture.root, fixture.target)), before);
});

test('same-version selection changes pin the old revision; versioned additions remain supported', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  writePhilosophyFile(
    fixture.packRoot,
    'testing.md',
    '# Testing\n\nPreviously unselected content changed.\n',
  );
  fixture.advance('1.0.0');
  const changed = fixture.options('update');
  changed.selections.push({
    id: 'testing',
    target: 'docs/testing.md',
    template: philosophyTemplate,
  });
  changed.selectionMigration = { source: 'user:add', retainedRemovals: [] };
  assert.throws(() => planPhilosophyPack(changed), /prior immutable revision/);
  fixture.advance('1.1.0');
  changed.source = fixture.options('update').source;
  applyPlan(reviewed(changed, planPhilosophyPack(changed)));
  assert.equal(readPhilosophyLock(fixture.root).packs[0].version, '1.1.0');
  const otherRepository = fixture.options('update');
  otherRepository.source.repository = 'different/repository';
  assert.throws(() => planPhilosophyPack(otherRepository), /preservation migration|repository/);
});

test('old cache and envelope integrity refuse before new Git source validation or selection effects', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const pack = readPhilosophyLock(fixture.root).packs[0];
  const support = path.join(fixture.root, pack.cachePath, 'support.md');
  const accepted = fs.readFileSync(support);
  fs.writeFileSync(support, '# Corrupt cache\n');
  writePhilosophyFile(fixture.packRoot, 'testing.md', '# Uncommitted new source\n');
  const update = fixture.options('update');
  update.selections.push({
    id: 'testing',
    target: 'docs/testing.md',
    template: philosophyTemplate,
  });
  update.selectionMigration = { source: 'user:add', retainedRemovals: [] };
  assert.throws(() => planPhilosophyPack(update), /integrity mismatch/);
  fs.writeFileSync(support, accepted);
  fs.appendFileSync(path.join(fixture.root, fixture.target), '');
  const text = fs.readFileSync(path.join(fixture.root, fixture.target), 'utf8');
  fs.writeFileSync(
    path.join(fixture.root, fixture.target),
    text.replace('# Design', '# Edited managed rule'),
  );
  assert.throws(() => planPhilosophyPack(update), /managed content changed/);
});

test('retirement plans refuse stale local policy and recover offline after interruption', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const original = fs.readFileSync(path.join(fixture.root, fixture.target));
  const update = fixture.options('update');
  update.selections = [];
  update.selectionMigration = {
    source: 'user:retain-local',
    retainedRemovals: [{ id: 'design', target: fixture.target }],
  };
  const plan = reviewed(update, planPhilosophyPack(update));
  fs.appendFileSync(path.join(fixture.root, fixture.target), '\nConcurrent authored edit.\n');
  assert.throws(() => applyPlan(plan), /stale/);
  fs.writeFileSync(path.join(fixture.root, fixture.target), original);
  fs.renameSync(fixture.packRoot, `${fixture.packRoot}-unavailable`);
  assert.throws(() => applyPlan(plan, { failAfterOperations: 1 }), /injected filesystem failure/);
  const journal = `.stavel/journals/${plan.id}.json`;
  assert.equal(resumeMigration({ root: fixture.root, journal }).state, 'complete');
  assert.equal(rollbackMigration({ root: fixture.root, journal }).state, 'rolled-back');
  assert.deepEqual(fs.readFileSync(path.join(fixture.root, fixture.target)), original);
});

test('all-selection removal retains complete local policy and caches, dropping only its lock record', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const old = readPhilosophyLock(fixture.root).packs[0];
  const before = fs.readFileSync(path.join(fixture.root, fixture.target), 'utf8');
  const update = fixture.options('update');
  update.selections = [];
  update.selectionMigration = {
    source: 'user:retain-ordinary-local-policy',
    retainedRemovals: [{ id: 'design', target: fixture.target }],
  };
  const plan = reviewed(update, planPhilosophyPack(update));
  assert.equal(
    plan.operations.some((operation) => operation.kind === 'delete'),
    false,
  );
  applyPlan(plan);
  const after = fs.readFileSync(path.join(fixture.root, fixture.target), 'utf8');
  assert.match(after, /# Design/);
  assert.match(after, /## Local additions/);
  assert.doesNotMatch(after, /<!-- @include\(|mdcomposer:include:(?:start|end)/);
  assert.ok(before.includes('# Design'));
  assert.deepEqual(readPhilosophyLock(fixture.root).packs, []);
  assert.ok(fs.existsSync(path.join(fixture.root, old.cachePath, 'design.md')));
  assert.equal(inspectPhilosophyStatus({ root: fixture.root }).state, 'not-adopted');
  const applied = resumeMigration({
    root: fixture.root,
    journal: `.stavel/journals/${plan.id}.json`,
  });
  assert.equal(applied.state, 'complete');
  assert.equal(
    rollbackMigration({ root: fixture.root, journal: `.stavel/journals/${plan.id}.json` }).state,
    'rolled-back',
  );
  assert.equal(fs.readFileSync(path.join(fixture.root, fixture.target), 'utf8'), before);
  assert.equal(inspectPhilosophyStatus({ root: fixture.root }).state, 'intact');
});
