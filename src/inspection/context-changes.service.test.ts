import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fixture } from '../philosophies/concept.fixture.js';
import { resolveEngineeringContext as read } from './engineering-context.service.js';
import { contextChanges } from './context-changes.service.js';

test('changed candidate binds exact comparison, both move ends, working layers and off-scope effects', (t) => {
  const { root, write } = fixture(t);
  const git = (...args: string[]) =>
    execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
  git('init', '-q');
  git('config', 'user.name', 'Fixture');
  git('config', 'user.email', 'fixture@example.invalid');
  write('api/file.ts', 'original');
  write('api/deleted.ts', 'remove');
  write(
    'stavel.config.json',
    JSON.stringify({
      schemaVersion: 1,
      workflow: {
        context: { schemaVersion: 1, mode: 'warn' },
        scopes: [
          {
            id: 'dashboard',
            path: 'frontend',
            configuration: {
              schemaVersion: 1,
              workflow: { context: { schemaVersion: 1, mode: 'enforce' } },
            },
          },
        ],
      },
    }),
  );
  git('add', '.');
  git('commit', '-qm', 'base');
  const base = git('rev-parse', 'HEAD'),
    options = { root, scope: 'api', stage: 'review', changed: true, base };
  assert.equal(read(options).gate.result, 'blocked');
  assert.throws(() => read({ ...options, base: undefined }), /base/);
  assert.throws(() => read({ ...options, base: 'absent' }), /history/);
  git('mv', 'api/file.ts', 'api/service.ts');
  git('commit', '-qm', 'move');
  write('api/service.ts', 'staged');
  git('add', 'api/service.ts');
  write('api/service.ts', 'working');
  fs.unlinkSync(path.join(root, 'api/deleted.ts'));
  write('frontend/screen.tsx', '<form />');
  const index = fs.readFileSync(path.join(root, '.git/index'));
  const result = read(options),
    diff = result.changes!;
  assert.deepEqual(diff.committed, ['api/file.ts', 'api/service.ts']);
  assert.deepEqual(diff.staged, ['api/service.ts']);
  assert.deepEqual(diff.unstaged, ['api/deleted.ts', 'api/service.ts']);
  assert.deepEqual(diff.untracked, ['frontend/screen.tsx']);
  assert.equal(diff.mergeBase, base);
  assert.notEqual(diff.head, base);
  assert.equal(result.gate.result, 'blocked');
  assert.ok(result.scopes.some((s) => s.scope === 'frontend' && s.mode === 'enforce'));
  assert.ok(result.unresolvedSources.includes('ui.frontend'));
  assert.deepEqual(fs.readFileSync(path.join(root, '.git/index')), index);
  write('api/service.ts', 'different');
  assert.notEqual(contextChanges(root, true, base)!.candidate, diff.candidate);
  git('update-index', '--assume-unchanged', 'api/service.ts');
  assert.throws(() => read(options), /Incomplete checkout/);
  git('update-index', '--no-assume-unchanged', 'api/service.ts');
  git('update-index', '--skip-worktree', 'api/service.ts');
  assert.throws(() => read(options), /Incomplete checkout/);
});

test('nested directory configuration requires disambiguation even with no other visible files', (t) => {
  const { root, write } = fixture(t);
  const home = '.stavel-config/stavel.config.json';
  write(home, '{"schemaVersion":1,"topics":{}}');
  assert(read({ root }).readiness.authoring);
  write('deps/sub/' + home, '{"schemaVersion":1,"topics":{}}');
  assert.throws(() => read({ root }), /Multiple project roots/);
  assert(read({ root: path.join(root, 'deps/sub') }).readiness.authoring);
  execFileSync('git', ['init', '-q'], { cwd: root });
  assert.throws(() => read({ root }), /Multiple project roots/);
  assert(read({ root: path.join(root, 'deps/sub') }).readiness.authoring);
});

test('concurrent source change refuses the first joined observation and does not return stale content', (t) => {
  const { root, write } = fixture(t);
  const file = 'AGENTS.md';
  write(file, 'One');
  const name = path.join(root, file);
  const original = fs.readFileSync;
  let injected = false;
  t.mock.method(fs, 'readFileSync', function (...args: Parameters<typeof original>) {
    const value = original(...args);
    if (args[0] === name && !injected) {
      injected = true;
      write(file, 'Two');
    }
    return value;
  });
  assert.throws(() => read({ root }), /changed/);
  assert(injected);
  assert(read({ root }).readiness.authoring);
});
