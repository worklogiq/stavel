import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import defaultProfile from '../../config/default.profile.json' with { type: 'json' };
import type { NamingConvention } from '../framework.types.js';
import { validateProfile } from '../configuration/configuration-schema.service.js';
import { generateMetadata, migrationMappings } from '../planning/documents.service.js';
import { namingRule, validateDocumentFilename } from './document-naming.rule.js';

const naming: NamingConvention = {
  shape: 'typed',
  identifierCase: 'kebab',
  identifierPattern: '^[a-z0-9-]+$',
  typePatterns: [
    '^execution-slice-[a-z0-9-]+\\.prompt$',
    '^slice-\\d{2}-[a-z0-9-]+\\.execution-prompt$',
    '^slice-\\d+-execution\\.prompt$',
    '^[a-z0-9-]+\\.execution-prompt$',
  ],
  archiveKinds: ['execution-script', 'execution-macro.prompt', 'otel-dev', 'debug-events'],
  archiveTypePatterns: ['^phase-\\d{2}\\.execution-script$', '^slice-\\d{2}\\.execution-script$'],
};
const kinds = [
  'integration.contract',
  'canvas.design',
  'high-level.design',
  'public-docs.design',
  'guide',
];

test('neutral baseline leaves consumer document kinds and archive patterns configurable', () => {
  assert.equal(defaultProfile.version, 4);
  assert.equal(defaultProfile.documentation.naming.shape, 'plain');
  assert.ok(defaultProfile.documentation.kinds.includes('guide'));
  assert.equal(defaultProfile.documentation.kinds.includes('iam-access-matrix'), false);
  for (const kind of kinds)
    assert.deepEqual(validateDocumentFilename(`topic.${kind}.md`, naming, kinds), []);
});
test('first-dot types and every selected execution pattern validate without flattening or suffix guessing', () => {
  for (const type of [
    ...kinds,
    'execution-slice-setup.prompt',
    'slice-02-jobs.execution-prompt',
    'slice-12-execution.prompt',
    'jobs.execution-prompt',
  ])
    assert.deepEqual(validateDocumentFilename(`topic.${type}.md`, naming, kinds), [], type);
  for (const filename of [
    'topic.design.md',
    'topic.integration-contract.md',
    'topic.unknown.contract.md',
    'topic.slice-2-jobs.execution-script.md',
    'topic.Guide.md',
    'topic.guide.MD',
    'topic.foo/guide.md',
    'Topic.guide.md',
  ])
    assert.notDeepEqual(validateDocumentFilename(filename, naming, kinds), [], filename);
  assert.deepEqual(validateDocumentFilename('-legacy--topic-.guide.md', naming, kinds), []);
  assert.notDeepEqual(
    validateDocumentFilename(
      '-legacy--topic-.guide.md',
      { shape: 'typed', identifierCase: 'kebab' },
      kinds,
    ),
    [],
  );
});

test('archive-only exact types and patterns require actual configured archive containment', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-archive-naming-'));
  try {
    const historical = [
      ...naming.archiveKinds!,
      'phase-02.execution-script',
      'slice-03.execution-script',
    ];
    for (const dir of ['history', 'docs/_archive', 'history-other']) {
      fs.mkdirSync(path.join(root, dir), { recursive: true });
      for (const kind of historical)
        fs.writeFileSync(path.join(root, dir, `work.${kind}.md`), '# Historical\n');
    }
    const diagnostics = namingRule.check(
      {
        root,
        config: {
          documentation: {
            roots: ['history', 'docs', 'history-other'],
            naming,
            kinds,
            archive: { root: 'history' },
          },
        },
      },
      {},
    ) as { path?: string; message: string }[];
    assert.equal(diagnostics.length, historical.length * 2);
    assert(diagnostics.every((finding) => !finding.path?.startsWith(`history${path.sep}`)));
    assert(diagnostics.every((finding) => finding.message.includes('archive root')));
    for (const kind of historical) {
      assert.deepEqual(validateDocumentFilename(`work.${kind}.md`, naming, kinds, true), []);
      assert.notDeepEqual(validateDocumentFilename(`work.${kind}.md`, naming, kinds), []);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('pinned explicit legacy kinds and scoped host exceptions retain their accepted behavior', () => {
  assert.deepEqual(
    validateDocumentFilename('work.execution-script.md', { legacyKinds: ['execution-script'] }, [
      'guide',
    ]),
    [],
  );
  assert.deepEqual(validateDocumentFilename('work.story.md', {}, ['story']), []);
  assert.deepEqual(
    validateDocumentFilename('AGENTS.md', { allowedNames: ['AGENTS.md'] }, kinds),
    [],
  );
  assert.notDeepEqual(validateDocumentFilename('AGENTS.md', {}, kinds), []);
});

test('scanner reports uppercase Markdown extensions rather than silently skipping them', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-naming-extension-'));
  try {
    fs.mkdirSync(path.join(root, 'docs'));
    fs.writeFileSync(path.join(root, 'docs/topic.guide.MD'), '# Invalid extension\n');
    const findings = namingRule.check(
      { root, config: { documentation: { roots: ['docs'], naming, kinds } } },
      {},
    ) as { message: string }[];
    assert.equal(findings.length, 1);
    assert.match(findings[0].message, /end in \.md/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('schema and metadata preserve dotted types and reject malformed policy before scanning', () => {
  const profile = {
    schemaVersion: 1,
    documentation: { naming, kinds, archive: { root: 'history' } },
  };
  assert.deepEqual(validateProfile(profile, 'fixture', true), profile);
  for (const invalid of [
    { ...naming, typePatterns: ['['] },
    { ...naming, archiveKinds: ['../escape'] },
    { ...naming, identifierPattern: '[' },
    { ...naming, archiveTypePatterns: '.*' },
  ])
    assert.throws(
      () =>
        validateProfile(
          {
            ...profile,
            documentation: { ...profile.documentation, naming: invalid as NamingConvention },
          },
          'fixture',
          true,
        ),
      /document/,
    );
  assert.throws(
    () =>
      validateProfile(
        { ...profile, documentation: { ...profile.documentation, kinds: ['bad/type'] } },
        'fixture',
        true,
      ),
    /document kinds/,
  );
  assert.throws(
    () =>
      validateProfile(
        {
          ...profile,
          documentation: { ...profile.documentation, archive: { root: '../history' } },
        },
        'fixture',
        true,
      ),
    /relative|escape/,
  );
  const text = generateMetadata('# Integration\n', 'docs/payment.integration.contract.md', {
    revisionDates: { 'docs/payment.integration.contract.md': '2026-01-01' },
    answers: {},
    alignment: { confirmed: true, instruction: 'test' },
  });
  assert.match(text, /\nkind: integration\.contract\n/);
  assert.equal(text.includes('integration-contract'), false);
});

test('explicit migration honors custom archive placement and preserves exact type semantics', () => {
  const answers = { answers: {}, alignment: { confirmed: true, instruction: 'test' } };
  assert.deepEqual(
    migrationMappings(
      ['docs/history/work.phase-02.execution-script.md'],
      answers,
      naming,
      kinds,
      'docs/history',
    ),
    {},
  );
  assert.throws(
    () =>
      migrationMappings(
        ['docs/work.phase-02.execution-script.md'],
        answers,
        naming,
        kinds,
        'docs/history',
      ),
    /archive root/,
  );
  assert.deepEqual(
    migrationMappings(['docs/Payment.integration.contract.md'], answers, naming, kinds),
    { 'docs/Payment.integration.contract.md': 'docs/payment.integration.contract.md' },
  );
});
