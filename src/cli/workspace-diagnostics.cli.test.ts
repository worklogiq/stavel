import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { diagnoseExecutionPacket } from '../lifecycle/packet-diagnostics.service.js';

test('packet diagnostic projection is explicit and read-only in the packaged CLI and check', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel diagnosis '));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const run = (...args: string[]) =>
    spawnSync(process.execPath, [path.resolve('dist/stavel.cli.cjs'), ...args, '--target', root], {
      cwd: root,
      encoding: 'utf8',
    });
  const name = 'owner/execution/sample/packet.manifest.json';
  const args = ['packet', 'read', '--diagnose', '--input', name];
  const result = run(...args, '--limit', '1');
  assert.equal(result.status, 1);
  assert.deepEqual(JSON.parse(result.stdout), diagnoseExecutionPacket(root, name, { limit: 1 }));
  const unsafe = run('check', '--input', '../origin?token=PRIVATE-VALUE');
  assert.equal(unsafe.status, 1);
  assert.ok(!unsafe.stdout.includes('PRIVATE-VALUE'));
  const check = run('check', '--input', name);
  assert.equal(check.status, 1);
  assert.deepEqual(JSON.parse(check.stdout).packet, diagnoseExecutionPacket(root, name));
  for (const options of [
    ['--apply'],
    ['--limit', '0'],
    ['--limit', '201'],
    ['--cursor', 'expired'],
  ]) {
    const refused = run(...args, ...options);
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /Refused/);
  }
  assert.equal(run('packet', 'update', '--diagnose', '--apply').status, 1);
  assert.deepEqual(fs.readdirSync(root), []);
});

test('document inspection separates exchange, authority and profile without printing private field values', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel metadata '));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const name = 'sample.req.md';
  fs.writeFileSync(
    path.join(root, name),
    '# Test\n\n<!-- mdcomposer:meta\ntitle: Test\nstate: accepted\nprivate: hidden-value\n-->\n',
  );
  const result = spawnSync(
    process.execPath,
    [path.resolve('dist/stavel.cli.cjs'), 'inspect', '--input', name, '--target', root],
    { cwd: root, encoding: 'utf8' },
  );
  assert.equal(result.status, 0, result.stderr);
  const value = JSON.parse(result.stdout);
  assert.ok(value.exchangeMissing.includes('owner'));
  assert.ok(value.acceptanceMissing);
  assert.equal(result.stdout.includes('hidden-value'), false);
  assert.deepEqual(fs.readdirSync(root), [name]);
});
