import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import type { FrameworkConfig } from '../framework.types.js';
import { applyPlan } from '../migration/migration.service.js';
import { lintRepository, planLintBaseline } from './lint.service.js';

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-lint-'));
  fs.mkdirSync(path.join(root, 'src'));
  const config: FrameworkConfig = {
    schemaVersion: 1,
    documentation: { roots: ['docs'] },
    source: { roots: ['src'] },
    rules: { 'file-length': { enabled: true, maxLines: 3, severity: 'error' } },
    tooling: {
      lint: { baseline: '.stavel-config/lint-baseline.json', ratchet: 'no-new-or-worse' },
    },
  };
  return { root, config };
}
const alignment = { confirmed: true, instruction: 'user:test:reviewed-lint-debt' };

test('explicit debt plans preserve read-only lint and block new or growing files', async (t) => {
  const { root, config } = fixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'src/old.service.ts');
  fs.writeFileSync(file, 'one\ntwo\nthree\nfour\n');
  await assert.rejects(lintRepository({ root, config }), /baseline missing/);
  const plan = await planLintBaseline({ root, config, alignment });
  assert.equal(fs.existsSync(path.join(root, '.stavel-config/lint-baseline.json')), false);
  fs.writeFileSync(file, 'changed after preview\n');
  assert.throws(() => applyPlan(plan), /changed|stale|hash/);
  fs.writeFileSync(file, 'one\ntwo\nthree\nfour\n');
  applyPlan(plan);
  const accepted = await lintRepository({ root, config });
  assert.equal(accepted.ok, true);
  assert.equal(accepted.accepted.length, 1);
  assert.equal(accepted.accepted[0].metric, 4);
  fs.writeFileSync(file, 'one\ntwo\nthree\nfour\nfive\n');
  const worsened = await lintRepository({ root, config });
  assert.equal(worsened.ok, false);
  assert.match(worsened.diagnostics[0].message, /worsened/);
  await assert.rejects(
    planLintBaseline({ root, config, alignment, tighten: true }),
    /tighten refuses/,
  );
  fs.writeFileSync(file, 'one\ntwo\nthree\n');
  fs.writeFileSync(path.join(root, 'src/new.service.ts'), 'one\ntwo\nthree\nfour\n');
  const replacement = await lintRepository({ root, config });
  assert.equal(replacement.ok, false);
  assert.equal(replacement.resolved.length, 1);
  assert.match(replacement.diagnostics[0].message, /new violation/);
});

test('tighten removes resolved debt, binds policy, and never writes before apply', async (t) => {
  const { root, config } = fixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'src/old.service.ts');
  fs.writeFileSync(file, '1\n2\n3\n4\n');
  applyPlan(await planLintBaseline({ root, config, alignment }));
  fs.writeFileSync(file, '1\n2\n');
  const before = fs.readFileSync(path.join(root, '.stavel-config/lint-baseline.json'), 'utf8');
  const plan = await planLintBaseline({ root, config, alignment, tighten: true });
  assert.equal(
    fs.readFileSync(path.join(root, '.stavel-config/lint-baseline.json'), 'utf8'),
    before,
  );
  applyPlan(plan);
  assert.equal((await lintRepository({ root, config })).resolved.length, 0);
  (config.rules!['file-length'] as Record<string, unknown>).maxLines = 4;
  assert.equal(
    (await lintRepository({ root, config })).ok,
    true,
    'reviewed rule-version debt survives setting edits',
  );
});

test('unconfigured lint remains read-only and respects selected tool removal', async (t) => {
  const { root, config } = fixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  delete config.tooling;
  config.rules = { 'file-length': false, 'source-naming': false };
  const result = await lintRepository({ root, config });
  assert.equal(result.ok, true);
  assert.deepEqual(result.enabledRules, []);
  assert.equal(fs.existsSync(path.join(root, '.stavel-config')), false);
});

test('changed-file lint scopes findings and never resolves debt outside the selected files', async (t) => {
  const { root, config } = fixture();
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'src/old.service.ts'), '1\n2\n3\n4\n');
  applyPlan(await planLintBaseline({ root, config, alignment }));
  fs.writeFileSync(path.join(root, 'src/new.service.ts'), '1\n2\n3\n4\n');
  const empty = await lintRepository({ root, config, changedFiles: [] });
  assert.equal(empty.ok, true);
  assert.deepEqual(empty.diagnostics, []);
  assert.deepEqual(empty.resolved, []);
  const selected = await lintRepository({ root, config, changedFiles: ['src/new.service.ts'] });
  assert.equal(selected.ok, false);
  assert.equal(selected.diagnostics.length, 1);
  assert.deepEqual(selected.resolved, []);
  await assert.rejects(
    planLintBaseline({ root, config, alignment, changedFiles: ['src/old.service.ts'] }),
    /full repository/,
  );
});
