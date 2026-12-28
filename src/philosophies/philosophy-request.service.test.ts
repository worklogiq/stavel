import { pins } from './subject-pins.fixture.js';
import { requiredPhilosophyPlan } from './philosophy-planning.fixture.js';
import { applyPlan } from '../migration/migration.service.js';
import { planPhilosophyPack } from './philosophy-planning.service.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { philosophyPlanningFixture } from './philosophy-planning.fixture.js';
import { readPhilosophyRequest } from './philosophy-request.service.js';

test('one request reader retains exact template bytes and refuses root/mode/output injection', (t) => {
  const f = philosophyPlanningFixture(t);
  const { root, mode, ...request } = f.options();
  const file = path.join(f.packRoot, 'request.json');
  fs.writeFileSync(file, '\uFEFF' + JSON.stringify(request));
  assert.deepEqual(readPhilosophyRequest(file), request);
  const migration = { source: 'user:retain-local-subject', retainedRemovals: [] };
  fs.writeFileSync(file, JSON.stringify({ ...request, selectionMigration: migration }));
  assert.deepEqual(readPhilosophyRequest(file).selectionMigration, migration);
  for (const key of ['root', 'mode', 'allowDowngrade', 'output', '__proto__']) {
    fs.writeFileSync(file, JSON.stringify({ ...request, [key]: 'unreviewed' }));
    assert.throws(() => readPhilosophyRequest(file), /unsupported/);
  }
  assert.deepEqual(fs.readdirSync(root), []);
});

test('request reader refuses unsupported shapes, oversized files and missing inputs without writing', (t) => {
  const f = philosophyPlanningFixture(t);
  const file = path.join(f.packRoot, 'request.json');
  for (const value of ['null', '[]', '"text"', '{']) {
    fs.writeFileSync(file, value);
    assert.throws(() => readPhilosophyRequest(file));
  }
  fs.writeFileSync(file, ' '.repeat(1024 * 1024 + 1));
  assert.throws(() => readPhilosophyRequest(file), /1 MiB/);
  fs.writeFileSync(file, Buffer.from([0x7b, 0x22, 0x78, 0x22, 0x3a, 0x22, 0xff, 0x22, 0x7d]));
  assert.throws(() => readPhilosophyRequest(file), /UTF-8/);
  assert.throws(() => readPhilosophyRequest(file + '.missing'));
  assert.deepEqual(fs.readdirSync(f.root), []);
});

test('selective updates reject coercible confirmation, instruction and policy flags', (t) => {
  const f = pins(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(f.options())));
  f.write('tests.md', f.text + 'Changed.\n');
  f.publish('1.2.0');
  const before = f.read(f.target);
  const options = f.options('update');
  const file = path.join(f.packRoot, 'request.json');
  for (const change of [
    ...['false', 1, false, []].map((confirmed) => ({
      alignment: { ...options.alignment, confirmed },
    })),
    ...[123, ' ', null].map((instruction) => ({ alignment: { confirmed: true, instruction } })),
    { profilesOnly: 'false' },
    { allowDowngrade: 'false' },
  ]) {
    const bad = { ...options, ...change } as typeof options;
    assert.throws(() => planPhilosophyPack(bad), /actual alignment|explicit boolean/);
    const { root, mode, ...input } = bad;
    fs.writeFileSync(file, JSON.stringify(input));
    assert.throws(() => readPhilosophyRequest(file), /alignment|boolean|unsupported/);
  }
  assert.equal(f.read(f.target), before);
});

test('mixed profile and subject pins permit only explicitly authorized downgrade', (t) => {
  const { options, publish } = pins(t);
  const profiles = ['checks'];
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack({ ...options(), profiles })));
  const profileUpdate = () => ({
    ...options('update'),
    only: undefined,
    profilesOnly: true,
    profiles,
  });
  publish('3.0.0');
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(profileUpdate())));
  publish('2.0.0');
  for (const allowDowngrade of [false, 'false', 1])
    assert.throws(
      () => planPhilosophyPack({ ...profileUpdate(), allowDowngrade: allowDowngrade as boolean }),
      /allowDowngrade/,
    );
  assert.equal(planPhilosophyPack({ ...profileUpdate(), allowDowngrade: true }).state, 'preview');
});
