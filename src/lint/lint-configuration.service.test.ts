import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import type { FrameworkConfig } from '../framework.types.js';
import { applyPlan } from '../migration/migration.service.js';
import { resolveLintConfiguration } from './lint-configuration.service.js';
import { lintRepository, planLintBaseline } from './lint.service.js';

const alignment = { confirmed: true, instruction: 'user:test:reviewed-canonical-debt' };
function fixture(t: { after(fn: () => void): void }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-canonical-lint-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (name: string, contents: string) => {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, contents);
  };
  write(
    '.stavel-config/stavel.config.json',
    JSON.stringify({ schemaVersion: 1, topics: { tooling: 'custom/tools.json' } }),
  );
  const configure = (value: Partial<FrameworkConfig>) =>
    write('.stavel-config/custom/tools.json', JSON.stringify({ schemaVersion: 1, ...value }));
  const debt = () =>
    JSON.parse(fs.readFileSync(path.join(root, '.stavel-config/debt.json'), 'utf8'));
  return { root, write, configure, debt };
}
const ratchet = { lint: { baseline: '.stavel-config/debt.json', ratchet: 'no-new-or-worse' } };

test('configuration-only lint follows configurable topic paths with no implicit rules or target generation', async (t) => {
  const f = fixture(t);
  f.configure({
    source: {
      roots: ['src'],
      roles: ['service'],
      naming: { shape: 'typed', identifierCase: 'kebab' },
    },
    rules: { 'source-naming': { enabled: true, allowedNames: ['index'] } },
  });
  f.write('src/order.service.ts', 'export {};\n');
  f.write('src/index.ts', 'export {};\n');
  f.write('README.md', '# Ungoverned existing readme\n');
  const selected = resolveLintConfiguration({ root: f.root });
  assert.equal(selected.resolved.baseline.id, 'neutral');
  assert.deepEqual(selected.enabledRules, ['source-naming']);
  assert.equal(
    selected.resolved.provenance['source.roles'].source,
    '.stavel-config/custom/tools.json',
  );
  assert.equal((await lintRepository({ root: f.root })).ok, true);
  f.write('src/BadCase.service.ts', 'export {};\n');
  assert.equal((await lintRepository({ root: f.root })).ok, false);
  assert.equal(fs.existsSync(path.join(f.root, 'AGENTS.md')), false);
  assert.equal(fs.existsSync(path.join(f.root, 'docs')), false);
});

test('retired independent lint authority refuses across canonical configuration instead of shadowing it', async (t) => {
  const f = fixture(t);
  f.configure({ rules: { 'line-width': false } });
  f.write('stavel.lint.json', '{"schemaVersion":1,"rules":{"line-width":true}}');
  await assert.rejects(lintRepository({ root: f.root }), /stavel.lint.json is retired/);
});

test('invalid topic selections and unavailable rules refuse actionably', async (t) => {
  const f = fixture(t);
  f.configure({ rules: { 'line-width': { enabled: 'yes' } } });
  await assert.rejects(lintRepository({ root: f.root }), /enabled must be boolean/);
  f.configure({ rules: { 'unknown-tool': true } });
  await assert.rejects(lintRepository({ root: f.root }), /unavailable/);
  f.configure({ rules: { 'line-width': { maxColumns: 0 } } });
  assert.equal((await lintRepository({ root: f.root })).ok, false);
  f.configure({ tooling: { lint: { ratchet: 'no-new-or-worse' } } });
  await assert.rejects(lintRepository({ root: f.root }), /requires an explicit baseline/);
});

test('separate operational debt captures numeric metrics, preserves previews and refuses stale inputs/growth', async (t) => {
  const f = fixture(t);
  f.configure({
    source: { roots: ['src'] },
    rules: { 'file-length': { maxLines: 3 }, 'line-width': { maxColumns: 5 } },
    tooling: ratchet,
  });
  f.write('src/debt.service.ts', 'abcdef\none\ntwo\nthree\n');
  await assert.rejects(lintRepository({ root: f.root }), /baseline missing/);
  const plan = await planLintBaseline({ root: f.root, alignment });
  assert.equal(plan.operations[0].path, '.stavel-config/debt.json');
  assert.equal(fs.existsSync(path.join(f.root, '.stavel-config/debt.json')), false);
  f.write(
    '.stavel-config/custom/tools.json',
    fs.readFileSync(path.join(f.root, '.stavel-config/custom/tools.json'), 'utf8') + ' ',
  );
  assert.throws(() => applyPlan(plan), /changed|stale/);
  applyPlan(await planLintBaseline({ root: f.root, alignment }));
  assert.equal(f.debt().entries.length, 2);
  assert.equal((await lintRepository({ root: f.root })).accepted.length, 2);
  f.write('src/debt.service.ts', 'abcdefg\none\ntwo\nthree\n');
  assert.equal((await lintRepository({ root: f.root })).ok, false);
  await assert.rejects(
    planLintBaseline({ root: f.root, alignment, tighten: true }),
    /tighten refuses/,
  );
});

test('disabled-rule debt survives tightening and restores the previous gate when reenabled', async (t) => {
  const f = fixture(t);
  const config = {
    source: { roots: ['src'] },
    rules: { 'line-width': { maxColumns: 5 } } as Record<string, unknown>,
    tooling: ratchet,
  };
  f.configure(config);
  f.write('src/debt.ts', 'abcdef\n');
  applyPlan(await planLintBaseline({ root: f.root, alignment }));
  config.rules['line-width'] = false;
  f.configure(config);
  let result = await lintRepository({ root: f.root });
  assert.equal(result.accepted.length, 0);
  assert.equal(result.resolved.length, 0);
  applyPlan(await planLintBaseline({ root: f.root, alignment, tighten: true }));
  assert.equal(f.debt().entries.length, 1);
  config.rules['line-width'] = { maxColumns: 5 };
  f.configure(config);
  assert.equal((await lintRepository({ root: f.root })).accepted.length, 1);
  f.write('src/debt.ts', 'abcdefg\n');
  assert.equal((await lintRepository({ root: f.root })).ok, false);
});

test('rule-version mismatches and duplicate debt refuse without accepting replacements', async (t) => {
  const f = fixture(t);
  f.configure({
    source: { roots: ['src'] },
    rules: { 'line-width': { maxColumns: 5 } },
    tooling: ratchet,
  });
  f.write('src/debt.ts', 'abcdef\n');
  applyPlan(await planLintBaseline({ root: f.root, alignment }));
  const captured = f.debt();
  captured.ruleVersions['line-width'] = 999;
  f.write('.stavel-config/debt.json', JSON.stringify(captured));
  await assert.rejects(lintRepository({ root: f.root }), /rule version mismatch/);
  captured.ruleVersions['line-width'] = 1;
  captured.entries.push(captured.entries[0]);
  f.write('.stavel-config/debt.json', JSON.stringify(captured));
  await assert.rejects(lintRepository({ root: f.root }), /duplicate lint baseline/);
});
