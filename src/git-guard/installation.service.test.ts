import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { mutationPlan } from '../effects/effects.service.js';
import { applyPlan, rollbackMigration } from '../migration/migration.service.js';
import { verifyGitGuardActivation } from './activation-preflight.service.js';
import { activateGitGuards } from './activation.service.js';
import {
  alignment,
  bundlePath,
  configuration,
  fixture,
  g,
  install,
  snapshot,
  write,
} from './git-guard.fixture.js';
import { gitProtectionPolicy } from './git-guard.schema.js';
import { inspectGitGuards } from './inspection.service.js';
import { augmentGitGuardPlan, planGitGuardInstallation } from './installation.service.js';

test('exact policy identities reject patterns, full refs and reserved case aliases; absent/disabled stays unselected', () => {
  assert.equal(gitProtectionPolicy({ schemaVersion: 1 }).state, 'absent');
  assert.equal(
    gitProtectionPolicy({ schemaVersion: 1, workflow: { gitProtection: { enabled: false } } })
      .state,
    'disabled',
  );
  for (const branch of ['refs/heads/main', 'release/*', 'main..old', 'bad name'])
    assert.throws(() =>
      gitProtectionPolicy({
        schemaVersion: 1,
        workflow: { gitProtection: { enabled: true, protectedBranches: [branch] } },
      }),
    );
  for (const hooksPath of ['../outside', '.GIT/hooks', '.STAVEL/runtime/hooks'])
    assert.throws(() => gitProtectionPolicy(configuration(hooksPath)));
});

test('unadopted inspection never selects the packaged default policy and performs no adoption writes', (t) => {
  const { root } = fixture(t);
  fs.unlinkSync(path.join(root, 'stavel.config.json'));
  const before = snapshot(root),
    report = inspectGitGuards({ root, bundlePath });
  assert.equal(report.policy.state, 'absent');
  assert.equal(report.state, 'not-selected');
  assert.equal(report.active, false);
  assert.equal(report.git.state, 'ordinary');
  assert.deepEqual(report.assets, []);
  assert.deepEqual(snapshot(root), before);
});

test('preview/diagnosis are read-only; serialized apply activates last and healthy repeat changes nothing', (t) => {
  const { root } = fixture(t);
  const before = snapshot(root);
  const report = inspectGitGuards({ root, bundlePath });
  assert.equal(report.active, false);
  assert.equal(report.repairable, true);
  const selected = planGitGuardInstallation({ root, bundlePath, alignment });
  assert.deepEqual(snapshot(root), before);
  applyPlan(selected.assets, { dryRun: true });
  assert.deepEqual(snapshot(root), before);
  const serialized = JSON.parse(JSON.stringify(selected.assets));
  applyPlan(serialized);
  assert.equal(inspectGitGuards({ root, bundlePath }).ready, true);
  assert.equal(
    g(root, ['config', '--local', '--get', 'core.hooksPath']).stdout.trim(),
    '.stavel-hooks',
  );
  const installed = snapshot(root),
    repeated = planGitGuardInstallation({ root, bundlePath, alignment });
  assert.equal(repeated.assets.operations.length, 0);
  applyPlan(repeated.assets);
  assert.deepEqual(snapshot(root), installed);
  assert.equal(activateGitGuards(selected.activation!).changed, false);
  assert.ok(fs.existsSync(path.join(root, '.git/stavel-guards')));
});

test('foreign active/default hooks and worktrees/bare repositories preserve all existing integration', (t) => {
  const foreign = fixture(t);
  write(foreign.root, '.git/hooks/pre-commit', '#!/bin/sh\nexit 0\n');
  const before = snapshot(foreign.root);
  assert.equal(inspectGitGuards({ root: foreign.root, bundlePath }).state, 'conflict');
  assert.throws(
    () => planGitGuardInstallation({ root: foreign.root, bundlePath, alignment }),
    /preserves existing integration/,
  );
  assert.deepEqual(snapshot(foreign.root), before);
  const manager = fixture(t);
  g(manager.root, ['config', 'core.hooksPath', '.husky/_']);
  const managerBefore = snapshot(manager.root);
  assert.throws(
    () => planGitGuardInstallation({ root: manager.root, bundlePath, alignment }),
    /foreign\/shared/,
  );
  assert.deepEqual(snapshot(manager.root), managerBefore);
  const worktree = fixture(t),
    linked = path.join(worktree.directory, 'linked');
  g(worktree.root, ['worktree', 'add', '-b', 'task/linked', linked]);
  write(linked, 'stavel.config.json', configuration());
  assert.equal(inspectGitGuards({ root: linked, bundlePath }).git.state, 'worktree');
  assert.throws(
    () => planGitGuardInstallation({ root: linked, bundlePath, alignment }),
    /does not support worktree/,
  );
  const bare = path.join(worktree.directory, 'bare.git');
  fs.mkdirSync(bare);
  g(bare, ['init', '--bare']);
  write(bare, 'stavel.config.json', configuration());
  assert.equal(inspectGitGuards({ root: bare, bundlePath }).git.state, 'bare');
});

test('nonGit stages only selected assets and retains pending activation without git init; old pins select nothing', (t) => {
  const { root } = fixture(t, false),
    before = snapshot(root);
  const selected = planGitGuardInstallation({ root, bundlePath, alignment });
  assert.equal(selected.inspection.state, 'pending-git');
  assert.equal(selected.activation, undefined);
  applyPlan(selected.assets);
  assert.equal(fs.existsSync(path.join(root, '.git')), false);
  assert.ok(fs.existsSync(path.join(root, '.stavel-hooks/pre-commit')));
  const legacy = fixture(t, false);
  write(legacy.root, 'stavel.config.json', { schemaVersion: 1 });
  const old = planGitGuardInstallation({
    root: legacy.root,
    alignment,
    bundlePath: path.join(root, 'absent'),
  });
  assert.equal(old.assets.operations.length, 0);
  assert.equal(old.inspection.policy.state, 'absent');
  assert.deepEqual(snapshot(legacy.root), {
    'stavel.config.json': fs
      .readFileSync(path.join(legacy.root, 'stavel.config.json'))
      .toString('base64'),
  });
  assert.ok(Object.keys(before).length);
});

test('a fresh real clone recognizes missing local activation without replacing committed owned assets', (t) => {
  const { root, directory } = fixture(t);
  install(root);
  g(root, ['switch', '-c', 'task/checkout']);
  g(root, ['add', 'stavel.config.json', '.stavel-hooks']);
  g(root, ['commit', '-m', 'fixture owned guard assets']);
  const clone = path.join(directory, 'clone');
  g(directory, ['clone', '--branch', 'task/checkout', root, clone]);
  const before = fs.readFileSync(path.join(clone, '.stavel-hooks/stavel.git-hook.cjs')),
    report = inspectGitGuards({ root: clone, bundlePath });
  assert.equal(report.active, false);
  assert.equal(report.ready, false);
  assert.equal(report.repairable, true);
  const selected = planGitGuardInstallation({ root: clone, bundlePath, alignment });
  assert.equal(selected.assets.operations.length, 0);
  applyPlan(selected.assets);
  assert.equal(verifyGitGuardActivation(selected.activation!), true);
  assert.deepEqual(fs.readFileSync(path.join(clone, '.stavel-hooks/stavel.git-hook.cjs')), before);
});

test('missing runtime package bytes are unavailable instead of offering an impossible repair preview', (t) => {
  const { root } = fixture(t);
  const before = snapshot(root),
    report = inspectGitGuards({ root, bundlePath: path.join(root, 'missing-runtime.cjs') });
  assert.equal(report.repairable, false);
  assert.ok(report.issues.some((issue) => issue.code === 'missing-runtime-bundle'));
  assert.deepEqual(snapshot(root), before);
  assert.throws(
    () =>
      planGitGuardInstallation({
        root,
        bundlePath: path.join(root, 'missing-runtime.cjs'),
        alignment,
      }),
    /runtime is unavailable/,
  );
  assert.deepEqual(snapshot(root), before);
});

test('augmentation binds after-policy/config assets and generic rollback restores activation as well as files', (t) => {
  const { root } = fixture(t);
  const config = configuration('.tools/owned hooks');
  const base = mutationPlan({
    root,
    alignment,
    changes: [
      {
        path: 'stavel.config.json',
        content: JSON.stringify(config),
        reason: 'explicit selected policy change',
      },
    ],
  });
  const selected = augmentGitGuardPlan(base, { config, bundlePath });
  assert.equal(selected.plan.gitGuardActivation!.hooksPath, '.tools/owned hooks');
  const result = applyPlan(selected.plan);
  assert.equal(verifyGitGuardActivation(selected.activation!), true);
  assert.equal(inspectGitGuards({ root, bundlePath }).active, true);
  rollbackMigration({ root, journal: result.journal! });
  assert.equal(g(root, ['config', '--get', 'core.hooksPath'], { allowFailure: true }).status, 1);
  assert.equal(fs.existsSync(path.join(root, '.tools/owned hooks/pre-commit')), false);
});

test('explicit runtime upgrade previews owned updates, runs the upgraded guard and rolls back exact assets without rewriting private config', (t) => {
  const { root, directory } = fixture(t),
    oldBundle = path.join(directory, 'old.cjs'),
    newBundle = path.join(directory, 'new.cjs');
  fs.copyFileSync(bundlePath, oldBundle);
  fs.writeFileSync(
    newBundle,
    Buffer.concat([
      fs.readFileSync(bundlePath),
      Buffer.from('\n// fixture upgraded distribution\n'),
    ]),
  );
  g(root, ['config', 'fixture.private', 'PRIVATE_UPGRADE_FIXTURE']);
  const original = planGitGuardInstallation({ root, bundlePath: oldBundle, alignment });
  applyPlan(original.assets);
  const oldRuntime = fs.readFileSync(path.join(root, '.stavel-hooks/stavel.git-hook.cjs')),
    oldOwnership = fs.readFileSync(path.join(root, '.stavel-hooks/ownership.json')),
    oldConfig = fs.readFileSync(path.join(root, '.git/config'));
  const receipts = fs.readdirSync(path.join(root, '.git/stavel-guards'));
  const before = snapshot(root),
    pinned = planGitGuardInstallation({ root, bundlePath: newBundle, alignment });
  assert.equal(pinned.assets.operations.length, 0);
  assert.deepEqual(snapshot(root), before);
  const selected = planGitGuardInstallation({
    root,
    bundlePath: newBundle,
    alignment,
    upgradeRuntime: true,
  });
  assert.deepEqual(selected.assets.operations.map((operation) => operation.path).sort(), [
    '.stavel-hooks/ownership.json',
    '.stavel-hooks/stavel.git-hook.cjs',
  ]);
  assert.equal(JSON.stringify(selected.assets).includes('PRIVATE_UPGRADE_FIXTURE'), false);
  assert.deepEqual(snapshot(root), before);
  applyPlan(selected.assets, { dryRun: true });
  assert.deepEqual(snapshot(root), before);
  const result = applyPlan(JSON.parse(JSON.stringify(selected.assets)));
  assert.deepEqual(
    fs.readFileSync(path.join(root, '.stavel-hooks/stavel.git-hook.cjs')),
    fs.readFileSync(newBundle),
  );
  assert.equal(verifyGitGuardActivation(selected.activation!), true);
  assert.deepEqual(fs.readFileSync(path.join(root, '.git/config')), oldConfig);
  assert.deepEqual(fs.readdirSync(path.join(root, '.git/stavel-guards')), receipts);
  const protectedHead = g(root, ['rev-parse', 'HEAD']).stdout.trim();
  assert.notEqual(
    g(root, ['commit', '--allow-empty', '-m', 'upgraded main refusal'], { allowFailure: true })
      .status,
    0,
  );
  assert.equal(g(root, ['rev-parse', 'HEAD']).stdout.trim(), protectedHead);
  g(root, ['switch', '-c', 'task/upgraded']);
  g(root, ['commit', '--allow-empty', '-m', 'upgraded task works']);
  rollbackMigration({ root, journal: result.journal! });
  assert.deepEqual(
    fs.readFileSync(path.join(root, '.stavel-hooks/stavel.git-hook.cjs')),
    oldRuntime,
  );
  assert.deepEqual(fs.readFileSync(path.join(root, '.stavel-hooks/ownership.json')), oldOwnership);
  assert.deepEqual(fs.readFileSync(path.join(root, '.git/config')), oldConfig);
  assert.deepEqual(fs.readdirSync(path.join(root, '.git/stavel-guards')), receipts);
  assert.equal(verifyGitGuardActivation(original.activation!), true);
  g(root, ['commit', '--allow-empty', '-m', 'rolled back task works']);
});

test('runtime upgrades preserve stale/user changes and cannot replace missing pins or unavailable package bytes', (t) => {
  for (const changed of ['stavel.git-hook.cjs', 'ownership.json']) {
    const { root, directory } = fixture(t),
      newer = path.join(directory, 'new.cjs');
    install(root);
    fs.writeFileSync(
      newer,
      Buffer.concat([fs.readFileSync(bundlePath), Buffer.from('\n// newer fixture\n')]),
    );
    const selected = planGitGuardInstallation({
      root,
      bundlePath: newer,
      alignment,
      upgradeRuntime: true,
    });
    fs.appendFileSync(path.join(root, '.stavel-hooks', changed), '\n// user edit\n');
    const before = snapshot(root);
    assert.throws(() => applyPlan(selected.assets), /stale|changed|modified|invalid/);
    assert.deepEqual(snapshot(root), before);
    assert.throws(() =>
      planGitGuardInstallation({ root, bundlePath: newer, alignment, upgradeRuntime: true }),
    );
    assert.deepEqual(snapshot(root), before);
  }
  const { root, directory } = fixture(t);
  install(root);
  const missingBundle = path.join(directory, 'absent.cjs'),
    before = snapshot(root);
  assert.throws(
    () =>
      planGitGuardInstallation({
        root,
        bundlePath: missingBundle,
        alignment,
        upgradeRuntime: true,
      }),
    /selected package bundle/,
  );
  assert.deepEqual(snapshot(root), before);
  fs.unlinkSync(path.join(root, '.stavel-hooks/stavel.git-hook.cjs'));
  const missing = snapshot(root);
  assert.throws(
    () => planGitGuardInstallation({ root, bundlePath, alignment, upgradeRuntime: true }),
    /intact owned assets/,
  );
  assert.deepEqual(snapshot(root), missing);
  const repair = planGitGuardInstallation({ root, bundlePath, alignment });
  assert.deepEqual(
    repair.assets.operations.map((operation) => operation.path),
    ['.stavel-hooks/stavel.git-hook.cjs'],
  );
  applyPlan(repair.assets);
  assert.equal(inspectGitGuards({ root, bundlePath }).ready, true);
});
