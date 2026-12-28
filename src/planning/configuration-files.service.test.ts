import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { fixture, snapshot, write } from '../configuration/configuration.fixture.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { directoryConfigurationFiles } from '../configuration/configuration-serialization.service.js';
import { planConfigurationFiles } from './configuration-files.service.js';
import type { PlanningContext } from './planning.types.js';

test('A24 legacy planning preserves extended answers verbatim or refuses incompatible edits', (t) => {
  const { root, directory } = fixture();
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const prior = {
    id: 'project.owner',
    scope: 'repository',
    value: 'team',
    source: 'owner.md',
    status: 'accepted',
    questionVersion: 1,
    questionDigest: 'a'.repeat(64),
    sourceSha256: 'b'.repeat(64),
  };
  const path = '.stavel-config/d.json';
  write(root, '.stavel-config/stavel.config.json', {
    schemaVersion: 1,
    topics: { decisions: 'd.json' },
  });
  write(root, path, { schemaVersion: 1, decisions: [prior] });
  const before = snapshot(root);
  const read = () =>
    resolveRepositoryConfiguration({ root, packagedBaseline: { schemaVersion: 1 } });
  const resolved = read();
  const plan = (value: string, explicit = false) => {
    const desired = new Map<string, Buffer>();
    planConfigurationFiles({
      configurationHome: 'directory',
      config: resolved.config,
      options: { answers: { answers: explicit ? { [prior.id]: value } : {} } },
      decisions: { [prior.id]: value },
      persistedDecisions: new Map([[prior.id, resolved.decisions[0]]]),
      normalizedAnswers: { alignment: { instruction: 'user:edit' } },
      resolved,
      desired,
      reasons: new Map(),
    } as PlanningContext);
    return JSON.parse(desired.get(path)!.toString()).decisions;
  };
  assert.deepEqual(plan('team'), [prior]);
  assert.throws(() => plan('other'), /compatible writer/);
  assert.throws(() => plan('team', true), /compatible writer/);
  for (const decisions of [[], [{ ...resolved.decisions[0], questionVersion: undefined }]]) {
    assert.throws(
      () =>
        directoryConfigurationFiles({
          config: resolved.config,
          baseline: resolved.baselineProfile,
          previous: resolved,
          decisions,
        }),
      /compatible writer/,
    );
  }
  assert.deepEqual(snapshot(root), before);
  write(root, path, { schemaVersion: 3, decisions: [prior] });
  assert.throws(read, /unsupported/i);
  const v2 = { schemaVersion: 2, decisions: [prior], reviewRef: 'reviews.json' };
  write(root, path, v2);
  const active = read();
  assert.equal(active.reviewRef, '.stavel-config/reviews.json');
  assert(!Object.hasOwn(active.inputs, active.reviewRef!));
  const opts = { previous: active, config: active.config, baseline: active.baselineProfile };
  assert.deepEqual(directoryConfigurationFiles(opts)[path], fs.readFileSync(root + '/' + path));
  assert.throws(() => directoryConfigurationFiles({ ...opts, decisions: [] }), /compatible writer/);
  for (const ref of ['d.json', '../other.json', 'stavel.config.json', 'reviews.md']) {
    write(root, path, { ...v2, reviewRef: ref });
    assert.throws(read);
  }
  write(root, path, { ...v2, decisions: [{ ...prior, questionDigest: 'bad' }] });
  assert.throws(read, /question decision/);
  assert.throws(() => directoryConfigurationFiles(opts), /compatible writer/);
});
