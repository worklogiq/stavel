import { spawnSync } from 'node:child_process';
import test from 'node:test';
import assert from 'node:assert/strict';
import { activationFixture, activationFile } from '../configuration/activation.fixture.js';
import { snapshot } from '../configuration/configuration.fixture.js';

test('A23 public activation requires a separate current approval and rereads the active receipt', (t) => {
  const f = activationFixture(t);
  const invoke = (...args: string[]) =>
    spawnSync(
      process.execPath,
      ['dist/stavel.cli.cjs', 'config', 'activate', '--target', f.root, ...args],
      { encoding: 'utf8' },
    );
  const run = (...args: string[]) => {
    const result = invoke(...args, '--json');
    assert.equal(result.status, 0, result.stderr || result.stdout);
    return JSON.parse(result.stdout);
  };
  const before = snapshot(f.root);
  assert.equal(run().activation, 'blocked');
  assert.equal(invoke('--apply').status, 1);
  assert.equal(invoke('--apply', '--approve', 'p1').status, 1);
  const { promotion } = f.authorize();
  const approval = ['--approve', promotion.id];
  assert.equal(run(...approval, '--preview').state, 'preview');
  assert.equal(run(...approval, '--apply', '--dry-run').state, 'preview');
  assert.deepEqual(snapshot(f.root), before);
  assert.equal(run(...approval, '--apply').status.effective, true);
  const active = f.read(activationFile);
  assert.equal(run().activation, 'effective');
  assert.equal(invoke(...approval, '--apply').status, 1);
  promotion.revoked = true;
  f.save();
  assert.match(invoke().stdout, /degraded/);
  assert.equal(f.read(activationFile), active);
});
