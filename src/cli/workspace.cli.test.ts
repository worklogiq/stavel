import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

test('work CLI exposes pointer-owned status with read-only missing state and explicit creation', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-cli-work-'));
  fs.writeFileSync(
    path.join(root, 'stavel.config.json'),
    JSON.stringify({
      schemaVersion: 1,
      workflow: { work: { backend: 'legacy-json' } },
    }),
  );
  const cli = path.resolve('dist/stavel.cli.cjs');
  const invoke = (args: string[]) =>
    spawnSync(process.execPath, [cli, 'work', ...args, '--target', root, '--json'], {
      cwd: root,
      encoding: 'utf8',
      timeout: 15000,
    });
  const missing = invoke(['list']);
  assert.equal(missing.status, 0, missing.stderr);
  assert.equal(JSON.parse(missing.stdout).state, 'missing');
  assert.deepEqual(fs.readdirSync(root), ['stavel.config.json']);
  const args = [
    'create',
    '--capability',
    'cli',
    '--status-file',
    'product/capabilities/cli/cli.status.json',
    '--title',
    'CLI',
    '--owner',
    'fixture',
  ];
  const preview = invoke([...args, '--dry-run']);
  assert.equal(preview.status, 0, preview.stderr);
  assert.deepEqual(fs.readdirSync(root), ['stavel.config.json']);
  const applied = invoke([...args, '--apply']);
  assert.equal(applied.status, 0, applied.stderr);
  const listed = invoke(['list']);
  assert.equal(listed.status, 0, listed.stderr);
  const report = JSON.parse(listed.stdout);
  assert.equal(report.state, 'empty');
  assert.equal(report.capabilities.length, 1);
  assert.equal(report.items.length, 0);
  const registry = JSON.parse(
    fs.readFileSync(path.join(root, 'docs/internal/work-index.json'), 'utf8'),
  );
  assert.deepEqual(Object.keys(registry).sort(), ['capabilities', 'schemaVersion']);
});
