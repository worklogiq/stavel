import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { applyPlan } from '../migration/migration.service.js';
import { LINT_CONFIGURATION_FILE, resolveLintConfiguration } from './lint-configuration.service.js';
import type { LintSettings } from './lint-settings.types.js';
import { lintRepository, planLintBaseline } from './lint.service.js';

function fixture(t: { after(fn: () => void): void }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-lint-settings-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'src'));
  const write = (name: string, text: string) => {
    const target = path.join(root, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
  };
  const settings = (value: LintSettings) =>
    write(LINT_CONFIGURATION_FILE, JSON.stringify(value, null, 2));
  return { root, write, settings };
}
const alignment = { confirmed: true, instruction: 'user:test:reviewed-single-file-debt' };

test('one-file defaults use the exact MenuLogiq terminals and selected strict combo-kebab style', async (t) => {
  const { root, write, settings } = fixture(t);
  settings({ schemaVersion: 1, rules: { 'source-naming': true } });
  write('src/order.client-adapter.ts', 'export {};\n');
  write('src/index.ts', 'export {};\n');
  write('src/order.query-keys.ts', 'export {};\n');
  let resolved = resolveLintConfiguration({ root });
  assert.equal(resolved.config.source?.roles?.length, 88);
  assert(resolved.config.source?.roles?.includes('window-popouts'));
  assert(!resolved.config.source?.roles?.includes('cli'));
  assert.equal((await lintRepository({ root })).ok, true);
  write('src/Order.service.ts', 'export {};\n');
  write('src/order.Upper.service.ts', 'export {};\n');
  const bad = await lintRepository({ root });
  assert.equal(bad.diagnostics.length, 2);
  assert(bad.diagnostics.some((item) => item.message.includes('identifier')));
  assert(bad.diagnostics.some((item) => item.message.includes('suffix segments')));
  settings({
    schemaVersion: 1,
    naming: { style: 'typed', identifierCase: 'pascal', suffixes: ['service', 'cli'] },
    rules: { 'source-naming': { roots: ['src/Order.service.ts'] } },
  });
  assert.equal((await lintRepository({ root })).ok, true);
  resolved = resolveLintConfiguration({ root });
  assert.deepEqual(resolved.config.source?.roles, ['service', 'cli']);
  assert.equal(resolved.configurationPath, LINT_CONFIGURATION_FILE);
  assert(resolved.configInputs[LINT_CONFIGURATION_FILE]);
});

test('root settings select tools authoritatively and reject invalid, unavailable or conflicting settings', async (t) => {
  const { root, write, settings } = fixture(t);
  write('src/bad_name.ts', 'x'.repeat(200));
  settings({
    schemaVersion: 1,
    rules: { 'source-naming': false, 'line-width': { enabled: false } },
  });
  assert.equal((await lintRepository({ root })).ok, true);
  assert.deepEqual((await lintRepository({ root })).enabledRules, []);
  settings({
    schemaVersion: 1,
    naming: { style: 'combo-kebab', identifierCase: 'pascal' },
    rules: {},
  });
  await assert.rejects(lintRepository({ root }), /combo-kebab requires kebab/);
  write(LINT_CONFIGURATION_FILE, '{"schemaVersion":1,"rachet":{}}');
  await assert.rejects(lintRepository({ root }), /unsupported lint settings fields/);
  settings({ schemaVersion: 1, rules: { 'unknown-tool': true } });
  await assert.rejects(lintRepository({ root }), /unavailable/);
  settings({ schemaVersion: 1, rules: { 'line-width': { maxColumns: 0 } } });
  assert.equal((await lintRepository({ root })).ok, false);
});

test('same-file ratchets capture both numeric metrics explicitly, refuse growth, and tighten without accepting replacements', async (t) => {
  const { root, write, settings } = fixture(t);
  const selected: LintSettings = {
    schemaVersion: 1,
    rules: { 'file-length': { maxLines: 3 }, 'line-width': { maxColumns: 5 } },
    ratchet: { enabled: true },
  };
  settings(selected);
  write('src/debt.service.ts', 'abcdef\none\ntwo\nthree\n');
  await assert.rejects(lintRepository({ root }), /baseline missing/);
  const before = fs.readFileSync(path.join(root, LINT_CONFIGURATION_FILE), 'utf8');
  const preview = await planLintBaseline({ root, alignment });
  assert.equal(preview.operations.length, 1);
  assert.equal(preview.operations[0].path, LINT_CONFIGURATION_FILE);
  assert.equal(fs.readFileSync(path.join(root, LINT_CONFIGURATION_FILE), 'utf8'), before);
  applyPlan(preview);
  const captured = JSON.parse(fs.readFileSync(path.join(root, LINT_CONFIGURATION_FILE), 'utf8'));
  assert.equal(captured.ratchet.baseline.entries.length, 2);
  assert.equal(fs.existsSync(path.join(root, '.stavel-config/lint-baseline.json')), false);
  assert.equal((await lintRepository({ root })).accepted.length, 2);
  write('src/debt.service.ts', 'abcdefg\none\ntwo\nthree\n');
  assert.equal((await lintRepository({ root })).ok, false);
  await assert.rejects(planLintBaseline({ root, alignment, tighten: true }), /tighten refuses/);
  write('src/debt.service.ts', 'abc\n');
  applyPlan(await planLintBaseline({ root, alignment, tighten: true }));
  assert.equal((await lintRepository({ root })).accepted.length, 0);
  write('src/new.service.ts', '123456\n');
  assert.equal((await lintRepository({ root })).ok, false);
});

test('settings edits, policy changes and malformed debt refuse without replacing reviewed inputs', async (t) => {
  const { root, write, settings } = fixture(t);
  settings({
    schemaVersion: 1,
    rules: { 'line-width': { maxColumns: 5 } },
    ratchet: { enabled: true },
  });
  write('src/debt.service.ts', 'abcdef\n');
  const preview = await planLintBaseline({ root, alignment });
  fs.appendFileSync(path.join(root, LINT_CONFIGURATION_FILE), ' ');
  assert.throws(() => applyPlan(preview), /changed|stale/);
  applyPlan(await planLintBaseline({ root, alignment }));
  const captured = JSON.parse(fs.readFileSync(path.join(root, LINT_CONFIGURATION_FILE), 'utf8'));
  captured.rules['line-width'].maxColumns = 7;
  settings(captured);
  assert.equal((await lintRepository({ root })).ok, true);
  captured.ratchet.baseline.ruleVersions['line-width'] = 999;
  settings(captured);
  await assert.rejects(lintRepository({ root }), /rule version mismatch/);
  delete captured.ratchet.baseline.ruleVersions['line-width'];
  captured.rules['line-width'].maxColumns = 5;
  settings(captured);
  await assert.rejects(lintRepository({ root }), /missing lint baseline rule version/);
  captured.ratchet.baseline.ruleVersions['line-width'] = 1;
  captured.rules['line-width'].maxColumns = 5;
  captured.ratchet.baseline.entries.push(captured.ratchet.baseline.entries[0]);
  settings(captured);
  await assert.rejects(lintRepository({ root }), /duplicate lint baseline/);
});

test('embedded debt survives rule toggles and suffix edits without rewriting or losing growth gates', async (t) => {
  const { root, write, settings } = fixture(t);
  settings({
    schemaVersion: 1,
    rules: { 'source-naming': true, 'line-width': { maxColumns: 5 } },
    ratchet: { enabled: true },
  });
  write('src/order.new-role.ts', 'abcdef\n');
  applyPlan(await planLintBaseline({ root, alignment }));
  const captured = JSON.parse(fs.readFileSync(path.join(root, LINT_CONFIGURATION_FILE), 'utf8'));
  const baselineBefore = JSON.stringify(captured.ratchet.baseline);
  captured.rules['line-width'] = false;
  captured.rules['source-naming'] = false;
  settings(captured);
  let result = await lintRepository({ root });
  assert.equal(result.ok, true);
  assert.equal(result.resolved.length, 0);
  assert.equal(result.accepted.length, 0);
  assert.equal(
    JSON.stringify(
      JSON.parse(fs.readFileSync(path.join(root, LINT_CONFIGURATION_FILE), 'utf8')).ratchet
        .baseline,
    ),
    baselineBefore,
  );
  applyPlan(await planLintBaseline({ root, alignment, tighten: true }));
  const disabled = JSON.parse(fs.readFileSync(path.join(root, LINT_CONFIGURATION_FILE), 'utf8'));
  assert.equal(disabled.ratchet.baseline.entries.length, 2);
  disabled.rules['line-width'] = { maxColumns: 5 };
  disabled.rules['source-naming'] = true;
  disabled.naming = { suffixes: ['service', 'new-role'] };
  settings(disabled);
  result = await lintRepository({ root });
  assert.equal(result.ok, true);
  assert.equal(result.accepted.length, 1);
  write('src/order.new-role.ts', 'abcdefg\n');
  result = await lintRepository({ root });
  assert.equal(result.ok, false);
  assert.match(result.diagnostics[0].message, /worsened/);
  await assert.rejects(planLintBaseline({ root, alignment, tighten: true }), /tighten refuses/);
});
