import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { discoverDefaultBranch } from './default-branch.service.js';
import { getQuestions } from './questions.service.js';

test('default branch follows remote HEAD rather than checked-out task branch', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-branch-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const git = (...args: string[]) =>
    execFileSync('git', ['-C', root, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  git('init', '--initial-branch', 'develop');
  git(
    '-c',
    'user.name=Fixture',
    '-c',
    'user.email=fixture@example.test',
    'commit',
    '--allow-empty',
    '-m',
    'fixture',
  );
  git('remote', 'add', 'origin', 'https://example.test/offline.git');
  git('update-ref', 'refs/remotes/origin/develop', 'HEAD');
  git('symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/develop');
  git('checkout', '-b', 'feat/task');
  assert.deepEqual(discoverDefaultBranch(root), { branch: 'develop', source: 'local origin/HEAD' });
});

test('ambiguous branches require selection and unborn default is discoverable', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-branch-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const git = (...args: string[]) =>
    execFileSync('git', ['-C', root, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
  git('init', '--initial-branch', 'release');
  assert.equal(discoverDefaultBranch(root).branch, 'release');
  git(
    '-c',
    'user.name=Fixture',
    '-c',
    'user.email=fixture@example.test',
    'commit',
    '--allow-empty',
    '-m',
    'fixture',
  );
  git('checkout', '-b', 'feat/task');
  assert.equal(discoverDefaultBranch(root).branch, undefined);
  git('branch', 'master');
  assert.equal(discoverDefaultBranch(root).branch, 'master');
  git('branch', 'main');
  assert.equal(discoverDefaultBranch(root).branch, undefined);
});

test('a dangling remote HEAD does not establish a default branch', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-branch-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const git = (...args: string[]) =>
    execFileSync('git', ['-C', root, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  git('init', '--initial-branch', 'develop');
  git(
    '-c',
    'user.name=Fixture',
    '-c',
    'user.email=fixture@example.test',
    'commit',
    '--allow-empty',
    '-m',
    'fixture',
  );
  git('remote', 'add', 'origin', 'https://example.test/offline.git');
  git('symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/retired');
  assert.equal(discoverDefaultBranch(root).branch, undefined);
});

test('inconclusive default protection requires an explicit branch or disabled policy', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-branch-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const options = { root, sourceRoot: process.cwd(), answers: { useDefaults: true } };
  const unresolved = getQuestions(options);
  assert.ok(unresolved.unresolved.includes('configuration.workflow.gitProtection'));
  assert.match(
    unresolved.questions.find((question) => question.id === 'configuration.workflow.gitProtection')!
      .prompt,
    /inconclusive/,
  );
  for (const policy of [
    { enabled: false, protectedBranches: [], hooksPath: '.stavel-hooks' },
    { enabled: true, protectedBranches: ['develop'], hooksPath: '.stavel-hooks' },
  ]) {
    const selected = getQuestions({
      ...options,
      answers: {
        useDefaults: true,
        configuration: { schemaVersion: 1, workflow: { gitProtection: policy } },
      },
    });
    assert.equal(selected.unresolved.includes('configuration.workflow.gitProtection'), false);
    assert.deepEqual(selected.resolved['configuration.workflow.gitProtection'], policy);
  }
});

test('explicit empty protected branches require correction even when the default is known', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-branch-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  execFileSync('git', ['-C', root, 'init', '--initial-branch', 'develop'], {
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const result = getQuestions({
    root,
    sourceRoot: process.cwd(),
    answers: {
      useDefaults: true,
      configuration: {
        schemaVersion: 1,
        workflow: {
          gitProtection: {
            enabled: true,
            protectedBranches: [],
          },
        },
      },
    },
  });
  assert.ok(result.unresolved.includes('configuration.workflow.gitProtection'));
  assert.equal(result.resolved['configuration.workflow.gitProtection'], undefined);
});

test('omitted guard decisions require selection only when the effective baseline enables guards', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-branch-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const options = { root, sourceRoot: process.cwd(), answers: { useDefaults: false } };
  assert.ok(getQuestions(options).unresolved.includes('configuration.workflow.gitProtection'));
  fs.mkdirSync(path.join(root, '.stavel-config'));
  fs.writeFileSync(
    path.join(root, '.stavel-config/stavel.config.json'),
    JSON.stringify({
      schemaVersion: 1,
      topics: {},
    }),
  );
  const standalone = getQuestions(options);
  assert.equal(standalone.unresolved.includes('configuration.workflow.gitProtection'), false);
  assert.equal(standalone.resolved['configuration.workflow.gitProtection'], undefined);
});
