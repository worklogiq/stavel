import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import type { FrameworkConfig } from '../framework.types.js';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import { checkRepository } from '../checking/checking.service.js';
import { lintRepository } from '../lint/lint.service.js';
import { resolveRepositoryConfiguration } from './repository-configuration.service.js';

function fixture(t: { after(fn: () => void): void }, pinned?: FrameworkConfig) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-unified-review-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (name: string, value: unknown) => {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), typeof value === 'string' ? value : jsonText(value));
  };
  const snapshot = pinned ? jsonText(pinned) : undefined;
  if (snapshot) write('.stavel-config/pin.json', snapshot);
  write('.stavel-config/stavel.config.json', {
    schemaVersion: 1,
    ...(snapshot
      ? {
          baseline: {
            id: pinned!.id,
            version: pinned!.version,
            path: 'pin.json',
            sha256: digest(snapshot),
          },
        }
      : {}),
    topics: { tooling: 'selected/tools.json', workflow: 'selected/flow.json' },
  });
  write('.stavel-config/selected/tools.json', {
    schemaVersion: 1,
    source: { roots: ['src'] },
    rules: { 'file-length': { enabled: true, maxLines: 1, severity: 'error', exclude: [] } },
  });
  write('.stavel-config/selected/flow.json', { schemaVersion: 1 });
  const resolve = (extra: Record<string, unknown> = {}) =>
    resolveRepositoryConfiguration({
      root,
      packagedBaseline: { schemaVersion: 1, rules: { 'doc-metadata': true } },
      ...extra,
    });
  return { root, write, resolve };
}

test('config-only custom topic paths select exact tools without inheriting new baseline rules', async (t) => {
  const { root, write, resolve } = fixture(t);
  write('src/long.py', 'one\ntwo\n');
  const resolved = resolve();
  assert.equal(resolved.config.rules!['doc-metadata'], false);
  assert.equal(
    resolved.provenance['rules.file-length.enabled'].source,
    '.stavel-config/selected/tools.json',
  );
  const lint = await lintRepository({ root, sourceRoot: process.cwd() });
  assert.deepEqual(lint.enabledRules, ['file-length']);
  assert.equal(lint.diagnostics.length, 1);
  assert.equal(lint.diagnostics[0].metric, 2);
});

test('explicit disabling survives a definition but an explicit scoped selection enables the scoped rule', (t) => {
  const { write, resolve } = fixture(t);
  write('.stavel-config/selected/tools.json', {
    schemaVersion: 1,
    rules: { 'line-width': false, 'file-length': { enabled: false } },
  });
  write('.stavel-config/selected/flow.json', {
    schemaVersion: 1,
    workflow: {
      definitions: { checks: { 'line-width': { id: 'line-width', options: { enabled: true } } } },
      scopes: [
        {
          id: 'small',
          path: 'src',
          configuration: {
            schemaVersion: 1,
            rules: { 'file-length': { enabled: true, maxLines: 3 } },
          },
        },
      ],
    },
  });
  assert.equal(resolve().config.rules!['line-width'], false);
  assert.equal((resolve().config.rules!['file-length'] as { enabled: boolean }).enabled, false);
  assert.deepEqual(resolve({ scope: 'small' }).config.rules!['file-length'], {
    enabled: true,
    maxLines: 3,
  });
});

test('an explicit check amendment may use a stable identity separate from its registered rule ID', async (t) => {
  const { root, write } = fixture(t);
  write('src/long.py', 'wide\n');
  const result = await lintRepository({
    root,
    sourceRoot: process.cwd(),
    taskAmendments: [
      {
        id: 'select-width',
        collection: 'checks',
        target: 'check.selected-width',
        action: 'add',
        value: {
          id: 'check.selected-width',
          ruleId: 'line-width',
          options: { enabled: true, maxColumns: 2 },
        },
        reason: 'Review the selected mechanical width under its stable check identity.',
        source: 'user:fixture',
      },
    ],
  });
  assert.ok(result.diagnostics.some((item) => item.ruleId === 'line-width' && item.metric === 4));
});

test('option-only scopes and check amendments retain disabling until an explicit enable', (t) => {
  const { write, resolve } = fixture(t);
  write('.stavel-config/selected/tools.json', { schemaVersion: 1, rules: { 'line-width': false } });
  write('.stavel-config/selected/flow.json', {
    schemaVersion: 1,
    workflow: {
      scopes: [
        {
          id: 'options',
          configuration: { schemaVersion: 1, rules: { 'line-width': { maxColumns: 2 } } },
        },
        {
          id: 'enable',
          configuration: {
            schemaVersion: 1,
            rules: { 'line-width': { enabled: true, maxColumns: 2 } },
          },
        },
      ],
      definitions: { checks: { custom: { id: 'custom', ruleId: 'file-length', options: false } } },
    },
  });
  assert.equal(
    (resolve({ scope: 'options' }).config.rules!['line-width'] as { enabled: boolean }).enabled,
    false,
  );
  assert.equal(
    (resolve({ scope: 'enable' }).config.rules!['line-width'] as { enabled: boolean }).enabled,
    true,
  );
  const amendment = {
    id: 'change-options',
    collection: 'checks',
    target: 'custom',
    action: 'replace',
    value: { id: 'custom', ruleId: 'file-length', options: { maxLines: 3 } },
    reason: 'Change limit only',
    source: 'user:fixture',
  };
  assert.equal(
    (resolve({ taskAmendments: [amendment] }).config.rules!['file-length'] as { enabled: boolean })
      .enabled,
    false,
  );
});

test('new package check definitions do not silently enable a rule absent from an adopted pin', (t) => {
  const { resolve } = fixture(t, {
    schemaVersion: 1,
    id: 'adopted',
    version: 1,
    rules: { 'file-length': true },
  });
  const result = resolve({
    packagedDefinitions: {
      checks: {
        'line-width': {
          id: 'line-width',
          ruleId: 'line-width',
          options: { enabled: true, maxColumns: 1 },
        },
      },
    },
  });
  assert.equal(result.config.rules!['line-width'], false);
});

test('effective check provenance names the actual task amendment', (t) => {
  const { resolve } = fixture(t);
  const result = resolve({
    taskAmendments: [
      {
        id: 'task-width',
        collection: 'checks',
        target: 'task.width',
        action: 'add',
        value: {
          id: 'task.width',
          ruleId: 'line-width',
          options: { enabled: true, maxColumns: 7 },
        },
        source: 'user:task-width',
        reason: 'Select reviewed width for this task',
      },
    ],
  });
  assert.deepEqual(result.provenance['rules.line-width.maxColumns'], {
    source: 'user:task-width',
    layer: 'task',
  });
});

test('explicit check amendments enable in order while option-only task changes retain disabling', async (t) => {
  const { root, write, resolve } = fixture(t);
  write('.stavel-config/selected/tools.json', {
    schemaVersion: 1,
    source: { roots: ['src'], extensions: ['.py'] },
    rules: { 'line-width': false },
  });
  write('src/example.py', 'wide\n');
  const amendment = {
    id: 'enable-width',
    collection: 'checks',
    target: 'line-width',
    action: 'replace',
    value: {
      id: 'line-width',
      ruleId: 'line-width',
      options: { enabled: true, maxColumns: 2, severity: 'error' },
    },
    reason: 'Explicitly select the width rule',
    source: 'user:enable-width',
  };
  const taskAmendments = [amendment];
  const enabled = resolve({ taskAmendments });
  assert.deepEqual(enabled.config.rules!['line-width'], amendment.value.options);
  assert.deepEqual(enabled.provenance['rules.line-width.enabled'], {
    source: amendment.source,
    layer: 'task',
  });
  for (const result of [
    await lintRepository({ root, sourceRoot: process.cwd(), taskAmendments }),
    await checkRepository({ root, sourceRoot: process.cwd(), taskAmendments }),
  ])
    assert.ok(
      result.diagnostics.some((item) => item.ruleId === 'line-width' && item.severity === 'error'),
    );
  const severityOnly = {
    ...amendment,
    id: 'severity-only',
    value: { id: 'line-width', ruleId: 'line-width', options: { severity: 'warning' } },
    source: 'user:severity-only',
  };
  assert.equal(resolve({ taskAmendments: [severityOnly] }).config.rules!['line-width'], false);
  assert.deepEqual(resolve({ taskAmendments: [severityOnly] }).provenance['rules.line-width'], {
    source: '.stavel-config/selected/tools.json',
    layer: 'repository',
  });
  write('.stavel-config/selected/flow.json', {
    schemaVersion: 1,
    workflow: {
      amendments: [amendment],
      scopes: [
        { id: 'disabled', configuration: { schemaVersion: 1, rules: { 'line-width': false } } },
        {
          id: 'scope-enabled',
          configuration: { schemaVersion: 1, rules: { 'line-width': false } },
          amendments: [amendment],
        },
      ],
    },
  });
  assert.deepEqual(resolve().config.rules!['line-width'], amendment.value.options);
  assert.equal(resolve({ scope: 'disabled' }).config.rules!['line-width'], false);
  assert.deepEqual(
    resolve({ scope: 'disabled', taskAmendments }).config.rules!['line-width'],
    amendment.value.options,
  );
  assert.deepEqual(
    resolve({ scope: 'scope-enabled' }).config.rules!['line-width'],
    amendment.value.options,
  );
});

test('contradictory check aliases refuse instead of selecting options by map insertion order', (t) => {
  const { write, resolve } = fixture(t);
  for (const [narrow, wide] of [
    [{ maxColumns: 2 }, { maxColumns: 20 }],
    [false, true],
    [true, false],
  ]) {
    write('.stavel-config/selected/flow.json', {
      schemaVersion: 1,
      workflow: {
        definitions: {
          checks: {
            'check.narrow': { id: 'check.narrow', ruleId: 'line-width', options: narrow },
            'check.wide': { id: 'check.wide', ruleId: 'line-width', options: wide },
          },
        },
      },
    });
    assert.throws(() => resolve(), /conflicting.*check|check.*conflict/i);
  }
});

test('source-only configuration check imposes no framework document duties on ungoverned Markdown', async (t) => {
  const { root, write } = fixture(t);
  write('README.md', '# Library\n\nTemplate example: {{TITLE}} [future](not-created.md)\n');
  write('src/small.py', 'one\n');
  const result = await checkRepository({ root, sourceRoot: process.cwd() });
  assert.equal(result.ok, true, JSON.stringify(result.diagnostics));
});

test('configuration-only typed documentation does not resolve unsupported framework-only kinds', async (t) => {
  const { root, write } = fixture(t);
  write('.stavel-config/stavel.config.json', {
    schemaVersion: 1,
    topics: {
      taxonomy: 'selected/taxonomy.json',
      tooling: 'selected/tools.json',
    },
  });
  write('.stavel-config/selected/taxonomy.json', {
    schemaVersion: 1,
    documentation: {
      roots: ['notes'],
      naming: { shape: 'typed', identifierCase: 'kebab' },
      kinds: ['guide'],
    },
  });
  write('.stavel-config/selected/tools.json', { schemaVersion: 1, rules: { 'doc-naming': true } });
  write('notes/usage.guide.md', '# Usage\n');
  const checked = await checkRepository({ root, sourceRoot: process.cwd() });
  assert.deepEqual(checked.diagnostics, []);
  assert.equal(checked.ok, true);
});
