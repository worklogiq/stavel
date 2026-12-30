import { saveJournal } from './journal.service.js';
import { transitionsFor, directoryInputs, snapshotHash } from './snapshot.service.js';
import type { Journal } from './migration.types.js';
import { rollbackMigration } from './migration.service.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { fixturePlan, rootFixture, write, snapshot } from './migration.fixture.js';
import { applyPlan } from './migration.service.js';
import { planDigest } from '../planning/plan-digest.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import { CONFIGURATION_ENTRYPOINT as entry } from '../configuration/configuration-schema.service.js';

const history = '.stavel-config/team/history.json',
  topic = '.stavel-config/answers.json';
const original = JSON.stringify({
  schemaVersion: 2,
  decisions: [],
  reviewRef: 'team/history.json',
});
const body = JSON.stringify({ schemaVersion: 1, changeReviews: [] });
test('ordinary migration cannot detach, replace, move or downgrade the history owner', () => {
  const root = rootFixture();
  write(root, entry, JSON.stringify({ schemaVersion: 1, topics: { decisions: 'answers.json' } }));
  write(root, topic, original);
  write(root, history, '{corrupt');
  const before = snapshot(root);
  for (const plan of [
    fixturePlan(root, [{ kind: 'update', path: history, value: body }]),
    fixturePlan(root, [{ kind: 'delete', path: history }]),
    fixturePlan(root, [{ kind: 'move', from: history, path: 'elsewhere.json', value: body }]),
    fixturePlan(root, [{ kind: 'delete', path: entry }]),
    fixturePlan(root, [
      { kind: 'update', path: entry, value: JSON.stringify({ schemaVersion: 1, topics: {} }) },
    ]),
    fixturePlan(root, [
      { kind: 'update', path: topic, value: original.replace('team/history', 'other') },
    ]),
    fixturePlan(root, [{ kind: 'move', from: topic, path: 'unowned.json', value: original }]),
  ]) {
    plan.schemaVersion = 6;
    plan.id = planDigest(plan);
    assert.throws(() => applyPlan(plan), /review history/);
    assert.deepEqual(snapshot(root), before);
  }
  // Unrelated configuration updates don't attempt to decode a malformed sidecar.
  const other = fixturePlan(root, [
    { kind: 'create', path: '.stavel-config/unrelated.json', value: '{}' },
  ]);
  assert.equal(applyPlan(other, { dryRun: true }).ok, true);
  assert.deepEqual(snapshot(root), before);
});
test('old writers refuse history-only schema and serialized approval cannot grant a fresh write', () => {
  const root = rootFixture();
  const plan = mutationPlan({
    root,
    alignment: { confirmed: true, instruction: 'test-only' },
    changes: [{ path: history, content: body, reason: 'test approved owner' }],
  });
  assert.equal(plan.schemaVersion, 6);
  assert.throws(() => applyPlan(plan), /review history/);
  plan.decisions.changeReview = {
    history,
    authority: 'test-only',
    approval: '0'.repeat(64),
    distribution: '1'.repeat(64),
  };
  plan.id = planDigest(plan);
  assert.throws(() => applyPlan(JSON.parse(JSON.stringify(plan))), /approved batch/);
  assert.deepEqual(snapshot(root), {});
});

test('a generic rollback cannot inject a review reference or history from a substituted before image', () => {
  const root = rootFixture();
  for (const [path, old] of [
    [topic, original],
    [history, body],
  ]) {
    write(root, path, old);
    const plan = fixturePlan(root, [{ kind: 'update', path, value: '{}' }]);
    plan.schemaVersion = 6;
    plan.id = planDigest(plan);
    const files = transitionsFor(plan);
    const journal: Journal = {
      schemaVersion: 1,
      state: 'complete',
      plan,
      files,
      createdDirectories: [],
      completedPaths: [path],
      directoryInputs: directoryInputs(root, files),
    };
    journal.snapshotSha256 = snapshotHash(journal);
    const name = '.stavel/journals/' + plan.id + '.json';
    saveJournal(root, name, journal);
    write(root, path, '{}');
    const stable = snapshot(root);
    assert.throws(() => rollbackMigration({ root, journal: name }), /review history/);
    assert.deepEqual(snapshot(root), stable);
  }
});
