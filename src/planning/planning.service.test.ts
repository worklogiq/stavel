import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { checkRepository } from '../checking/checking.service.js';
import type { AnswersDocument } from '../framework.types.js';
import { getQuestions } from '../inspection/questions.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { configurationForAnswers } from './configuration.mapper.js';
import { createPlan } from './planning.service.js';

const sourceRoot = process.cwd();
const templateName = 'docs/internal/templates/design/design.template.md',
  retired = 'docs/internal/templates/design/story.template.md';
const fixture = () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-stories-'));
  const root = path.join(directory, 'target');
  const answers: AnswersDocument = {
    configuration: {
      schemaVersion: 1,
      documentation: { selectedTemplates: [templateName, retired] },
      workflow: {
        stories: { generation: 'ask', template: retired },
        gitProtection: { enabled: false },
      },
    },
    useDefaults: true,
    alignment: {
      confirmed: true,
      instruction: 'Fixture owner accepts default framework settings and story policy.',
    },
    answers: {
      'project.name': 'Story fixture',
      'project.intent': 'Verify story policy and editable bootstrap templates.',
      'source.languages': ['typescript'],
      'verification.commands': 'npm test',
      'documentation.naming.style': 'typed',
    },
  };
  return { directory, root, answers };
};
const plan = (f: ReturnType<typeof fixture>, frameworkPath?: string) =>
  createPlan({
    root: f.root,
    sourceRoot,
    name: 'Story fixture',
    track: 'existing',
    answers: f.answers,
    frameworkPath,
    configurationHome: 'root',
  });

test('configuration normalization keeps documentation, source and scoped conventions independent without changing the baseline', () => {
  const f = fixture();
  const base = {
    schemaVersion: 1,
    documentation: { naming: { shape: 'typed' as const, identifierCase: 'kebab' as const } },
    source: { languages: ['javascript'], naming: { identifierCase: 'kebab' } },
  };
  const before = structuredClone(base);
  const scopes = {
    'services/importer': {
      language: 'python',
      naming: { identifierCase: 'snake' },
      roles: ['module'],
      rules: { 'file-length': false },
    },
  };
  const result = configurationForAnswers(base, f.answers, {
    'documentation.naming.style': 'camelCase',
    'source.naming.identifierCase': 'pascal',
    'source.languages': ['ts', 'py', 'ts'],
    'source.scopes': scopes,
  });
  assert.equal(result.documentation!.naming!.shape, 'plain');
  assert.equal(result.documentation!.naming!.identifierCase, 'camel');
  assert.equal((result.source!.naming as { identifierCase: string }).identifierCase, 'pascal');
  assert.deepEqual(result.source!.languages, ['typescript', 'python']);
  assert.deepEqual(result.source!.scopes, scopes);
  assert.deepEqual(base, before);
});

test('invalid source scope and language declarations refuse configuration normalization', () => {
  const f = fixture();
  for (const scopes of [
    { '../outside': { language: 'python' } },
    { src: { language: 'not a language' } },
    { src: { roles: [] } },
    { src: { naming: { identifierCase: 'invented' } } },
    { src: { unexpected: true } },
  ]) {
    assert.throws(() =>
      configurationForAnswers({ schemaVersion: 1 }, f.answers, { 'source.scopes': scopes }),
    );
  }
  assert.throws(
    () =>
      configurationForAnswers({ schemaVersion: 1 }, f.answers, {
        'source.languages': ['typescript', 'not a language'],
      }),
    /explicit language IDs/,
  );
});

test('mapped taxonomy and selected optional tooling require their concrete configuration rather than implicit defaults', () => {
  const f = fixture();
  assert.throws(
    () =>
      configurationForAnswers({ schemaVersion: 1 }, f.answers, {
        'documentation.taxonomy': 'mapped',
      }),
    /roots and ownership/,
  );
  assert.throws(
    () => configurationForAnswers({ schemaVersion: 1 }, f.answers, { 'tooling.modules': 'custom' }),
    /configuration.rules/,
  );
  assert.throws(
    () =>
      configurationForAnswers({ schemaVersion: 1 }, f.answers, {
        'tooling.modules': 'markdown-and-javascript-typescript',
      }),
    /explicit .* configuration/,
  );
  f.answers.configuration = {
    schemaVersion: 1,
    documentation: { roots: ['engineering'] },
    rules: { 'file-length': { enabled: true, maxLines: 300 } },
  };
  f.answers.ownership = { requirements: 'engineering/requirements.requirements.md' };
  const result = configurationForAnswers({ schemaVersion: 1 }, f.answers, {
    'documentation.taxonomy': 'mapped',
    'tooling.modules': 'custom',
  });
  assert.deepEqual(result.documentation!.roots, ['engineering']);
  assert.deepEqual(result.rules!['file-length'], { enabled: true, maxLines: 300 });
});

test('init dry-run creates no files; explicit selection seeds only an editable design template and preserves old policy', () => {
  const f = fixture();
  const input = path.join(f.directory, 'answers.json');
  const record = structuredClone(f.answers);
  record.configuration = {
    ...record.configuration,
    schemaVersion: 1,
    workflow: { ...record.configuration?.workflow, gitProtection: { enabled: false } },
  };
  Object.assign(record.answers, {
    'product.audience': 'Repository contributors',
    'product.scope': 'Story template initialization',
    'product.outcomes': 'Editable stories and preserved policy',
  });
  fs.writeFileSync(input, JSON.stringify(record));
  const args = [
    path.resolve('dist/stavel.cli.cjs'),
    'init',
    '--target',
    f.root,
    '--name',
    'Story fixture',
    '--answers',
    input,
    '--source-root',
    sourceRoot,
    '--configuration-home',
    'root',
    '--agent',
    'codex',
    '--user-home',
    path.join(f.directory, 'isolated skills home'),
  ];
  const childOptions = { encoding: 'utf8' as const, timeout: 180000, maxBuffer: 32 * 1024 * 1024 };
  const invoke = (phase: 'preview' | 'apply') => {
    const start = performance.now(),
      child = spawnSync(
        process.execPath,
        [...args, ...(phase === 'preview' ? ['--dry-run'] : [])],
        childOptions,
      );
    const diagnostic = JSON.stringify({
      phase: `story-init-${phase}`,
      elapsedMs: performance.now() - start,
      timeoutMs: childOptions.timeout,
      maxBuffer: childOptions.maxBuffer,
      status: child.status,
      signal: child.signal,
      error: child.error
        ? { message: child.error.message, code: (child.error as NodeJS.ErrnoException).code }
        : null,
      stdoutBytes: Buffer.byteLength(child.stdout ?? ''),
      stderrBytes: Buffer.byteLength(child.stderr ?? ''),
      fixture: f.directory,
    });
    console.log(diagnostic);
    assert.equal(child.status, 0, `${diagnostic}\n${child.stderr}`);
    return child;
  };
  invoke('preview');
  assert.equal(fs.existsSync(f.root), false);
  invoke('apply');
  assert.ok(
    fs.readFileSync(path.join(f.root, templateName), 'utf8').includes('## Contract and context'),
  );
  assert.deepEqual(
    JSON.parse(fs.readFileSync(path.join(f.root, 'stavel.config.json'), 'utf8')).workflow.stories,
    { generation: 'ask', template: retired },
  );
  assert.equal(
    Object.hasOwn(
      JSON.parse(fs.readFileSync(path.join(f.root, '.stavel.json'), 'utf8')).files,
      templateName,
    ),
    false,
    'repository template is not an immutable upstream asset',
  );
});

test('always and never suppress the PLAN question without suppressing template bootstrap', () => {
  for (const generation of ['always', 'never', 'ask', 'ask-when-relevant'] as const) {
    const f = fixture();
    f.answers.configuration!.workflow!.stories!.generation = generation;
    assert.equal(
      getQuestions({ root: f.root, sourceRoot, answers: f.answers }).unresolved.includes(
        'workflow.stories.generation',
      ),
      false,
    );
    applyPlan(plan(f));
    assert.equal(
      JSON.parse(fs.readFileSync(path.join(f.root, 'stavel.config.json'), 'utf8')).workflow.stories
        .generation,
      generation,
    );
    assert.equal(fs.existsSync(path.join(f.root, retired)), false);
  }
});

test('repeated init retains template edits byte-for-byte and a stale template plan refuses', () => {
  const f = fixture();
  applyPlan(plan(f));
  const target = path.join(f.root, templateName);
  const customized =
    fs.readFileSync(target, 'utf8') +
    '\n## Team-specific review\nRequire the recorded consumer review.\n';
  fs.writeFileSync(target, customized);
  const repeat = plan(f);
  assert.equal(repeat.operations.length, 0);
  applyPlan(repeat);
  assert.equal(fs.readFileSync(target, 'utf8'), customized);
  const stale = plan(f);
  fs.appendFileSync(target, '\nAnother user edit.\n');
  assert.throws(() => applyPlan(stale), /changed|stale/i);
  assert.equal(fs.readFileSync(target, 'utf8'), customized + '\nAnother user edit.\n');
  fs.mkdirSync(path.join(f.root, 'src'));
  fs.writeFileSync(path.join(f.root, 'src/database.ts'), 'export const schema = 1;\n');
  assert.ok(
    getQuestions({ root: f.root, sourceRoot, answers: f.answers }).unresolved.includes(
      'data.ownership',
    ),
    'real application persistence still triggers its question',
  );
});

test('custom historical bytes remain untouched and missing historical template is never reseeded', async () => {
  const f = fixture();
  fs.mkdirSync(path.join(f.root, 'team'), { recursive: true });
  const custom =
    fs.readFileSync(path.join(sourceRoot, templateName), 'utf8') +
    '\n## Local story extension\nTeam-specific content.\n';
  fs.writeFileSync(path.join(f.root, 'team/story.template.md'), custom);
  f.answers.configuration!.workflow!.stories!.template = 'team/story.template.md';
  applyPlan(plan(f));
  assert.equal(
    JSON.parse(fs.readFileSync(path.join(f.root, 'stavel.config.json'), 'utf8')).workflow.stories
      .template,
    'team/story.template.md',
  );
  assert.equal(fs.readFileSync(path.join(f.root, 'team/story.template.md'), 'utf8'), custom);
  assert.equal(fs.existsSync(path.join(f.root, templateName)), true);
  const result = await checkRepository({ root: f.root, sourceRoot });
  assert.equal(result.ok, true, JSON.stringify(result.diagnostics));
  fs.unlinkSync(path.join(f.root, 'team/story.template.md'));
  const missing = await checkRepository({ root: f.root, sourceRoot });
  assert.equal(missing.ok, true);
  assert(
    missing.diagnostics.some(
      (d) =>
        d.ruleId === 'historical-story-template' &&
        d.path === 'team/story.template.md' &&
        d.severity === 'warning',
    ),
  );
  applyPlan(plan(f));
  assert.equal(fs.existsSync(path.join(f.root, 'team/story.template.md')), false);
});
test('mapped framework home excludes story seed', () => {
  const f = fixture();
  f.answers.answers['documentation.naming.style'] = 'camelCase';
  applyPlan(plan(f, 'engineering/stavel'));
  assert.equal(
    fs.existsSync(path.join(f.root, 'engineering/stavel/templates/design/story.md')),
    false,
  );
  assert.equal(
    fs.existsSync(path.join(f.root, 'engineering/stavel/templates/design/design.md')),
    true,
  );
});

test('invalid policy, malformed and unsafe template paths refuse without target writes', () => {
  for (const value of ['../escape.md', 'wrong.txt']) {
    const f = fixture();
    f.answers.configuration!.workflow!.stories!.template = value;
    assert.throws(() => plan(f));
    assert.equal(fs.existsSync(f.root), false);
  }
  const f = fixture();
  Object.assign(f.answers.configuration!.workflow!.stories!, { generation: 'invented' });
  assert.throws(() => plan(f));
  assert.equal(fs.existsSync(f.root), false);
});

test('accepted profile story settings survive default selections; init does not ask the PLAN output question', () => {
  const f = fixture();
  delete f.answers.configuration!.workflow;
  const base = {
    schemaVersion: 1,
    workflow: { stories: { generation: 'never' as const, template: 'team/story.template.md' } },
  };
  assert.deepEqual(
    configurationForAnswers(base, f.answers, { 'workflow.stories.generation': 'profile-default' })
      .workflow?.stories,
    base.workflow.stories,
  );
  assert.equal(
    getQuestions({ root: f.root, sourceRoot, answers: f.answers }).resolved[
      'workflow.stories.generation'
    ],
    undefined,
  );
});

test('retired answer IDs are diagnosed before adoption instead of silently losing intent', () => {
  for (const id of ['workflow.stories.generation', 'workflow.stories.template']) {
    const f = fixture();
    f.answers.answers[id] = id.endsWith('template') ? 'team/story.md' : 'always';
    assert.throws(() => plan(f), /retired/);
    assert.equal(fs.existsSync(f.root), false);
  }
});
