import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { acquirePhilosophySource } from './philosophy-acquisition.service.js';
import { capturePhilosophySource } from './philosophy-source.service.js';
import {
  philosophyPlanningFixture,
  requiredPhilosophyPlan,
} from './philosophy-planning.fixture.js';
import { planPhilosophyPack } from './philosophy-planning.service.js';
import { applyPlan } from '../migration/migration.service.js';

test('explicit Git acquisition materializes only declared immutable content and supports offline planning', (t) => {
  const f = philosophyPlanningFixture(t);
  const cacheRoot = path.join(path.dirname(f.root), 'source-cache');
  fs.writeFileSync(
    path.join(f.packRoot, 'unrelated-secret.txt'),
    'Never materialize unrelated repository content.',
  );
  f.advance('1.1.0');
  const request = {
    repository: 'fixture/pack',
    ref: 'test/pack-fixture',
    remote: f.packRoot,
    cacheRoot,
    target: f.root,
  };
  const acquired = acquirePhilosophySource(request);
  assert.equal(acquired.source.revision, f.options().source.revision);
  assert.equal(fs.existsSync(path.join(acquired.packRoot, 'unrelated-secret.txt')), false);
  assert.equal(fs.existsSync(path.join(acquired.packRoot, '.gitattributes')), false);
  assert.deepEqual(fs.readdirSync(f.root), []);
  assert.equal(
    capturePhilosophySource(acquired.packRoot, acquired.source, ['design']).inspection
      .selectedIds[0],
    'design',
  );
  const repeated = acquirePhilosophySource(request);
  assert.equal(repeated.packRoot, acquired.packRoot);
  fs.renameSync(f.packRoot, `${f.packRoot}-offline`);
  const plan = requiredPhilosophyPlan(planPhilosophyPack({ ...f.options(), ...acquired }));
  assert.equal(applyPlan(plan, { dryRun: true }).ok, true);
  assert.equal(applyPlan(plan).ok, true);
});

test('acquisition refuses unsafe refs, credential URLs and target-local cache before effects', (t) => {
  const f = philosophyPlanningFixture(t);
  const cacheRoot = path.join(path.dirname(f.root), 'refused-cache');
  for (const ref of ['-option', 'a..b', 'a//b', 'refs/heads/a.lock', 'HEAD~1', 'a\nsecret'])
    assert.throws(
      () =>
        acquirePhilosophySource({ repository: 'fixture/pack', ref, remote: f.packRoot, cacheRoot }),
      /unsafe/,
    );
  for (const remote of [
    'https://user:token@example.invalid/pack.git',
    'https://example.invalid/pack.git?token=secret',
    'http://example.invalid/pack.git',
    'ext::command',
  ])
    assert.throws(
      () => acquirePhilosophySource({ repository: 'fixture/pack', ref: 'HEAD', remote, cacheRoot }),
      /credential-free|unsupported/,
    );
  assert.equal(fs.existsSync(cacheRoot), false);
  assert.throws(
    () =>
      acquirePhilosophySource({
        repository: 'fixture/pack',
        ref: 'HEAD',
        remote: f.packRoot,
        cacheRoot: path.join(f.root, '.cache'),
        target: f.root,
      }),
    /outside/,
  );
  assert.throws(
    () =>
      acquirePhilosophySource({
        repository: 'fixture/pack',
        ref: 'HEAD',
        remote: f.packRoot,
        cacheRoot: path.join(f.root, '..cache'),
        target: f.root,
      }),
    /outside/,
  );
  assert.deepEqual(fs.readdirSync(f.root), []);
});

test('Git acquisition failure is sanitized and cleans bounded staging without consumer effects', (t) => {
  const f = philosophyPlanningFixture(t);
  const cacheRoot = path.join(path.dirname(f.root), 'failed-cache');
  assert.throws(
    () =>
      acquirePhilosophySource({
        repository: 'fixture/pack',
        ref: 'missing-ref',
        remote: f.packRoot,
        cacheRoot,
        target: f.root,
      }),
    /existing Git authentication/,
  );
  assert.deepEqual(fs.readdirSync(cacheRoot), []);
  assert.deepEqual(fs.readdirSync(f.root), []);
});

test('acquisition refuses cache junctions without following them', (t) => {
  const f = philosophyPlanningFixture(t);
  const cacheRoot = path.join(path.dirname(f.root), 'linked-cache');
  const external = path.join(path.dirname(f.root), 'external');
  fs.mkdirSync(external);
  fs.symlinkSync(external, cacheRoot, process.platform === 'win32' ? 'junction' : 'dir');
  assert.throws(
    () =>
      acquirePhilosophySource({
        repository: 'fixture/pack',
        ref: 'HEAD',
        remote: f.packRoot,
        cacheRoot,
      }),
    /symlink|junction/,
  );
  assert.deepEqual(fs.readdirSync(external), []);
});

test('acquisition rejects a declared Git symlink mode instead of treating its target text as Markdown', (t) => {
  const f = philosophyPlanningFixture(t);
  const blob = f.git('rev-parse', 'HEAD:support.md');
  f.git('update-index', '--cacheinfo', `120000,${blob},design.md`);
  f.git('commit', '-m', 'fixture declared symlink');
  const cacheRoot = path.join(path.dirname(f.root), 'symlink-source-cache');
  assert.throws(
    () =>
      acquirePhilosophySource({
        repository: 'fixture/pack',
        ref: 'HEAD',
        remote: f.packRoot,
        cacheRoot,
      }),
    /symlink/,
  );
  assert.deepEqual(fs.readdirSync(cacheRoot), []);
});

test('acquisition isolates ambient hooks and preserves source and consumer guard settings', (t) => {
  const f = philosophyPlanningFixture(t);
  const parent = path.dirname(f.root);
  const hooks = path.join(parent, 'ambient-hooks');
  const marker = path.join(parent, 'ambient-hook-ran');
  fs.mkdirSync(hooks);
  fs.writeFileSync(
    path.join(hooks, 'reference-transaction'),
    `#!/bin/sh\necho ran > "${marker.replaceAll('\\', '/')}"\n`,
    { mode: 0o755 },
  );
  const configuration = path.join(parent, 'global.gitconfig');
  f.git('config', '--file', configuration, 'core.hooksPath', hooks);
  const previous = process.env.GIT_CONFIG_GLOBAL;
  process.env.GIT_CONFIG_GLOBAL = configuration;
  try {
    acquirePhilosophySource({
      repository: 'fixture/pack',
      ref: 'HEAD',
      remote: f.packRoot,
      cacheRoot: path.join(parent, 'isolated-hook-cache'),
      target: f.root,
    });
    assert.equal(fs.existsSync(marker), false);
    assert.equal(process.env.GIT_CONFIG_GLOBAL, configuration);
    assert.equal(f.git('config', '--file', configuration, 'core.hooksPath'), hooks);
    assert.deepEqual(fs.readdirSync(f.root), []);
  } finally {
    if (previous === undefined) delete process.env.GIT_CONFIG_GLOBAL;
    else process.env.GIT_CONFIG_GLOBAL = previous;
  }
});
