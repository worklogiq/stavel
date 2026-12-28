import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { applyPlan } from '../migration/migration.service.js';
import { pins } from './subject-pins.fixture.js';
import { planPhilosophyPack } from './philosophy-planning.service.js';
import { inspectPhilosophyPack } from './philosophy-packs.service.js';
import { inspectPhilosophyStatus } from './philosophy-status.service.js';
import { acquirePhilosophySource } from './philosophy-acquisition.service.js';
import {
  requiredPhilosophyPlan,
  philosophyTemplate,
  philosophyPlanningFixture,
} from './philosophy-planning.fixture.js';
import { readPhilosophyLock, philosophyLockPath } from './philosophy-lock.service.js';
import { resolvePhilosophies } from './concept-resolution.service.js';
import { digest } from '../filesystem/filesystem.service.js';

test('exact sibling identity, isolated acquisition, directory escape and missing blob refusal', (t) => {
  const { root, options, packRoot, directory, write } = pins(t);
  const request = options();
  const service = {
    ...request,
    selectionProfile: undefined,
    omissions: undefined,
    source: { ...request.source, directory: 'packs/services' },
    selections: [{ id: 'http', target: 'guide/http.md', template: philosophyTemplate }],
  };
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(request)));
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(service)));
  const { packs } = readPhilosophyLock(root);
  assert.equal(packs.length, 2);
  assert.equal(packs[0].source.revision, packs[1].source.revision);
  assert.notEqual(packs[0].source.directory, packs[1].source.directory);
  for (const bad of [
    '../base',
    'packs/../base',
    'packs/BASE',
    'packs\\base',
    'packs//base',
    'C:/packs/base',
    '/packs/base',
    '%2fbase',
    'packs/.git',
  ])
    assert.throws(() => inspectPhilosophyPack({ root: packRoot, directory: bad }));
  const acquisition = {
    repository: 'fixture/pack',
    provider: 'example.invalid',
    ref: 'test/pack-fixture',
    remote: packRoot,
    directory,
    cacheRoot: path.join(path.dirname(root), 'acquired'),
    target: root,
  };
  const result = acquirePhilosophySource(acquisition);
  assert.equal(result.source.directory, directory);
  assert.equal(
    inspectPhilosophyPack({ root: result.packRoot, directory }).manifest.id,
    'example.base',
  );
  assert.throws(
    () => acquirePhilosophySource({ ...acquisition, remote: path.join(packRoot, 'absent') }),
    /unavailable/,
  );
  write('browser.md', 'Dirty unselected source.');
  assert.throws(() => planPhilosophyPack(options('update')), /mismatch/);
});

test('legacy publisher comparisons are derived, never fabricated or activated', (t) => {
  const f = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(f.options())));
  f.advance('1.1.0', '# New guidance\n');
  const result = inspectPhilosophyStatus({
    root: f.root,
    upstream: { packRoot: f.packRoot, source: f.options().source },
  });
  assert.equal(result.upstream?.state, 'compared');
  assert.equal((result.upstream!.comparison as { basis: string }).basis, 'derived');
});

test('A22 scoped omissions, independent guidance, protected governing impact and stale live provenance', (t) => {
  const { options, manifest, publish, read, local, text, write, root, packRoot } = pins(t);
  const source = options().source;
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(options())));
  const pin = readPhilosophyLock(root).packs[0];
  const reason = 'Adopt explicitly reviewed privacy and diagnosis guidance.';
  local('choice.md', reason);
  const role = {
    id: 'org.intent',
    scope: 'org',
    relation: 'bind',
    role: 'governing',
    source: { kind: 'pack', lock: manifest.id, subject: 'tests', revision: source.revision },
    decision: { ref: 'choice.md', sha256: digest(reason) },
  };
  local(
    'stavel.config.json',
    JSON.stringify({
      schemaVersion: 1,
      philosophies: { packs: [], concepts: { schemaVersion: 1, bindings: [role] } },
    }),
  );
  const config = read('stavel.config.json');
  const before = read(philosophyLockPath);
  const previous = resolvePhilosophies({ root });
  assert.equal(previous.governing.state, 'effective');
  write('tests.md', text + 'Review safe logging changes.\n');
  publish('2.0.0');
  const status = () =>
    inspectPhilosophyStatus({ root, upstream: { packRoot, source: options().source } });
  const proposed = status();
  assert.equal(proposed.upstream?.state, 'compared');
  assert.match(JSON.stringify(proposed.upstream), /"reassess":true/);
  assert.match(JSON.stringify(proposed.upstream), /"activation":"unchanged"/);
  const child = {
    ...role,
    id: 'api.intent',
    scope: 'apps/tool',
    relation: 'refine',
    parent: role.id,
    decision: { ...role.decision, compatibility: 'conflicting' },
  };
  local(
    'stavel.config.json',
    JSON.stringify({
      schemaVersion: 1,
      philosophies: { packs: [], concepts: { schemaVersion: 1, bindings: [role, child] } },
    }),
  );
  assert.match(JSON.stringify(status().upstream), /"state":"conflicting"/);
  assert.throws(() => planPhilosophyPack(options('update')), /governing conflict/);
  assert.equal(planPhilosophyPack({ ...options('update'), only: 'naming' }).state, 'preview');
  local('stavel.config.json', config);
  assert.equal(read(philosophyLockPath), before);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(options('update'))));
  assert.equal(read('stavel.config.json'), config);
  assert.equal(resolvePhilosophies({ root, concept: 'testing' }).governing.state, 'unavailable');
  local('guide/index.md', '[Obsolete](../' + pin.cachePath + '/tests.md)\n');
  local('guide/overview.md', '<!-- stavel:current-pack example.base tests 1.0.1 -->\n');
  const stale = inspectPhilosophyStatus({ root });
  assert.equal(stale.state, 'intact');
  assert.equal(stale.upstream?.state, 'unknown');
  assert.equal(stale.provenance?.filter((p) => p.state === 'stale').length, 2);
  manifest.guidance!.publisher.repository = 'other/spoofed';
  publish('2.0.1');
  assert.equal(status().upstream?.state, 'unavailable');
  assert.throws(() => planPhilosophyPack(options('update')), /publisher/);
});

test('five-field guidance needs explicit equivalent kind mapping and refuses contradictions', (t) => {
  const { manifest, write, packRoot, directory } = pins(t);
  manifest.documents[0].path = 'tests.philosophy.md';
  write('philosophy-pack.json', JSON.stringify(manifest));
  const five = philosophyTemplate.replace('kind: philosophy\n', '');
  write('tests.philosophy.md', five);
  const options = { root: packRoot, directory };
  assert.throws(() => inspectPhilosophyPack(options), /kind mapping/);
  const mapped = { ...options, kindMappings: { philosophy: 'philosophy' } };
  assert.equal(inspectPhilosophyPack(mapped).manifest.id, manifest.id);
  write('tests.philosophy.md', philosophyTemplate.replace('kind: philosophy', 'kind: guide'));
  assert.throws(() => inspectPhilosophyPack(mapped), /Contradictory/);
});
