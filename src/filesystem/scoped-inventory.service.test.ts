import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { sourceInventory } from '../effects/source-inventory.service.js';
import { repositoryFiles } from './filesystem.service.js';

function fixture(t: test.TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-scoped-inventory-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [name, content] of Object.entries({
    'docs/work.recon.md': '# Work',
    'docs/new.MD': '# New work',
    'docs/assets/example.txt': 'Not Markdown',
    'docs-other/outside.md': '# Outside roots',
    'state/unrelated.md': '# Large unrelated working state',
  })) {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), content);
  }
  return root;
}

test('filesystem fallback only traverses selected roots, not unrelated working state', (t) => {
  const root = fixture(t);
  const original = fs.readdirSync;
  const forbidden = new Set([root, path.join(root, 'state'), path.join(root, 'docs-other')]);
  fs.readdirSync = ((...args: Parameters<typeof fs.readdirSync>) => {
    assert.equal(
      forbidden.has(String(args[0])),
      false,
      'unexpected traversal outside selected roots',
    );
    return original(...args);
  }) as typeof fs.readdirSync;
  try {
    assert.deepEqual(sourceInventory(root, ['docs']), ['docs/new.MD', 'docs/work.recon.md']);
    assert.deepEqual(repositoryFiles(root, []), []);
  } finally {
    fs.readdirSync = original;
  }
});

test('Git inventory includes selected untracked Markdown and skips ignored trees', (t) => {
  const root = fixture(t);
  execFileSync('git', ['init', '--quiet', root]);
  fs.writeFileSync(path.join(root, '.gitignore'), 'docs/ignored/\n');
  fs.mkdirSync(path.join(root, 'docs/ignored'));
  fs.writeFileSync(path.join(root, 'docs/ignored/hidden.md'), '# Ignored work');
  execFileSync('git', ['-C', root, 'add', 'docs/work.recon.md']);
  assert.deepEqual(sourceInventory(root, ['docs']), ['docs/new.MD', 'docs/work.recon.md']);
  assert.deepEqual(sourceInventory(root, ['docs', 'docs/assets']), [
    'docs/new.MD',
    'docs/work.recon.md',
  ]);
  assert.throws(() => sourceInventory(root, ['../escape']), /contained relative path/);
});
