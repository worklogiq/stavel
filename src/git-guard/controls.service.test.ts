import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { applyPlan } from '../migration/migration.service.js';
import { planRepositoryGitGuards, setLocalGitGuards } from './controls.service.js';
import { alignment, fixture, g, install, snapshot, write } from './git-guard.fixture.js';
import { inspectGitGuards } from './inspection.service.js';

test('personal controls preview without writes and restore real commit/push protection without changing shared policy/hooks', (t) => {
  const { root, directory } = fixture(t);
  install(root);
  const policy = fs.readFileSync(path.join(root, 'stavel.config.json')),
    hooks = fs.readFileSync(path.join(root, '.stavel-hooks/ownership.json'));
  const before = snapshot(root);
  setLocalGitGuards({ root, enabled: false, dryRun: true });
  assert.deepEqual(snapshot(root), before);
  g(root, ['config', '--local', 'other.fixture', 'keep']);
  setLocalGitGuards({ root, enabled: false });
  assert.equal(inspectGitGuards({ root }).controls?.effectiveEnabled, false);
  const allowed = g(root, ['commit', '--allow-empty', '-m', 'explicit personal override']);
  assert.match(allowed.stderr, /explicitly disabled/);
  const remote = path.join(directory, 'personal.git');
  fs.mkdirSync(remote);
  g(remote, ['init', '--bare']);
  g(root, ['push', remote, 'HEAD:refs/heads/main']);
  setLocalGitGuards({ root, enabled: true });
  assert.notEqual(
    g(root, ['commit', '--allow-empty', '-m', 'blocked again'], { allowFailure: true }).status,
    0,
  );
  g(root, ['switch', '-c', 'task/restored']);
  g(root, ['commit', '--allow-empty', '-m', 'new task update']);
  assert.notEqual(
    g(root, ['push', remote, 'HEAD:refs/heads/main'], { allowFailure: true }).status,
    0,
  );
  assert.equal(g(root, ['config', '--local', '--get', 'other.fixture']).stdout.trim(), 'keep');
  assert.deepEqual(fs.readFileSync(path.join(root, 'stavel.config.json')), policy);
  assert.deepEqual(fs.readFileSync(path.join(root, '.stavel-hooks/ownership.json')), hooks);
});

test('native command boolean permits one real commit and respects false, duplicates and invalid values', (t) => {
  const { root } = fixture(t);
  install(root);
  for (const settings of [
    [],
    ['-c', 'stavel.allow=false'],
    ['-c', 'stavel.allow=true', '-c', 'stavel.allow=false'],
    ['-c', 'stavel.allow=some reason'],
  ]) {
    const result = g(
      root,
      [...settings, 'commit', '--allow-empty', '-m', 'must remain protected'],
      { allowFailure: true },
    );
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /blocked commit|must be true or false/);
  }
  const config = fs.readFileSync(path.join(root, '.git/config')),
    receipts = fs.readdirSync(path.join(root, '.git/stavel-guards'));
  const allowed = g(root, [
    '-c',
    'stavel.allow=false',
    '-c',
    'stavel.allow=true',
    'commit',
    '--allow-empty',
    '-m',
    'explicit invocation',
  ]);
  assert.match(allowed.stderr, /Explicit git -c stavel.allow=true/);
  assert.notEqual(
    g(root, ['commit', '--allow-empty', '-m', 'next invocation protected'], { allowFailure: true })
      .status,
    0,
  );
  assert.deepEqual(fs.readFileSync(path.join(root, '.git/config')), config);
  assert.deepEqual(fs.readdirSync(path.join(root, '.git/stavel-guards')), receipts);
});

test('native command boolean permits the selected push and never persists into subsequent pushes', (t) => {
  const { root, directory } = fixture(t),
    remote = path.join(directory, 'native.git');
  fs.mkdirSync(remote);
  g(remote, ['init', '--bare']);
  g(root, ['remote', 'add', 'origin', remote]);
  g(root, ['push', 'origin', 'main']);
  install(root);
  g(root, ['switch', '-c', 'task/native']);
  g(root, ['commit', '--allow-empty', '-m', 'task update']);
  assert.notEqual(
    g(root, ['-c', 'stavel.allow=false', 'push', 'origin', 'HEAD:main'], { allowFailure: true })
      .status,
    0,
  );
  const allowed = g(root, ['-c', 'stavel.allow=true', 'push', 'origin', 'HEAD:main']);
  assert.match(allowed.stderr, /Explicit git -c stavel.allow=true/);
  g(root, ['commit', '--allow-empty', '-m', 'later task update']);
  assert.notEqual(g(root, ['push', 'origin', 'HEAD:main'], { allowFailure: true }).status, 0);
  assert.notEqual(
    g(root, ['-c', 'stavel.allow=false', 'push', 'origin', 'HEAD:main'], { allowFailure: true })
      .status,
    0,
  );
});

test('persisted local/global stavel.allow never grants an invocation exception and true still checks owned integrity', (t) => {
  const { root, directory } = fixture(t);
  install(root);
  g(root, ['config', '--local', 'stavel.allow', 'true']);
  const global = path.join(directory, 'global.gitconfig');
  fs.writeFileSync(global, '[stavel]\n allow = true\n');
  const env = { ...process.env, GIT_CONFIG_GLOBAL: global };
  assert.notEqual(
    g(root, ['commit', '--allow-empty', '-m', 'persistent values ignored'], {
      allowFailure: true,
      env,
    }).status,
    0,
  );
  assert.notEqual(
    g(root, ['-c', 'stavel.allow=false', 'commit', '--allow-empty', '-m', 'explicit false'], {
      allowFailure: true,
      env,
    }).status,
    0,
  );
  assert.equal(inspectGitGuards({ root }).controls?.commandAllow, undefined);
  fs.appendFileSync(path.join(root, '.stavel-hooks/stavel.git-hook.cjs'), '\n// modified\n');
  const changed = g(
    root,
    ['-c', 'stavel.allow=true', 'commit', '--allow-empty', '-m', 'integrity still required'],
    { allowFailure: true },
  );
  assert.notEqual(changed.status, 0);
  assert.match(changed.stderr, /asset missing\/modified/);
});

test('repository toggles preserve pinned policy, preview/stale refusal and restore actual guard behavior', (t) => {
  const { root } = fixture(t);
  install(root);
  const original = fs.readFileSync(path.join(root, 'stavel.config.json'));
  const plan = planRepositoryGitGuards({ root, enabled: false, alignment });
  applyPlan(plan, { dryRun: true });
  assert.deepEqual(fs.readFileSync(path.join(root, 'stavel.config.json')), original);
  applyPlan(plan);
  assert.equal(inspectGitGuards({ root }).state, 'disabled');
  g(root, ['commit', '--allow-empty', '-m', 'repository selected off']);
  const enable = planRepositoryGitGuards({ root, enabled: true, alignment });
  applyPlan(enable);
  assert.notEqual(
    g(root, ['commit', '--allow-empty', '-m', 'restored policy'], { allowFailure: true }).status,
    0,
  );
  const stale = planRepositoryGitGuards({ root, enabled: false, alignment });
  fs.appendFileSync(path.join(root, 'stavel.config.json'), '\n');
  const changed = fs.readFileSync(path.join(root, 'stavel.config.json'));
  assert.throws(() => applyPlan(stale), /stale|changed/);
  assert.deepEqual(fs.readFileSync(path.join(root, 'stavel.config.json')), changed);
});

test('controls preserve foreign locks and refuse runtimes without control support', (t) => {
  const { root } = fixture(t);
  install(root);
  write(root, '.git/config.lock', 'foreign');
  const before = snapshot(root);
  assert.throws(() => setLocalGitGuards({ root, enabled: false }), /foreign Git config.lock/);
  assert.deepEqual(snapshot(root), before);
  fs.unlinkSync(path.join(root, '.git/config.lock'));
  const old = JSON.parse(fs.readFileSync(path.join(root, '.stavel-hooks/ownership.json'), 'utf8'));
  delete old.controlsVersion;
  write(root, '.stavel-hooks/ownership.json', old);
  assert.throws(() => setLocalGitGuards({ root, enabled: false }), /predates explicit controls/);
});
