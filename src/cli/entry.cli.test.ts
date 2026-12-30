import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

test('legacy launcher reports engine before parsing sibling, then checks sibling integrity', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel runtime '));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const entry = path.join(dir, 'stavel.cli.cjs');
  fs.copyFileSync('dist/stavel.cli.cjs', entry);
  const modern = path.join(dir, 'stavel.runtime.cjs');
  const fixture = path.join(dir, 'version.cjs');
  fs.writeFileSync(
    fixture,
    "Object.defineProperty(process.versions,'node',{value:process.env.VERSION_FIXTURE})",
  );
  const run = (version: string, ...args: string[]) =>
    spawnSync(process.execPath, ['--require', fixture, entry, ...args], {
      cwd: dir,
      encoding: 'utf8',
      env: { ...process.env, VERSION_FIXTURE: version },
    });
  const missing = run('20.19.0', '--version');
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /missing or mismatched/i);
  fs.writeFileSync(modern, 'this is invalid syntax');
  for (const version of ['16.20.2', '20.18.9', '20.9.99']) {
    const denied = run(version, '--version');
    assert.equal(denied.status, 1);
    assert.equal(denied.stdout, '');
    assert.ok(denied.stderr.includes(version) && denied.stderr.includes('>=20.19.0'));
    const json = run(version, 'help', '--json');
    assert.equal(json.status, 1);
    assert.equal(json.stderr, '');
    const { error } = JSON.parse(json.stdout);
    assert.equal(error.code, 'unsupported-runtime');
    assert.equal(error.actual, version);
    assert.equal(error.required, '>=20.19.0');
  }
  for (const version of ['20.19.0', '21.0.0', '24.0.0']) {
    const result = run(version, '--json');
    assert.equal(result.status, 1);
    assert.equal(JSON.parse(result.stdout).error.code, 'invalid-runtime');
  }
});

test('standalone aliases do not resolve a foreign checkout or accept extra flags', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel alias '));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(path.join(dir, 'stavel.config.json'), '{');
  fs.writeFileSync(path.join(dir, 'VERSION'), 'foreign');
  const run = (...args: string[]) =>
    spawnSync(process.execPath, [path.resolve('dist/stavel.cli.cjs'), ...args], {
      cwd: dir,
      encoding: 'utf8',
    });
  for (const alias of ['--version', '-v', '--v']) {
    const result = run(alias);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, fs.readFileSync('VERSION', 'utf8').trim() + '\n');
    assert.equal(run(alias, '--help').status, 1);
  }
  assert.equal(run('version').status, 1);
  assert.equal(run('--vv').status, 1);
  assert.deepEqual(fs.readdirSync(dir).sort(), ['VERSION', 'stavel.config.json']);
});
