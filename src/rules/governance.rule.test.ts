import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { checkPolicy, listRules } from './registry.service.js';
import type { PolicyConfig } from './policy.types.js';

function fixture(t: { after(fn: () => void): void }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-governance-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (name: string, text: string) => {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), text);
  };
  return { root, write };
}

test('only explicitly selected rules execute and multilingual checks advertise their scope', async (t) => {
  const { root, write } = fixture(t);
  write('docs/invalid.md', '# No metadata');
  assert.deepEqual((await checkPolicy({ root })).diagnostics, []);
  assert.equal(listRules().length, 17);
  assert.match(listRules().find((rule) => rule.id === 'file-length')!.applicability, /languages/);
  assert.match(listRules().find((rule) => rule.id === 'frontend-i18n-copy')!.applicability, /JSX/);
});

test('document exclusions apply to metadata and lifecycle with plain filename semantics', async (t) => {
  const { root, write } = fixture(t);
  write('docs/third-party/notes.md', 'Unmanaged Markdown');
  write('docs/AGENTS.md', 'Local instructions');
  write('docs/skip.md', 'Excluded by rule');
  write('docs/review.md', '<!-- mdcomposer:meta\nkind: execution-plan\nstate: complete\n-->');
  write('docs/evidence.md', '<!-- mdcomposer:meta\nkind: verification\nstate: complete\n-->');
  const config: PolicyConfig = {
    documentation: { roots: ['docs'], exceptions: ['AGENTS.md', 'docs/third-party/**'] },
    rules: {
      'doc-metadata': { exclude: ['docs/skip.md', 'docs/review.md', 'docs/evidence.md'] },
      'doc-archive': true,
    },
  };
  const result = await checkPolicy({ root, config });
  assert.equal(result.diagnostics.length, 1);
  assert.equal(result.diagnostics[0].path, 'docs/review.md');
  assert.match(result.diagnostics[0].message, /Completed delivery artifacts/);
  config.rules!['doc-metadata'] = false;
  config.rules!['doc-archive'] = { executionKinds: ['verification'] };
  const selectedEvidence = await checkPolicy({ root, config });
  assert.equal(selectedEvidence.diagnostics.length, 1);
  assert.equal(selectedEvidence.diagnostics[0].path, 'docs/evidence.md');
  config.rules!['doc-archive'] = false;
  assert.equal((await checkPolicy({ root, config })).ok, true);
});

test('lifecycle advisory excludes ordinary Markdown even when all checkboxes are checked', async (t) => {
  const { root, write } = fixture(t);
  write('docs/guide.md', '<!-- mdcomposer:meta\nkind: guide\nstate: active\n-->\n- [x] Example\n');
  write(
    'docs/work.md',
    '<!-- mdcomposer:meta\nkind: execution-plan\nstate: active\n-->\n- [x] Done\n',
  );
  const result = await checkPolicy({
    root,
    config: {
      documentation: { roots: ['docs'] },
      rules: { 'lifecycle-consistency': true },
    },
  });
  assert.equal(result.diagnostics.length, 1);
  assert.equal(result.diagnostics[0].path, 'docs/work.md');
});

test('documentation-impact exposes missing mappings and accepts native review without Changesets', async (t) => {
  const { root, write } = fixture(t);
  const config: PolicyConfig = { rules: { 'docs-impact': true } };
  assert.match((await checkPolicy({ root, config })).diagnostics[0].message, /no mappings/);
  config.rules!['docs-impact'] = {
    mappings: [{ domain: 'library', source: ['lib/**'], docs: ['manual/**'] }],
    attestationSources: ['records/**'],
  };
  const changedFiles = ['lib/feature.rs', 'records/review.md'];
  write(
    'records/review.md',
    '<!-- mdcomposer:meta\nkind: verification\ndocsImpact:\n  domains: [library]\n' +
      '  needed: no\n  reason: Internal implementation only\n-->\n',
  );
  assert.deepEqual((await checkPolicy({ root, config, changedFiles })).diagnostics, []);
  write('records/review.md', 'Docs-reviewed: library\nDocs-needed: deferred\nReason: Follow-up\n');
  assert.match(
    (await checkPolicy({ root, config, changedFiles })).diagnostics[0].message,
    /Tracking/,
  );
  write(
    'records/review.md',
    'Docs-reviewed: library\nDocs-needed: deferred\nReason: Follow-up\nTracking: issue-42\n',
  );
  assert.deepEqual((await checkPolicy({ root, config, changedFiles })).diagnostics, []);
});

test('callback exceptions never authorize raw transports and transport exceptions are independent', async (t) => {
  const { root, write } = fixture(t);
  write('src/call.ts', "import { load } from '@example/api';\nload();\nfetch('/x');\n");
  const config: PolicyConfig = {
    rules: {
      'api-client-usage': {
        apiClientModule: '@example/api',
        requireQueryCallbacks: true,
        allowlist: ['src/call.ts'],
      },
    },
  };
  let result = await checkPolicy({ root, config });
  assert.equal(result.diagnostics.length, 1);
  assert.match(result.diagnostics[0].message, /direct fetch/);
  config.rules!['api-client-usage'] = {
    apiClientModule: '@example/api',
    requireQueryCallbacks: true,
    transportAllowlist: ['src/call.ts'],
  };
  result = await checkPolicy({ root, config });
  assert.equal(result.diagnostics.length, 1);
  assert.match(result.diagnostics[0].message, /queryFn/);
});

test('Unicode copy detection covers non-Latin scripts and ignores punctuation and expressions', async (t) => {
  const { root, write } = fixture(t);
  write(
    'src/view.tsx',
    'const view = <button title="保存" aria-label="مرحبا">Привет {translate("key")} … 123</button>;',
  );
  const result = await checkPolicy({ root, config: { rules: { 'frontend-i18n-copy': true } } });
  assert.equal(result.diagnostics.length, 3);
  write(
    'src/view.tsx',
    'const view = <button title="…">123 ! &amp; &hellip; &#x2026; {translate("key")}</button>;',
  );
  assert.deepEqual(
    (await checkPolicy({ root, config: { rules: { 'frontend-i18n-copy': true } } })).diagnostics,
    [],
  );
});

test('API code checks require explicit error contexts and support configured property names', async (t) => {
  const { root, write } = fixture(t);
  write('src/domain.ts', "const color = { code: 'blue' };\n");
  write('src/errors.ts', "const failure = { errorCode: 'FAILED' };\n");
  const config: PolicyConfig = { rules: { 'api-error-codes': true } };
  assert.match((await checkPolicy({ root, config })).diagnostics[0].message, /explicit roots/);
  config.rules!['api-error-codes'] = { include: ['src/errors.ts'], properties: ['errorCode'] };
  const result = await checkPolicy({ root, config });
  assert.equal(result.diagnostics.length, 1);
  assert.equal(result.diagnostics[0].path, 'src/errors.ts');
});

test('frontend error patterns use configured identifiers, properties and helpers', async (t) => {
  const { root, write } = fixture(t);
  write('src/ui.ts', 'failure.detail; presentError(failure); String(failure); error.message;');
  const result = await checkPolicy({
    root,
    config: {
      rules: {
        'frontend-error-surfaces': {
          errorIdentifiers: ['failure'],
          errorProperties: ['detail'],
          forbiddenHelpers: ['presentError'],
        },
      },
    },
  });
  assert.equal(result.diagnostics.length, 3);
});
