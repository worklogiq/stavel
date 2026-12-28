import test from 'node:test';
import assert from 'node:assert/strict';
import { pins } from './subject-pins.fixture.js';
import { applyPlan, resumeMigration, rollbackMigration } from '../migration/migration.service.js';
import { planPhilosophyPack } from './philosophy-planning.service.js';
import { inspectPhilosophyStatus } from './philosophy-status.service.js';
import { philosophyLockPath, readPhilosophyLock, pinFor } from './philosophy-lock.service.js';
import { requiredPhilosophyPlan } from './philosophy-planning.fixture.js';

test('selective journal restores content and pins, preserves authored additions and verifies replay', (t) => {
  const f = pins(t),
    { root, options, target, other, read, write, text, local, publish } = f;
  const preview = () => requiredPhilosophyPlan(planPhilosophyPack(options('update')));
  const a = options().source;
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(options())));
  const oldLock = read(philosophyLockPath),
    names = read(other);
  const additions = 'Keep local test data synthetic.\r\n';
  const old = read(target).replace('## Scoped exceptions', additions + '\n## Scoped exceptions');
  local(target, old);
  write('tests.md', text + '\nVerify denial.\n');
  write('names.md', '# Names\n\nDo not silently advance.\n');
  const revision = publish('2.0.0');
  const stale = preview();
  local(philosophyLockPath, oldLock + '\n');
  assert.throws(() => applyPlan(stale), /stale|changed|input/i);
  local(philosophyLockPath, oldLock);
  local(target, old.replace('Keep diagnostics private', 'Edited generated text'));
  assert.throws(() => preview(), /managed content/);
  local(target, old);
  const p = preview(),
    lockIndex = p.operations.findIndex((op) => op.path === philosophyLockPath);
  assert.ok(lockIndex > p.operations.findIndex((op) => op.path === target));
  const journal = '.stavel/journals/' + p.id + '.json';
  assert.throws(() => applyPlan(p, { failAfterOperations: lockIndex }), /injected/);
  assert.equal(read(philosophyLockPath), oldLock);
  assert.match(read(target), /Verify denial/);
  assert.equal(inspectPhilosophyStatus({ root }).state, 'invalid');
  assert.ok(rollbackMigration({ root, journal }).ok);
  assert.equal(read(target), old);
  assert.equal(read(philosophyLockPath), oldLock);
  const repeat = preview();
  assert.throws(() => applyPlan(repeat, { failAfterOperations: lockIndex }), /injected/);
  assert.ok(resumeMigration({ root, journal: '.stavel/journals/' + repeat.id + '.json' }).ok);
  assert.equal(read(other), names);
  assert.ok(read(target).includes(additions));
  const pack = readPhilosophyLock(root).packs[0];
  assert.equal(pinFor(pack, 'tests').source.revision, revision);
  assert.equal(pinFor(pack, 'names').source.revision, a.revision);
  assert.equal(pack.selectionProfile?.source.revision, a.revision);
  assert.ok(pack.omissions?.some((o) => o.scope === 'apps/tool' && o.id === 'browser'));
  assert.equal(inspectPhilosophyStatus({ root }).state, 'intact');
  assert.equal(preview().operations.length, 0);
});

test('written guidance does not advance selected controls, which can veto an incompatible subject', (t) => {
  const { options, root, manifest, publish, write, text } = pins(t);
  delete manifest.documents[1].requires;
  publish('1.1.0');
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack({ ...options(), profiles: ['checks'] })));
  const before = readPhilosophyLock(root).packs[0].profiles!;
  manifest.profiles![0].configuration.rules!.encoding.enabled = false;
  write('tests.md', text + 'Add denial tests.');
  publish('1.2.0');
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(options('update'))));
  assert.deepEqual(readPhilosophyLock(root).packs[0].profiles, before);
  manifest.documents[0].major = 2;
  publish('2.0.0');
  assert.throws(() => planPhilosophyPack(options('update')), /checks requires tests/);
});

test('reject reverse requirements, shared coverage and retired story controls', (t) => {
  const { root, options, manifest, publish, read } = pins(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(options())));
  const prior = read(philosophyLockPath);
  manifest.documents[0].major = 2;
  publish('2.0.0');
  assert.throws(() => planPhilosophyPack(options('update')), /requires tests/);
  manifest.documents[0].major = 1;
  manifest.documents[0].concepts!.architecture = 1;
  publish('2.0.1');
  assert.throws(() => planPhilosophyPack(options('update')), /coverage/);
  delete manifest.documents[0].concepts!.architecture;
  manifest.profiles![0].configuration.workflow = {
    stories: { generation: 'always', template: 'legacy.md' },
  };
  publish('2.0.2');
  assert.throws(
    () => planPhilosophyPack({ ...options('update'), only: undefined, profiles: ['checks'] }),
    /stor|profile/i,
  );
  assert.equal(read(philosophyLockPath), prior);
  assert.equal(inspectPhilosophyStatus({ root }).state, 'intact');
});

test('a full update cannot downgrade or mutate an independently retained subject version', (t) => {
  const { options, publish, write, text } = pins(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(options())));
  write('tests.md', text + '3.0.0\n');
  publish('3.0.0');
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(options('update'))));
  write('names.md', '# Names\nNew naming 1.5.0\n');
  publish('1.5.0');
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack({ ...options('update'), only: 'naming' })));
  write('tests.md', text + '2.0.0\n');
  publish('2.0.0');
  const full = () => ({ ...options('update'), only: undefined });
  assert.throws(() => planPhilosophyPack(full()), /allowDowngrade/);
  assert.equal(planPhilosophyPack({ ...full(), allowDowngrade: true }).state, 'preview');
  publish('3.0.0');
  assert.throws(() => planPhilosophyPack(full()), /immutable philosophy version/);
});

test('full update reviews exceptions against the subject pin even at the primary version', (t) => {
  const { options, publish, write, read, local, other } = pins(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(options())));
  write('names.md', '# Names\nKeep existing spellings.\n');
  publish('2.0.0');
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(options('update'))));
  local(other, read(other) + '\nAccepted naming exception.\n');
  const result = planPhilosophyPack({ ...options('update'), only: undefined });
  assert.equal(result.state, 'review-required');
  if (result.state === 'review-required')
    assert.equal(result.proposals[0].reason, 'inherited-update-with-local-exceptions');
});
