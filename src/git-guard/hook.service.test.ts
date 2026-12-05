import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { applyPlan } from '../migration/migration.service.js';
import { alignment, bundlePath, fixture, g, install, write } from './git-guard.fixture.js';
import { runGitHook } from './hook.service.js';
import { inspectGitGuards } from './inspection.service.js';
import { planGitGuardInstallation } from './installation.service.js';

test('real Git blocks main commits, allows task commits, and refuses detached HEAD without changing protected HEAD', (t) => {
  const { root } = fixture(t);
  install(root);
  const before = g(root, ['rev-parse', 'HEAD']).stdout.trim();
  const blocked = g(root, ['commit', '--allow-empty', '-m', 'protected attempt'], {
    allowFailure: true,
  });
  assert.notEqual(blocked.status, 0);
  assert.match(blocked.stderr, /Stavel blocked commit.*main/);
  assert.equal(g(root, ['rev-parse', 'HEAD']).stdout.trim(), before);
  g(root, ['switch', '-c', 'task/guard']);
  g(root, ['commit', '--allow-empty', '-m', 'allowed task change']);
  const taskHead = g(root, ['rev-parse', 'HEAD']).stdout.trim();
  assert.notEqual(taskHead, before);
  g(root, ['checkout', '--detach']);
  const detached = g(root, ['commit', '--allow-empty', '-m', 'detached attempt'], {
    allowFailure: true,
  });
  assert.notEqual(detached.status, 0);
  assert.match(detached.stderr, /detached-HEAD/);
  assert.equal(g(root, ['rev-parse', 'HEAD']).stdout.trim(), taskHead);
});

test('real local pushes reject protected destinations including multi-ref/deletion and permit ordinary task push', (t) => {
  const { root, directory } = fixture(t),
    remote = path.join(directory, 'remote.git');
  fs.mkdirSync(remote);
  g(remote, ['init', '--bare', '--initial-branch=main']);
  g(root, ['remote', 'add', 'origin', remote]);
  g(root, ['push', 'origin', 'main']);
  const protectedBefore = g(remote, ['rev-parse', 'refs/heads/main']).stdout.trim();
  install(root);
  g(root, ['switch', '-c', 'task/push']);
  g(root, ['commit', '--allow-empty', '-m', 'task update']);
  for (const refs of [
    ['task/push:refs/heads/main'],
    ['task/push:refs/heads/task/also', 'task/push:refs/heads/main'],
    [':refs/heads/main'],
    ...(process.platform === 'win32' ? [['task/push:refs/heads/MAIN']] : []),
  ]) {
    const blocked = g(root, ['push', 'origin', ...refs], { allowFailure: true });
    assert.notEqual(blocked.status, 0);
    assert.match(
      blocked.stderr,
      /Stavel blocked push.*protected destination refs\/heads\/(?:main|MAIN)/,
    );
    assert.equal(g(remote, ['rev-parse', 'refs/heads/main']).stdout.trim(), protectedBefore);
  }
  assert.notEqual(
    g(remote, ['rev-parse', '--verify', 'refs/heads/task/also'], { allowFailure: true }).status,
    0,
  );
  g(root, ['push', 'origin', 'task/push:refs/heads/task/push']);
  assert.equal(
    g(remote, ['rev-parse', 'refs/heads/task/push']).stdout.trim(),
    g(root, ['rev-parse', 'HEAD']).stdout.trim(),
  );
});

test('relocated installed guard needs no source package; missing policy and changed owned runtime fail closed', (t) => {
  const { root, directory } = fixture(t),
    standalone = path.join(directory, 'standalone.cjs');
  fs.copyFileSync(bundlePath, standalone);
  const selected = planGitGuardInstallation({ root, bundlePath: standalone, alignment });
  applyPlan(selected.assets);
  fs.unlinkSync(standalone);
  g(root, ['switch', '-c', 'task/offline']);
  g(root, ['commit', '--allow-empty', '-m', 'offline task']);
  const config = fs.readFileSync(path.join(root, 'stavel.config.json'));
  fs.unlinkSync(path.join(root, 'stavel.config.json'));
  const missing = g(root, ['commit', '--allow-empty', '-m', 'no policy'], { allowFailure: true });
  assert.notEqual(missing.status, 0);
  assert.match(missing.stderr, /configuration is missing/);
  write(root, 'stavel.config.json', config);
  fs.appendFileSync(path.join(root, '.stavel-hooks/stavel.git-hook.cjs'), '\n// user change\n');
  const changed = g(root, ['commit', '--allow-empty', '-m', 'changed runtime'], {
    allowFailure: true,
  });
  assert.notEqual(changed.status, 0);
  assert.match(changed.stderr, /guard asset missing\/modified/);
  assert.equal(inspectGitGuards({ root, bundlePath }).state, 'conflict');
});

test('real Git adapter refuses missing Node without creating a commit', (t) => {
  const { root, directory } = fixture(t);
  install(root);
  g(root, ['switch', '-c', 'task/runtime']);
  const before = g(root, ['rev-parse', 'HEAD']).stdout.trim();
  const empty = path.join(directory, 'no-node');
  fs.mkdirSync(empty);
  const gitRoot = path.resolve(g(root, ['--exec-path']).stdout.trim(), '../../..'),
    gitTools = path.join(gitRoot, 'usr/bin');
  const isolatedPath =
    process.platform === 'win32' && fs.existsSync(gitTools)
      ? `${empty}${path.delimiter}${gitTools}`
      : empty;
  const blocked = g(root, ['commit', '--allow-empty', '-m', 'missing Node'], {
    allowFailure: true,
    env: { ...process.env, PATH: isolatedPath },
  });
  assert.notEqual(blocked.status, 0);
  assert.match(blocked.stderr, /Stavel refused: Node runtime is missing/);
  assert.equal(g(root, ['rev-parse', 'HEAD']).stdout.trim(), before);
});

test(
  'Windows existing protected branch case aliases cannot move the protected branch HEAD',
  { skip: process.platform !== 'win32' },
  (t) => {
    const { root } = fixture(t);
    install(root);
    const before = g(root, ['rev-parse', 'refs/heads/main']).stdout.trim();
    const switched = g(root, ['switch', 'MAIN'], { allowFailure: true });
    if (switched.status !== 0) return;
    const blocked = g(root, ['commit', '--allow-empty', '-m', 'case alias attempt'], {
      allowFailure: true,
    });
    assert.notEqual(blocked.status, 0, blocked.stderr);
    assert.equal(g(root, ['rev-parse', 'refs/heads/main']).stdout.trim(), before);
  },
);

test('reftable keeps distinct case identities even when working-tree ignoreCase is selected', (t) => {
  const { root } = fixture(t, false);
  const initialized = g(root, ['init', '--initial-branch=main', '--ref-format=reftable'], {
    allowFailure: true,
  });
  if (initialized.status !== 0) {
    t.skip('Installed Git does not support reftable initialization.');
    return;
  }
  g(root, ['config', 'user.name', 'Guard fixture']);
  g(root, ['config', 'user.email', 'guard@example.invalid']);
  g(root, ['config', 'core.ignoreCase', 'true']);
  g(root, ['add', 'stavel.config.json']);
  g(root, ['commit', '-m', 'fixture seed before guard']);
  const protectedHead = g(root, ['rev-parse', 'refs/heads/main']).stdout.trim();
  install(root);
  g(root, ['switch', '-c', 'MAIN']);
  g(root, ['commit', '--allow-empty', '-m', 'distinct reftable identity']);
  assert.equal(g(root, ['rev-parse', 'refs/heads/main']).stdout.trim(), protectedHead);
  assert.notEqual(g(root, ['rev-parse', 'HEAD']).stdout.trim(), protectedHead);
});

test('pre-push malformed records refuse; an explicit disabled policy permits task operations without an invented exception', (t) => {
  const { root } = fixture(t);
  install(root);
  assert.throws(
    () => runGitHook({ cwd: root, hook: 'pre-push', stdin: 'malformed input' }),
    /malformed/,
  );
  write(root, 'stavel.config.json', {
    schemaVersion: 1,
    workflow: { gitProtection: { enabled: false } },
  });
  const allowed = g(root, ['commit', '--allow-empty', '-m', 'explicit disabled policy fixture']);
  assert.equal(allowed.status, 0);
});
