import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveDocumentMetadata } from './document-metadata.service.js';
import { digest } from '../filesystem/filesystem.service.js';
import { generateMetadata } from '../planning/documents.service.js';
import { archivedMetadata } from '../lifecycle/archive-documents.service.js';
import { checkPolicy } from '../rules/registry.service.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const name = 'manual/checkout.req.md';
const docs = {
  roots: ['private', 'manual'],
  kinds: ['requirements'],
  metadata: {
    requiredFields: ['title', 'state', 'owner', 'audience', 'kind'],
    kindAliases: { req: 'requirements' },
    statusMappings: {
      version: 1,
      fields: { State: 'state', Revision: 'updated' },
      states: { Approved: 'accepted' },
    },
  },
};
const answers = {
  answers: {},
  alignment: { confirmed: true, instruction: 'user:fixture:map' },
  configuration: { schemaVersion: 1, documentation: docs },
};
const comment = (body: string) => '<!-- mdcomposer:meta\n' + body + '\n-->\n';

test('metadata compares declared local and exchange facts separately from audience suggestions', () => {
  const source = comment(
    'title: Checkout\nkind: req\nowner: Team\naudience: public\nstate: active',
  );
  const result = resolveDocumentMetadata(source, name, docs);
  assert.deepEqual(result.localMissing, []);
  assert.deepEqual(result.exchangeMissing, ['updated']);
  assert.equal(result.raw.kind, 'req');
  assert.equal(result.data.kind, 'requirements');
  assert.equal(result.provenance.kind, 'comment via req');
  assert.equal(result.acceptanceRequired, false);
  assert.equal(generateMetadata(source, name, answers), source);
  const absent = resolveDocumentMetadata('# Empty\n', 'manual/page.md', docs);
  assert.equal(absent.format, 'absent');
  assert.equal(absent.suggestedAudience, 'public');
  assert.equal(absent.data.audience, undefined);
  assert.equal(absent.exchangeMissing.length, 6);
  const generated = generateMetadata('# Checkout\n\nStatus: active.\n', name, answers);
  assert.match(generated, /kind: requirements\nstate: active\naudience: public/);
  assert.equal(generateMetadata(generated, name, answers), generated);
  assert.throws(
    () => generateMetadata(source.replace('public', 'internal'), name, answers),
    /audience/,
  );
  const strict = { ...docs, metadata: { ...docs.metadata, activeRequires: 'reviewedBy' } };
  assert.throws(
    () => generateMetadata(source, name, answers, undefined, undefined, strict),
    /actual acceptance/,
  );
});

test('legacy mapping retains status and source date, detects conflict, ignores fenced controls', () => {
  const text = '# Decision\n\n## Status\n- State: Approved\n- Revision: 2001-02-03\n';
  const result = resolveDocumentMetadata(text, name, docs);
  assert.equal(result.format, 'legacy');
  assert.equal(result.legacy.state, 'accepted');
  const progress = resolveDocumentMetadata(
    comment('state: draft') + '\n## Work\nStatus: planned/not-started.\n',
    name,
    docs,
  );
  assert.deepEqual(progress.issues, []);
  assert.equal(progress.data.state, 'draft');
  assert.equal(progress.executionStatus, 'planned');
  assert.equal(progress.implementationStatus, 'not-started');
  assert.equal(progress.statusOffset, undefined);
  assert.equal(result.raw.State, 'Approved');
  assert.equal(result.data.updated, '2001-02-03');
  assert.equal(result.acceptanceMissing, true);
  assert.match(resolveDocumentMetadata(text, name).issues.join(' '), /statusMappings/);
  assert.throws(
    () => generateMetadata(comment('state: draft') + text, name, answers),
    /Conflicting/,
  );
  const fence = '~~~\nStatus: accepted\n## Status\n- State: Approved\n~~~\n';
  assert.equal(resolveDocumentMetadata(fence, name, docs).data.state, undefined);
  assert.throws(
    () => generateMetadata(comment('state: draft') + 'Status: accepted\n', name, answers),
    /Conflicting/,
  );
});

test('historical planning decisions preserve original claims only at the reviewed path and digest', () => {
  const text =
    comment('kind: execution-plan\nstate: complete') + '\nStatus: draft. Phase: planning.\n';
  const source = 'user:historical';
  const profile = {
    metadata: { historicalPlanning: { [name]: { sha256: digest(text), source } } },
  };
  const record = resolveDocumentMetadata(text, name, profile);
  assert.equal(record.data.state, 'complete');
  assert.equal(record.historicalPlanning?.source, source);
  assert.deepEqual(record.issues, []);
  for (const changed of [
    text + ' ',
    text.replace('draft', 'accepted'),
    text.replace('complete', 'active'),
  ]) {
    assert.ok(resolveDocumentMetadata(changed, name, profile).issues.length);
  }
  assert.ok(resolveDocumentMetadata(text, 'elsewhere.md', profile).issues.length);
  assert.ok(resolveDocumentMetadata(text, name).issues.length);
});

test('all four unattributed claims remain unresolved in validation, conversion and archive', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-approval-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'manual'));
  const claims = [
    comment('state: accepted'),
    '---\nstate: accepted\nacceptance: pending\n---\n',
    'Status: accepted by reviewer\n',
    '## Status\n- State: Approved\n',
  ];
  for (const [i, source] of claims.entries()) {
    fs.writeFileSync(path.join(root, 'manual', i + '.req.md'), source);
    assert.equal(resolveDocumentMetadata(source, name, docs).acceptanceMissing, true);
    assert.throws(() => generateMetadata(source, name, answers), /actual acceptance/);
    assert.throws(() => archivedMetadata(source, 'deprecated', docs), /actual acceptance/);
  }
  const report = await checkPolicy({
    root,
    config: { documentation: docs, rules: { 'doc-metadata': true } },
  });
  assert.equal(
    report.diagnostics.filter((d) => d.message.includes('actual acceptance record')).length,
    4,
  );
  for (const [i, source] of claims.entries())
    assert.equal(fs.readFileSync(path.join(root, 'manual', i + '.req.md'), 'utf8'), source);
});

test('status aliases cannot lose approval obligations through a lifecycle remap', () => {
  const unsafe = { ...answers, lifecycleMappings: { accepted: 'draft' } };
  const active = {
    ...docs,
    metadata: {
      ...docs.metadata,
      activeRequires: 'approvedBy',
      statusMappings: { ...docs.metadata.statusMappings, states: { active: 'draft' } },
    },
  };
  for (const claim of ['Status: active.\n', '## Status\n- State: active\n'])
    assert.throws(() => archivedMetadata(claim, 'deprecated', active), /Cannot discard/);
  for (const source of [
    comment('state: accepted'),
    comment('state: accepted\nacceptance: TBD'),
    comment('state: accepted\nacceptance: pending owner review'),
    'Status: Approved.\n',
    '## Status\n- State: Approved\n',
  ]) {
    assert.equal(resolveDocumentMetadata(source, name, docs).acceptanceMissing, true);
    assert.throws(() => generateMetadata(source, name, unsafe), /actual acceptance/);
  }
  assert.throws(() => generateMetadata('Status: Approved.\n', name, answers), /actual acceptance/);
});

test('historical metadata conversion uses only confirmed or original dates', () => {
  const bare = { answers: {}, alignment: answers.alignment };
  assert.throws(() => generateMetadata('# Legacy', name, bare), /revisionDates/);
  assert.throws(
    () => generateMetadata('# Legacy', name, { ...bare, revisionDates: { [name]: '2025-02-29' } }),
    /valid revision/,
  );
  const dated = { ...bare, revisionDates: { [name]: '2024-02-29' } };
  assert.match(generateMetadata('# Legacy', name, dated), /updated: 2024-02-29/);
  const original = comment('state: draft\nupdated: 2001-01-01');
  assert.equal(generateMetadata(original, name, dated), original);
  assert.doesNotMatch(generateMetadata('# Legacy', name, answers), /updated:/);
});
