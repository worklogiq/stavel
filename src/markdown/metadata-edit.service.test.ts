import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { planExternalReferences } from '../issue-tracking/issue-tracking.service.js';
import { planMigratedReferences } from '../planning/migrated-references.service.js';
import {
  archiveReferenceChanges,
  archivedMetadata,
} from '../lifecycle/archive-documents.service.js';
import { applyPlan, rollbackMigration } from '../migration/migration.service.js';
import { generateMetadata } from '../planning/documents.service.js';
import { editDocumentMetadata } from './metadata-edit.service.js';
import { resolveDocumentMetadata } from './document-metadata.service.js';

const custom = "custom:\n  label: 'literal # value'\r\n  nested: [1, 2]\n";
const body = '\n# Manual\r\n\nstate: draft\n\n<!-- custom -->\r\nNo final newline';
const source =
  '\uFEFF<!-- mdcomposer:meta\r\n# reviewed\nstate: "active"  # retain me\r\n' +
  custom +
  '-->\r\n' +
  body;
const answers = {
  answers: {},
  alignment: { confirmed: true, instruction: 'user:fixture:conversion' },
};

test('archive and conversion preserve comments, manual regions, BOM, unknowns and original endings', () => {
  const after = archivedMetadata(source, 'deprecated');
  assert.equal(after, source.replace('"active"', '"deprecated"'));
  assert.equal(archivedMetadata(after), after);
  const status = '\nStatus: active. Owner: Team.\n';
  assert.equal(
    archivedMetadata(source + status),
    after + '\nOriginal Status: active. Owner: Team.\n',
  );
  assert.throws(() => archivedMetadata(source + '\nStatus: accepted.\n'), /Conflicting/);
  const front = source.replace('<!-- mdcomposer:meta', '---').replace('-->', '---');
  const before = front.replace('"active"', '"superseded"');
  const converted = generateMetadata(before, 'docs/design.design.md', answers);
  assert.equal(converted, front.replace('"active"', '"deprecated"'));
  assert.equal(generateMetadata(converted, 'docs/design.design.md', answers), converted);
  assert.deepEqual(resolveDocumentMetadata(converted, '').data.custom, {
    label: 'literal # value',
    nested: [1, 2],
  });
  assert.throws(() => editDocumentMetadata(front, { state: 'accepted' }), /acceptance record/);
  assert.throws(() => editDocumentMetadata(front, { title: 'Bad --> end' }), /Unsafe/);
});

test('tracking preserves byte ranges, is idempotent and restores the original through checked rollback', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-metadata-write-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'sample.design.md');
  fs.writeFileSync(file, source);
  const options = {
    root,
    path: 'sample.design.md',
    source: 'user:fixture:attach',
    references: [{ provider: 'fixture', id: '42', url: 'https://example.com/42' }],
  };
  const plan = planExternalReferences(options);
  assert.equal(fs.readFileSync(file, 'utf8'), source);
  const result = applyPlan(plan);
  const inserted = 'externalIssues: ' + JSON.stringify(options.references) + '\r\n';
  assert.equal(fs.readFileSync(file, 'utf8'), source.replace('-->', inserted + '-->'));
  const again = planExternalReferences(options);
  assert.equal(again.operations.length, 0);
  rollbackMigration({ root, journal: result.journal! });
  assert.deepEqual(fs.readFileSync(file), Buffer.from(source));
  for (const invalid of [
    source.replace('"active"', '"accepted"'),
    source.replace('state: "active"', 'state: active\nstate: draft'),
    source + '\nStatus: accepted\n',
    source.replace(custom, 'externalIssues: |\n  old text\n'),
    source.replace(custom, 'externalIssues:\n  - id: old  # do not remove\n'),
    '~~~\n' + source.slice(1) + '\n~~~\n',
  ]) {
    fs.writeFileSync(file, invalid);
    assert.throws(
      () => planExternalReferences(options),
      /acceptance|duplicate|Conflicting|Unsupported|exactly one/,
    );
    assert.deepEqual(fs.readFileSync(file), Buffer.from(invalid));
  }
});

test('archive preserves history position, unowned whitespace, mixed endings and final newline choice', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-history-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = path.join(root, 'owner.md');
  const mapping = { 'old.md': 'archive/old.md' };
  const plan = () =>
    archiveReferenceChanges(root, 'delivery', 'archive', mapping, { schemaVersion: 1 }, {});
  const prefix = '\uFEFF# Owner\r\n\r\n[old](old.md)   \r\n\r\n';
  const history = '## Historical context (archived)\r\n\nExisting   \r\n';
  const tail = '## Manual\n\nKeep my spaces   ';
  for (const ending of ['', '\r\n']) {
    fs.writeFileSync(file, prefix + history + tail + ending);
    const changed = plan()[0].content;
    assert.ok(
      changed.startsWith(
        prefix.replace('[old](old.md)', 'old (archived; see historical context)') + history,
      ),
    );
    assert.ok(changed.includes('[old](archive/old.md)'));
    assert.ok(changed.endsWith(tail + ending));
    fs.writeFileSync(file, changed);
    assert.deepEqual(plan(), []);
  }
  const bad = Buffer.concat([Buffer.from(prefix), Buffer.from([255])]);
  fs.writeFileSync(file, bad);
  assert.throws(plan, /UTF-8/);
  const desired = new Map();
  assert.throws(
    () =>
      planMigratedReferences({
        mode: 'migrate',
        root,
        mapping,
        inspection: { files: [{ path: 'owner.md' }] },
        desired,
        reasons: new Map(),
      } as Parameters<typeof planMigratedReferences>[0]),
    /UTF-8/,
  );
  assert.equal(desired.size, 0);
  assert.deepEqual(fs.readFileSync(file), bad);
});
