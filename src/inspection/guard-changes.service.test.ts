import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import { bundlePath, configuration, fixture, g, install } from '../git-guard/git-guard.fixture.js';
import { contextChanges } from './context-changes.service.js';

const runner = '.stavel-hooks/stavel.git-hook.cjs';
const manifest = '.stavel-hooks/ownership.json';
function replace(root: string, body: Buffer, seal = true) {
  fs.writeFileSync(path.join(root, runner), body);
  if (seal) {
    const file = path.join(root, manifest);
    const owner = JSON.parse(fs.readFileSync(file, 'utf8'));
    owner.files['stavel.git-hook.cjs'] = digest(body);
    fs.writeFileSync(file, jsonText(owner));
  }
}
function upgrade(t: TestContext) {
  const { root, directory } = fixture(t);
  fs.writeFileSync(path.join(root, '.gitignore'), '.stavel/journals/\n');
  g(root, ['config', 'core.autocrlf', 'false']);
  install(root);
  g(root, ['switch', '-c', 'task/upgrade']);
  const bundle = fs.readFileSync(bundlePath);
  // A prior owned runner with identical behavior for this fixture.
  replace(root, Buffer.concat([bundle, Buffer.from('\n// prior revision\n')]));
  g(root, ['add', 'stavel.config.json', '.stavel-hooks', '.gitignore']);
  g(root, ['update-index', '--chmod=+x', '.stavel-hooks/pre-commit', '.stavel-hooks/pre-push']);
  g(root, ['commit', '-m', 'prior owned release']);
  const base = g(root, ['rev-parse', 'HEAD']).stdout.trim();
  replace(root, bundle);
  g(root, ['commit', '-am', 'owned upgrade']);
  const clone = path.join(directory, 'clean');
  g(root, ['clone', '--no-local', '.', clone]);
  g(clone, ['config', 'user.name', 'Guard fixture']);
  g(clone, ['config', 'user.email', 'guard@example.invalid']);
  return {
    base,
    root,
    clone,
    directory,
    read: (where = clone) => contextChanges(where, true, base)!,
  };
}

test('tracked upgrade binds active and inactive clones and linked worktrees without writes', (t) => {
  const { root, clone, read, directory } = upgrade(t);
  const linked = path.join(directory, 'linked');
  g(root, ['worktree', 'add', '-b', 'task/linked', linked]);
  const cleanLinked = path.join(directory, 'clean-linked');
  g(clone, ['worktree', 'add', '-b', 'task/clean-linked', cleanLinked]);
  for (const where of [cleanLinked, root, clone, linked]) {
    const index = g(where, ['rev-parse', '--git-path', 'index']).stdout.trim();
    const files = [
      path.resolve(where, index),
      path.join(root, '.git/config'),
      path.join(clone, '.git/config'),
    ];
    const snapshot = () => files.map((file) => fs.readFileSync(file));
    const before = snapshot();
    const { guard, paths } = read(where);
    assert.deepEqual(paths, [manifest, runner]);
    assert.deepEqual(guard?.paths, paths);
    assert.equal(guard?.active, where === root || where === linked);
    assert.equal(
      guard?.checkout,
      where === linked || where === cleanLinked ? 'worktree' : 'ordinary',
    );
    assert.notEqual(
      guard?.base.hashes['stavel.git-hook.cjs'],
      guard?.candidate.hashes['stavel.git-hook.cjs'],
    );
    assert.equal(guard?.expectedRunner, digest(fs.readFileSync(bundlePath)));
    assert.deepEqual(snapshot(), before);
  }
  const inactive = read().candidate;
  const foreignHook = path.join(clone, '.git/hooks/pre-commit');
  fs.writeFileSync(foreignHook, 'foreign');
  assert.throws(() => read(cleanLinked), /Unsafe guard/);
  fs.unlinkSync(foreignHook);
  const extra = path.join(clone, '.stavel-hooks', 'foreign');
  fs.writeFileSync(extra, 'not owned');
  assert.throws(() => read(), /Foreign guard path/);
  fs.unlinkSync(extra);
  install(clone);
  assert.notEqual(read().candidate, inactive);
});

test('foreign hidden paths, hardlinks, weaker protection, modes and resealed runner refuse', (t) => {
  const { clone, read, directory } = upgrade(t);
  const foreign = path.join(clone, '.other');
  fs.mkdirSync(foreign);
  fs.writeFileSync(path.join(foreign, 'file'), 'hidden');
  assert.throws(() => read(), /Restricted/);
  fs.unlinkSync(path.join(foreign, 'file'));
  const alias = path.join(directory, 'alias');
  fs.linkSync(path.join(clone, runner), alias);
  assert.throws(() => read(), /Unsafe/);
  fs.unlinkSync(alias);
  const save = (reason: string) => g(clone, ['commit', '-am', reason]);
  const protection = configuration();
  protection.workflow!.gitProtection!.protectedBranches = ['main'];
  fs.writeFileSync(path.join(clone, 'stavel.config.json'), JSON.stringify(protection));
  save('weaker');
  assert.throws(() => read(), /weakens/);
  fs.writeFileSync(path.join(clone, 'stavel.config.json'), JSON.stringify(configuration()));
  save('restore policy');
  g(clone, ['update-index', '--chmod=-x', '.stavel-hooks/pre-push']);
  g(clone, ['commit', '-m', 'lost executable bit']);
  assert.throws(() => read(), /mode/);
  g(clone, ['update-index', '--chmod=+x', '.stavel-hooks/pre-push']);
  g(clone, ['commit', '-m', 'restore executable bit']);
  const different = Buffer.from('// foreign runner');
  replace(clone, different, false);
  save('unowned edit');
  assert.throws(() => read(), /ownership/);
  const invalidBase = g(clone, ['rev-parse', 'HEAD']).stdout.trim();
  replace(clone, different);
  save('resealed');
  assert.throws(() => read(), /independent distribution/);
  replace(clone, fs.readFileSync(bundlePath));
  save('restore owned bytes');
  assert.throws(() => contextChanges(clone, true, invalidBase), /ownership/);
});
