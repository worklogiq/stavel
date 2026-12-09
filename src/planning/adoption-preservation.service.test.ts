import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { digest } from '../filesystem/filesystem.service.js';
import type { AnswersDocument } from '../framework.types.js';
import { applyPlan } from '../migration/migration.service.js';
import { createPlan } from './planning.service.js';

function fixture(t: test.TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-adoption-preservation-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const answers: AnswersDocument = {
    useDefaults: true,
    alignment: { confirmed: true, instruction: 'Exercise the selected adoption footprint.' },
    configuration: {
      schemaVersion: 1,
      workflow: { gitProtection: { enabled: false } },
    },
    answers: {
      'project.name': 'Preserved project',
      'project.owner': 'Maintainer',
      'project.intent': 'Preserve real source and customized project knowledge.',
      'source.languages': ['typescript'],
      'verification.commands': 'npm test',
      'data.ownership': 'Only repository records; no application persistence.',
    },
  };
  const plan = (mode: 'adopt' | 'migrate' = 'adopt') =>
    createPlan({
      root,
      sourceRoot: process.cwd(),
      name: 'Preserved project',
      track: 'existing',
      mode,
      answers,
    });
  return { root, answers, plan };
}

test('lean migration preserves a historically pinned index and its required local dependencies', (t) => {
  const f = fixture(t);
  const legacyKinds = [
    ...(JSON.parse(
      fs.readFileSync(path.join(process.cwd(), '.stavel-config/baseline.profile.json'), 'utf8'),
    ).documentation.kinds as string[]),
    'example',
  ];
  f.answers.configuration!.documentation = {
    delivery: 'legacy',
    kinds: legacyKinds,
    naming: { shape: 'typed', identifierCase: 'kebab' },
  };
  f.answers.answers['documentation.naming.style'] = 'typed';
  applyPlan(f.plan());
  const index = 'docs/internal/index.md';
  const bytes = fs.readFileSync(path.join(f.root, index));
  fs.writeFileSync(
    path.join(f.root, 'historical-proof.json'),
    JSON.stringify({ source: index, sha256: digest(bytes) }),
  );
  f.answers.configuration!.documentation = { delivery: 'lean', kinds: legacyKinds };
  const migration = f.plan('migrate');
  assert.equal(
    migration.operations.some((operation) => operation.path === index),
    false,
  );
  applyPlan(migration);
  assert(fs.readFileSync(path.join(f.root, index)).equals(bytes));
  assert(fs.existsSync(path.join(f.root, 'docs/internal/dev/bootstrap.guide.md')));
  const repeat = f.plan('migrate');
  const previous = JSON.parse(fs.readFileSync(path.join(f.root, '.stavel.json'), 'utf8'));
  const operation = repeat.operations.find((item) => item.path === '.stavel.json');
  const next = operation?.content
    ? JSON.parse(Buffer.from(operation.content, 'base64').toString('utf8'))
    : previous;
  const changed = Object.keys(next).filter(
    (key) => JSON.stringify(next[key]) !== JSON.stringify(previous[key]),
  );
  const details = Object.fromEntries(
    changed.map((key) => [key, { before: previous[key], after: next[key] }]),
  );
  assert.equal(repeat.operations.length, 0, JSON.stringify(details));
});

test('repeat adoption refuses to replace a missing customized repository-owned template with a seed', (t) => {
  const f = fixture(t);
  applyPlan(f.plan());
  const template = 'docs/internal/templates/design/design.md';
  fs.appendFileSync(path.join(f.root, template), '\nCustom review boundary.\n');
  fs.unlinkSync(path.join(f.root, template));
  const manifest = fs.readFileSync(path.join(f.root, '.stavel.json'));
  assert.throws(() => f.plan('migrate'), /repository-owned template is missing/);
  assert.throws(() => f.plan(), /repository-owned template is missing/);
  assert.equal(fs.existsSync(path.join(f.root, template)), false);
  assert(fs.readFileSync(path.join(f.root, '.stavel.json')).equals(manifest));
});
