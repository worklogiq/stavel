import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { applyPlan, resumeMigration, rollbackMigration } from '../migration/migration.service.js';
import { mutationPlan } from './effects.service.js';
import { sourceInventory } from './source-inventory.service.js';

function fixture(t: test.TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-source-inventory-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (name: string, text: string) => {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), text);
  };
  write('docs/intake.recon.md', '# Original request\n');
  write('docs-elsewhere/unrelated.md', '# Outside selected roots\n');
  const preview = () =>
    mutationPlan({
      root,
      alignment: { confirmed: true, instruction: 'Capture selected native work.' },
      sourceInventories: [{ roots: ['docs'], files: sourceInventory(root, ['docs']) }],
      changes: [
        { path: 'docs/new.recon.md', content: '# New capture\n', reason: 'Capture' },
        { path: 'docs/result.recon.md', content: '# Result\n', reason: 'Result' },
      ],
    });
  return { root, write, preview };
}

test('new Markdown after preview refuses before any capture effects', (t) => {
  const { root, write, preview } = fixture(t);
  const plan = preview();
  assert.equal(plan.schemaVersion, 3, 'old runtimes must refuse an unsupported precondition');
  write('docs/new-identity.MD', '# An intervening work identity\n');
  assert.throws(() => applyPlan(plan, { dryRun: true }), /stale source inventory/);
  assert.throws(() => applyPlan(plan), /stale source inventory/);
  assert.equal(fs.existsSync(path.join(root, 'docs/new.recon.md')), false);
  assert.equal(fs.existsSync(path.join(root, '.stavel')), false);
});

test('repository-root inventory includes root references and refuses new Markdown anywhere visible', (t) => {
  const { root, write } = fixture(t);
  write('README.md', '# Root reference\n');
  assert(sourceInventory(root, ['.']).includes('README.md'));
  const plan = mutationPlan({
    root,
    alignment: { confirmed: true, instruction: 'user:root-inventory' },
    sourceInventories: [{ roots: ['.'], files: sourceInventory(root, ['.']) }],
    changes: [{ path: 'docs/new.recon.md', content: '# Planned\n', reason: 'Capture' }],
  });
  write('outside/new.md', '# Added reference\n');
  assert.throws(() => applyPlan(plan), /stale source inventory/);
  assert.equal(fs.existsSync(path.join(root, '.stavel')), false);
});

test('outside-root changes do not stale selected discovery and own recovery effects are allowed', (t) => {
  const { root, write, preview } = fixture(t);
  const plan = preview();
  write('docs-elsewhere/new.md', '# Outside scope\n');
  assert.throws(() => applyPlan(plan, { failAfterOperations: 1 }), /injected filesystem failure/);
  const journal = `.stavel/journals/${plan.id}.json`;
  assert.equal(fs.readFileSync(path.join(root, 'docs/new.recon.md'), 'utf8'), '# New capture\n');
  assert.equal(resumeMigration({ root, journal }).ok, true);
  assert.equal(rollbackMigration({ root, journal }).ok, true);
  assert.equal(fs.existsSync(path.join(root, 'docs/new.recon.md')), false);
  assert.equal(fs.existsSync(path.join(root, 'docs/result.recon.md')), false);
  assert.equal(
    fs.readFileSync(path.join(root, 'docs-elsewhere/new.md'), 'utf8'),
    '# Outside scope\n',
  );
});

test('recovery refuses an intervening discovered identity without deleting it', (t) => {
  const { root, write, preview } = fixture(t);
  const plan = preview();
  assert.throws(() => applyPlan(plan, { failAfterOperations: 1 }), /injected filesystem failure/);
  const journal = `.stavel/journals/${plan.id}.json`;
  write('docs/intervening.recon.md', '# Concurrent user work\n');
  assert.throws(() => resumeMigration({ root, journal }), /stale source inventory/);
  assert.throws(() => rollbackMigration({ root, journal }), /stale source inventory/);
  assert.equal(
    fs.readFileSync(path.join(root, 'docs/intervening.recon.md'), 'utf8'),
    '# Concurrent user work\n',
  );
});
