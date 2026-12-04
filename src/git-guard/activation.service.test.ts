import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { applyPlan } from '../migration/migration.service.js';
import {
  preflightGitGuardActivation,
  verifyGitGuardActivation,
} from './activation-preflight.service.js';
import { activateGitGuards } from './activation.service.js';
import {
  alignment,
  bundlePath,
  fixture,
  g,
  install,
  snapshot,
  write,
} from './git-guard.fixture.js';
import { inspectGitGuards } from './inspection.service.js';
import { planGitGuardInstallation } from './installation.service.js';
import { recoverGitGuardInstallation } from './recovery.service.js';

test('stale config/foreign Git lock refuse without activating or removing locks', (t) => {
  const { root } = fixture(t);
  const selected = planGitGuardInstallation({ root, bundlePath, alignment });
  g(root, ['config', 'fixture.changed', 'user-edit']);
  const before = snapshot(root);
  assert.throws(() => applyPlan(selected.assets), /config changed|stale/);
  assert.deepEqual(snapshot(root), before);
  const fresh = planGitGuardInstallation({ root, bundlePath, alignment });
  write(root, '.git/config.lock', 'foreign writer');
  const locked = snapshot(root);
  assert.throws(() => applyPlan(fresh.assets), /config.lock|foreign|incomplete/);
  assert.equal(fs.readFileSync(path.join(root, '.git/config.lock'), 'utf8'), 'foreign writer');
  assert.equal(g(root, ['config', '--get', 'core.hooksPath'], { allowFailure: true }).status, 1);
  assert.ok(Object.keys(locked).length);
});

test('a successful guard preflight does not hide later local config or foreign hook changes', (t) => {
  for (const change of ['config', 'foreign-hook'] as const) {
    const { root } = fixture(t),
      originalConfig = fs.readFileSync(path.join(root, '.git/config'));
    const selected = install(root);
    write(root, '.git/config', originalConfig);
    preflightGitGuardActivation(selected.activation!);
    if (change === 'config') g(root, ['config', 'fixture.afterPreflight', 'preserve user choice']);
    else
      write(
        root,
        '.git/hooks/pre-commit',
        '#!/bin/sh\n# Foreign integration added after preflight\n',
      );
    const changed = snapshot(root);
    assert.throws(
      () => activateGitGuards(selected.activation!),
      change === 'config' ? /config changed after guard preview/ : /custom files|foreign/,
    );
    assert.deepEqual(snapshot(root), changed);
    assert.equal(fs.existsSync(path.join(root, '.stavel/runtime/writer.lock')), false);
  }
});

test('activation rechecks foreign integration after acquiring its writer lock', (t) => {
  const { root } = fixture(t),
    originalConfig = fs.readFileSync(path.join(root, '.git/config'));
  const selected = install(root);
  write(root, '.git/config', originalConfig);
  const before = snapshot(root),
    foreign = '#!/bin/sh\n# Foreign integration appeared at the activation boundary\n';
  const writer = path.join(root, '.stavel/runtime/writer.lock'),
    foreignHook = path.join(root, '.git/hooks/pre-commit');
  const originalWrite = fs.writeFileSync;
  let injected = false;
  const writes = t.mock.method(
    fs,
    'writeFileSync',
    (...args: Parameters<typeof fs.writeFileSync>) => {
      const result = originalWrite(...args);
      if (!injected && String(args[0]) === writer) {
        injected = true;
        originalWrite(foreignHook, foreign);
      }
      return result;
    },
  );
  assert.throws(() => activateGitGuards(selected.activation!), /custom files|foreign/);
  writes.mock.restore();
  assert.equal(
    injected,
    true,
    'foreign integration must arrive after the owned writer lock is acquired',
  );
  assert.deepEqual(snapshot(root), {
    ...before,
    '.git/hooks/pre-commit': Buffer.from(foreign).toString('base64'),
  });
  assert.equal(fs.existsSync(path.join(root, '.git/config.lock')), false);
  assert.equal(fs.existsSync(writer), false);
});

test('injected activation interruption retains private journal and resumes; rollback restores config before removing owned assets', (t) => {
  const { root } = fixture(t);
  const originalConfig = fs.readFileSync(path.join(root, '.git/config')),
    selected = planGitGuardInstallation({ root, bundlePath, alignment });
  const rename = fs.renameSync;
  fs.renameSync = ((...args: Parameters<typeof fs.renameSync>) => {
    if (String(args[1]) === path.join(root, '.git/config'))
      throw new Error('fixture activation rename interrupted');
    return rename(...args);
  }) as typeof fs.renameSync;
  try {
    assert.throws(() => applyPlan(selected.assets), /activation incomplete|hooks resume/);
  } finally {
    fs.renameSync = rename;
  }
  assert.deepEqual(fs.readFileSync(path.join(root, '.git/config')), originalConfig);
  assert.ok(fs.existsSync(path.join(root, '.git/config.lock')));
  assert.ok(fs.existsSync(path.join(root, '.git/stavel-guards')));
  const pending = inspectGitGuards({ root, bundlePath });
  assert.equal(pending.ready, false);
  assert.equal(pending.repairable, false);
  assert.ok(pending.issues.some((issue) => issue.code === 'activation-pending'));
  const before = snapshot(root);
  recoverGitGuardInstallation({ root, mode: 'resume', dryRun: true });
  assert.deepEqual(snapshot(root), before);
  recoverGitGuardInstallation({ root, mode: 'resume' });
  assert.equal(verifyGitGuardActivation(selected.activation!), true);
  assert.equal(fs.existsSync(path.join(root, '.git/config.lock')), false);
  recoverGitGuardInstallation({ root, mode: 'rollback', activation: selected.activation });
  assert.deepEqual(fs.readFileSync(path.join(root, '.git/config')), originalConfig);
  assert.equal(fs.existsSync(path.join(root, '.stavel-hooks/pre-commit')), false);
});

test('recovery preserves intervening local config/asset changes and tampered private receipts', (t) => {
  for (const what of ['config', 'asset', 'journal']) {
    const { root } = fixture(t),
      selected = install(root);
    if (what === 'config') g(root, ['config', 'fixture.later', 'preserve']);
    if (what === 'asset')
      fs.appendFileSync(path.join(root, '.stavel-hooks/pre-push'), '\n# user change\n');
    if (what === 'journal') {
      const name = fs.readdirSync(path.join(root, '.git/stavel-guards'))[0]!;
      fs.appendFileSync(path.join(root, '.git/stavel-guards', name), '\ncorrupt');
    }
    const before = snapshot(root);
    assert.throws(() =>
      recoverGitGuardInstallation({ root, mode: 'rollback', activation: selected.activation }),
    );
    assert.deepEqual(snapshot(root), before);
  }
});

test('saved receipt retry preserves a foreign empty Git lock and never leaves a false own writer claim', (t) => {
  const { root } = fixture(t),
    beforeConfig = fs.readFileSync(path.join(root, '.git/config')),
    selected = install(root);
  write(root, '.git/config', beforeConfig);
  write(root, '.git/config.lock', Buffer.alloc(0));
  const before = snapshot(root);
  assert.throws(() => activateGitGuards(selected.activation!), /foreign Git config.lock/);
  assert.deepEqual(snapshot(root), before);
  assert.equal(fs.existsSync(path.join(root, '.stavel/runtime/writer.lock')), false);
  assert.equal(fs.readFileSync(path.join(root, '.git/config.lock')).length, 0);
});
