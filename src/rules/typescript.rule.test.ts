import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import type { PolicyConfig } from './policy.types.js';
import { checkTypeScriptRules } from './typescript.rule.js';

test('physical line limits handle empty, terminal newline, CRLF and default500', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-lines-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'thing.service.py');
  const config: PolicyConfig = { source: { roots: ['.'] }, rules: { 'file-length': true } };
  for (const text of [
    '',
    'x\n'.repeat(500),
    'x\r\n'.repeat(500),
    Array(500).fill('x').join('\n'),
  ]) {
    fs.writeFileSync(file, text);
    assert.equal(checkTypeScriptRules({ root, config }).length, 0);
  }
  fs.writeFileSync(file, 'x\n'.repeat(501));
  assert.equal(checkTypeScriptRules({ root, config })[0].metric, 501);
  config.source!.maxLines = 600;
  assert.equal(checkTypeScriptRules({ root, config }).length, 0);
});

test('ordered glob overrides, file exceptions, exclusions and negative disable are honored', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-overrides-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'legacy'));
  for (const name of ['large.service.ts', 'skip.service.ts', 'excluded.service.ts'])
    fs.writeFileSync(path.join(root, 'legacy', name), 'x\n'.repeat(6));
  const config: PolicyConfig = {
    source: { roots: ['.'] },
    rules: {
      'file-length': {
        maxLines: 3,
        exclude: ['**/excluded.*'],
        overrides: [
          { files: ['legacy/**'], maxLines: 4 },
          { files: ['legacy/large.service.ts'], maxLines: 6 },
          { files: ['**/skip.*'], maxLines: -1 },
        ],
      },
    },
  };
  assert.equal(checkTypeScriptRules({ root, config }).length, 0);
  (config.rules!['file-length'] as Record<string, unknown>).maxLines = -2;
  assert.match(checkTypeScriptRules({ root, config })[0].message, /positive integer/);
});

test('line width uses code points and tab stops with ordered exceptions and located numeric findings', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-width-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'legacy'));
  fs.writeFileSync(path.join(root, 'legacy/wide.service.py'), 'ok\n\t😀1234\n');
  fs.writeFileSync(path.join(root, 'legacy/skip.service.py'), 'x'.repeat(200));
  const config: PolicyConfig = {
    source: { roots: ['.'] },
    rules: {
      'line-width': {
        maxColumns: 4,
        tabWidth: 4,
        overrides: [
          { files: ['legacy/**'], maxColumns: 7 },
          { files: ['**/skip.*'], maxColumns: -1 },
        ],
      },
    },
  };
  const findings = checkTypeScriptRules({ root, config });
  assert.equal(findings.length, 1);
  assert.equal(findings[0].metric, 9);
  assert.equal(findings[0].line, 2);
  assert.equal(findings[0].path, 'legacy/wide.service.py');
  const rule = config.rules!['line-width'] as Record<string, unknown>;
  (rule.overrides as Array<Record<string, unknown>>).push({
    files: ['legacy/wide.service.py'],
    maxColumns: 9,
  });
  assert.equal(checkTypeScriptRules({ root, config }).length, 0);
  rule.tabWidth = 0;
  assert.match(checkTypeScriptRules({ root, config })[0].message, /tabWidth/);
});
