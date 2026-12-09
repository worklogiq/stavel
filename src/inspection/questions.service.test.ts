import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import type { AnswersDocument, FrameworkConfig } from '../framework.types.js';
import { getQuestions } from './questions.service.js';
import { createPlan } from '../planning/planning.service.js';
import { plannedRepositoryConfiguration } from '../configuration/configuration-serialization.service.js';
import { applyPlan } from '../migration/migration.service.js';

function fixture(t: test.TestContext): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-naming-questions-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

function questions(
  root: string,
  configuration: FrameworkConfig,
  answers: AnswersDocument['answers'] = {},
) {
  return getQuestions({
    root,
    sourceRoot: process.cwd(),
    answers: {
      useDefaults: true,
      configuration,
      answers,
    },
  });
}

test('explicit documentation and source naming precede generic defaults', (t) => {
  const root = fixture(t);
  const result = questions(root, {
    schemaVersion: 1,
    documentation: { naming: { shape: 'typed', identifierCase: 'pascal' } },
    source: { naming: { identifierCase: 'snake' } },
  });
  assert.equal(result.resolved['documentation.naming.style'], 'typed');
  assert.equal(result.resolved['documentation.naming.identifierCase'], 'pascal');
  assert.equal(result.resolved['source.naming.identifierCase'], 'snake');
});

test('plain naming derives its existing case and explicit conflicting answers require alignment', (t) => {
  const root = fixture(t);
  for (const [identifierCase, style] of [
    ['camel', 'camelCase'],
    ['snake', 'snake_case'],
    ['kebab', 'kebab-case'],
    ['pascal', 'PascalCase'],
  ] as const) {
    const configuration: FrameworkConfig = {
      schemaVersion: 1,
      documentation: { naming: { shape: 'plain', identifierCase } },
    };
    assert.equal(questions(root, configuration).resolved['documentation.naming.style'], style);
    const conflict = questions(root, configuration, { 'documentation.naming.style': 'typed' });
    assert.ok(conflict.unresolved.includes('documentation.naming.style'));
    assert.equal(conflict.resolved['documentation.naming.style'], undefined);
  }
});

test('standing canonical naming is reused without accepting new package defaults', (t) => {
  const root = fixture(t);
  fs.mkdirSync(path.join(root, '.stavel-config'));
  fs.writeFileSync(
    path.join(root, '.stavel-config/stavel.config.json'),
    JSON.stringify({
      schemaVersion: 1,
      topics: { taxonomy: 'taxonomy.config.json', tooling: 'tooling.config.json' },
    }),
  );
  fs.writeFileSync(
    path.join(root, '.stavel-config/taxonomy.config.json'),
    JSON.stringify({
      schemaVersion: 1,
      documentation: { naming: { shape: 'typed', identifierCase: 'snake' } },
    }),
  );
  fs.writeFileSync(
    path.join(root, '.stavel-config/tooling.config.json'),
    JSON.stringify({
      schemaVersion: 1,
      source: { naming: { identifierCase: 'any' } },
    }),
  );
  const result = questions(root, { schemaVersion: 1 });
  assert.equal(result.resolved['documentation.naming.style'], 'typed');
  assert.equal(result.resolved['documentation.naming.identifierCase'], 'snake');
  assert.equal(result.resolved['source.naming.identifierCase'], 'any');
  const overridden = questions(
    root,
    { schemaVersion: 1 },
    {
      'documentation.naming.style': 'camelCase',
    },
  );
  assert.equal(overridden.resolved['documentation.naming.style'], 'camelCase');
});

test('plain any preserves its explicit generated identifier convention', (t) => {
  const root = fixture(t);
  const result = questions(root, {
    schemaVersion: 1,
    documentation: {
      naming: {
        shape: 'plain',
        identifierCase: 'any',
        generatedIdentifierCase: 'snake',
      },
    },
  });
  assert.equal(result.resolved['documentation.naming.style'], 'snake_case');
});

test('a documentation-only adoption can defer source language choices without generating code', (t) => {
  const root = fixture(t);
  fs.writeFileSync(path.join(root, 'README.md'), '# Policy library\n');
  const answers: AnswersDocument = {
    useDefaults: true,
    alignment: { confirmed: true, instruction: 'user:fixture:doc-only' },
    answers: {
      'project.name': 'Policy library',
      'project.intent': 'Maintain engineering guidance.',
      'verification.commands': 'stavel check --target .',
    },
    configuration: { schemaVersion: 1, workflow: { gitProtection: { enabled: false } } },
  };
  const questions = getQuestions({ root, sourceRoot: process.cwd(), answers });
  assert.deepEqual(questions.unresolved, []);
  const plan = createPlan({
    root,
    name: 'Policy library',
    track: 'existing',
    sourceRoot: process.cwd(),
    answers,
  });
  const config = plannedRepositoryConfiguration(plan, { schemaVersion: 1 });
  assert.equal(config.source?.languages, undefined);
  assert.equal((config.rules!['source-naming'] as { enabled: boolean }).enabled, false);
  assert(!plan.operations.some((operation) => /\.(?:ts|js|py)$/.test(operation.path)));
  applyPlan(plan, { dryRun: true });
  assert.deepEqual(fs.readdirSync(root), ['README.md']);
});
