import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { promisify } from 'node:util';
import { applyPlan, rollbackMigration } from '../migration/migration.service.js';
import {
  alignment,
  bundlePath,
  configuration,
  fixture,
  g,
  install,
  write,
} from './git-guard.fixture.js';
import { inspectGitGuards } from './inspection.service.js';
import { planGitGuardInstallation } from './installation.service.js';
import { gitFacts } from './repository.service.js';

function linked(t: TestContext) {
  const { root, directory } = fixture(t);
  install(root);
  g(root, ['switch', '-c', 'task/setup']);
  g(root, ['add', 'stavel.config.json', '.stavel-hooks']);
  g(root, ['commit', '-m', 'install owned guards']);
  const add = (name: string) => {
    const tree = path.join(directory, 'tree ' + name);
    g(root, ['worktree', 'add', '-b', 'task/' + name, tree]);
    return tree;
  };
  return { root, directory, add };
}

test('concurrent linked commits use independent branch, index, policy and runtime', async (t) => {
  const { root, add } = linked(t);
  const trees = [add('one'), add('two')];
  const before = fs.readFileSync(path.join(root, '.git/config'));
  await Promise.all(
    trees.map(async (tree) => {
      assert.equal(inspectGitGuards({ root: tree, bundlePath }).ready, true);
      write(tree, 'seed.txt', path.basename(tree));
      await promisify(execFile)('git', ['-C', tree, 'commit', '-am', 'task edit']);
      assert.equal(g(tree, ['show', 'HEAD:seed.txt']).stdout, path.basename(tree));
    }),
  );
  assert.equal(g(root, ['show', 'HEAD:seed.txt']).stdout, 'seed');
  const tree = trees[0]!;
  const policy = configuration();
  write(tree, 'stavel.config.json', {
    ...policy,
    workflow: { gitProtection: { enabled: true, protectedBranches: ['task/one'] } },
  });
  const attempt = () =>
    g(tree, ['commit', '--allow-empty', '-m', 'refuse'], { allowFailure: true });
  assert.match(attempt().stderr, /blocked commit.*task\/one/);
  g(tree, ['switch', '--detach']);
  assert.match(attempt().stderr, /detached-HEAD/);
  assert.deepEqual(fs.readFileSync(path.join(root, '.git/config')), before);
});

test('rejects copied pointers, redirected Git state and conflicting hook selection', (t) => {
  const { root, directory, add } = linked(t);
  const tree = add('authentic');
  const copy = path.join(directory, 'copy');
  fs.mkdirSync(copy);
  fs.copyFileSync(path.join(tree, '.git'), path.join(copy, '.git'));
  assert.equal(gitFacts(copy).state, 'unsupported');
  const admin = g(tree, ['rev-parse', '--absolute-git-dir']).stdout.trim();
  const previous = process.env.GIT_DIR;
  try {
    process.env.GIT_DIR = admin;
    assert.equal(gitFacts(root).state, 'unsupported');
  } finally {
    if (previous === undefined) delete process.env.GIT_DIR;
    else process.env.GIT_DIR = previous;
  }
  const adminFile = path.join(admin, 'gitdir');
  const pointer = fs.readFileSync(adminFile);
  fs.writeFileSync(adminFile, path.join(directory, 'absent', '.git'));
  assert.equal(gitFacts(tree).state, 'unsupported');
  fs.writeFileSync(adminFile, pointer);
  g(root, ['config', '--add', 'core.hooksPath', '.stavel-hooks']);
  assert.equal(gitFacts(tree).state, 'unsupported');
  assert.throws(
    () => planGitGuardInstallation({ root: tree, bundlePath, alignment }),
    /preserves existing/,
  );
});

test('linked runtime upgrades are reversible without shared activation', (t) => {
  const { root, directory, add } = linked(t);
  const tree = add('upgrade');
  const config = fs.readFileSync(path.join(root, '.git/config'));
  const next = path.join(directory, 'candidate.cjs');
  fs.writeFileSync(next, Buffer.concat([fs.readFileSync(bundlePath), Buffer.from('\n// trial\n')]));
  const options = { root: tree, bundlePath: next, alignment };
  assert.equal(inspectGitGuards(options).ready, false);
  const selected = planGitGuardInstallation({ ...options, upgradeRuntime: true });
  assert.equal(selected.activation, undefined);
  assert.equal(selected.assets.operations.length, 2);
  applyPlan(selected.assets, { dryRun: true });
  const receipt = applyPlan(selected.assets);
  assert.equal(inspectGitGuards(options).ready, true);
  g(tree, ['commit', '--allow-empty', '-m', 'upgraded']);
  rollbackMigration({ root: tree, journal: receipt.journal! });
  assert.equal(inspectGitGuards({ root: tree, bundlePath }).ready, true);
  assert.deepEqual(fs.readFileSync(path.join(root, '.git/config')), config);
});
