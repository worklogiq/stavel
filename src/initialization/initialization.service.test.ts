import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { loadArtifactCatalog } from '../artifact/artifact-catalog.service.js';
import { checkRepository } from '../checking/checking.service.js';
import { plannedRepositoryConfiguration } from '../configuration/configuration-serialization.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import type { AnswersDocument } from '../framework.types.js';
import { prepareGuidedInit as guidedInit } from '../guided/guided.service.js';
import {
  applyPlan,
  resumeMigration,
  rollbackMigration,
  verifyPlan,
} from '../migration/migration.service.js';
import { configurationForAnswers } from '../planning/configuration.mapper.js';
import { createPlan } from '../planning/planning.service.js';
import { augmentInitializationPlan, initializationProduct } from './initialization.service.js';
import { initializationReadiness } from './readiness.service.js';
import { previewInitializationCompletion } from './restoration.service.js';

const sourceRoot = process.cwd();
const rootFixture = (): string => fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-initialization-'));
function answers(): AnswersDocument {
  return {
    configuration: {
      schemaVersion: 1,
      documentation: { selectedTemplates: ['docs/internal/templates/design/story.template.md'] },
      workflow: {
        gitProtection: { enabled: false },
        work: { participation: 'native', backend: 'legacy-json' },
      },
    },
    useDefaults: true,
    alignment: { confirmed: true, instruction: 'user:fixture:aligned-init' },
    answers: {
      'source.languages': 'typescript',
      'verification.commands': 'npm test',
      'project.name': 'Example',
      'project.intent': 'Provide a reusable example library.',
      'project.owner': 'fixture-maintainer',
      'workflow.mode': 'adopt',
      'product.audience': 'Library developers',
      'product.scope': 'One library; no hosted service.',
      'product.outcomes': 'Documented, tested consumer API.',
    },
  };
}
test('product fact discovery leaves alignment unconfirmed and returns no executable plan', () => {
  const root = rootFixture(),
    document = answers();
  document.alignment = { confirmed: false, instruction: '' };
  const config = locateDistribution(sourceRoot).config;
  const discovery = initializationProduct({ root, config, answers: document, sourceRoot });
  assert.equal(discovery.ready, true);
  assert.equal(discovery.plan, undefined);
  assert.equal(document.alignment.confirmed, false);
  assert.deepEqual(fs.readdirSync(root), []);
  const base = createPlan({
    root,
    name: 'Example',
    track: 'existing',
    mode: 'adopt',
    answers: answers(),
    sourceRoot,
  });
  assert.throws(
    () => augmentInitializationPlan(base, { config, answers: document, sourceRoot }),
    /actual alignment/,
  );
  document.answers['product.audience'] = {
    value: 'An unaccepted guess',
    status: 'proposed-from-observation',
  };
  const unresolved = initializationProduct({ root, config, answers: document, sourceRoot });
  assert.equal(unresolved.ready, false);
  assert.ok(unresolved.questions.some((question) => question.fact === 'audience'));
  assert.equal(unresolved.plan, undefined);
});
test('initialization preserves custom instructions, adds owned routing and seeds mutable product and pointer registry', async () => {
  const root = rootFixture();
  const original = '# Team rules\n\nKeep our actual project instructions.\n';
  fs.writeFileSync(path.join(root, 'AGENTS.md'), original);
  const document = answers(),
    baseline = locateDistribution(sourceRoot).config;
  const base = createPlan({
    root,
    name: 'Example',
    track: 'existing',
    mode: 'adopt',
    answers: document,
    sourceRoot,
    configurationHome: 'directory',
  });
  const config = plannedRepositoryConfiguration(
    base,
    configurationForAnswers(baseline, document, base.decisions),
  );
  const plan = augmentInitializationPlan(base, { config, answers: document, sourceRoot });
  applyPlan(plan, { dryRun: true });
  assert.deepEqual(fs.readdirSync(root), ['AGENTS.md']);
  applyPlan(plan);
  const routing = fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8');
  assert.ok(routing.startsWith(original.trimEnd()));
  assert.match(routing, /stavel:generated routing/);
  const manifest = JSON.parse(fs.readFileSync(path.join(root, '.stavel.json'), 'utf8'));
  assert.equal(manifest.integration_at_install, 'owned-routing-block');
  assert.ok(manifest.generatedBlocks['AGENTS.md#routing']);
  assert.ok(fs.existsSync(path.join(root, 'docs/internal/product/product.md')));
  assert.equal(
    manifest.files['docs/internal/product/product.md'],
    undefined,
    'editable product records do not become immutable upstream assets',
  );
  assert.deepEqual(
    JSON.parse(fs.readFileSync(path.join(root, 'docs/internal/work-index.json'), 'utf8')),
    { capabilities: [], schemaVersion: 2 },
  );
  const checks = await checkRepository({ root, sourceRoot });
  assert.equal(checks.ok, true, JSON.stringify(checks.diagnostics));
});
test('mapped documentation home and plain naming route through actual persisted manifest paths', async () => {
  const root = rootFixture();
  fs.writeFileSync(path.join(root, 'AGENTS.md'), '# Existing rules\n');
  const document = answers();
  document.configuration = structuredClone(locateDistribution(sourceRoot).config);
  document.configuration.workflow!.work = { participation: 'native', backend: 'legacy-json' };
  document.configuration.workflow!.gitProtection = { enabled: false };
  document.configuration.documentation!.roots = ['handbook'];
  document.configuration.documentation!.owners = [
    { id: 'product', role: 'product', path: 'handbook/product' },
  ];
  document.answers['documentation.naming.style'] = 'camelCase';
  document.configuration.documentation!.naming = {
    shape: 'plain',
    identifierCase: 'camel',
    generatedIdentifierCase: 'camel',
  };
  const base = createPlan({
    root,
    name: 'Example',
    track: 'existing',
    mode: 'adopt',
    answers: document,
    sourceRoot,
    configurationHome: 'directory',
    frameworkPath: 'handbook',
  });
  const config = plannedRepositoryConfiguration(base, document.configuration);
  const plan = augmentInitializationPlan(base, { config, answers: document, sourceRoot });
  applyPlan(plan);
  const manifest = JSON.parse(fs.readFileSync(path.join(root, '.stavel.json'), 'utf8'));
  const instructions = fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8');
  assert.ok(instructions.includes(`(${manifest.entrypoints.constitution})`));
  assert.ok(fs.existsSync(path.join(root, 'handbook/product/product.md')));
  assert.ok(fs.existsSync(path.join(root, 'handbook/work-index.json')));
  const checks = await checkRepository({ root, sourceRoot });
  assert.equal(checks.ok, true, JSON.stringify(checks.diagnostics));
});
test('initialization consumes effective section amendments rather than restoring unmodified package templates', () => {
  const root = rootFixture(),
    config = structuredClone(locateDistribution(sourceRoot).config),
    document = answers();
  const section = loadArtifactCatalog(sourceRoot).sections.find(
    (section) => section.id === 'section.product-overview.purpose-and-outcomes',
  )!;
  config.workflow!.amendments = [
    {
      id: 'custom-product-purpose',
      collection: 'sections',
      target: section.id,
      action: 'replace',
      value: {
        ...section,
        guidance: 'Repository-specific purpose and required operating outcomes.',
      },
      reason: 'Accepted repository-owned documentation convention',
      source: 'user:fixture:custom-overview',
    },
  ];
  const result = initializationProduct({ root, config, answers: document, sourceRoot });
  assert.equal(result.ready, true, result.unresolved.join('; '));
  assert.match(
    result.artifacts.find((artifact) => artifact.id === 'artifact.product-overview')!.content!,
    /Repository-specific purpose/,
  );
  assert.deepEqual(fs.readdirSync(root), []);
});
test('multi-product setup asks for an actual selected product and does not create a competing product home', () => {
  const root = rootFixture(),
    config = structuredClone(locateDistribution(sourceRoot).config),
    document = answers();
  config.documentation!.owners = [
    { id: 'alpha', role: 'product', path: 'docs/internal/products/alpha' },
    { id: 'beta', role: 'product', path: 'docs/internal/products/beta' },
  ];
  const ambiguous = initializationProduct({ root, config, answers: document, sourceRoot });
  assert.equal(ambiguous.ready, false);
  assert.ok(ambiguous.questions.some((question) => question.fact === 'id'));
  document.answers['product.id'] = 'beta';
  document.answers['product.title'] = 'Beta library';
  document.answers['product.purpose'] = 'Serve the selected beta consumers.';
  const selected = initializationProduct({ root, config, answers: document, sourceRoot });
  assert.equal(selected.ready, true, selected.unresolved.join('; '));
  assert.equal(selected.artifacts[0].path, 'docs/internal/products/beta/product.md');
  assert.ok(!selected.plan!.operations.some((operation) => operation.path.includes('/alpha/')));
  assert.deepEqual(fs.readdirSync(root), []);
});

test('selected guard setup stages actual assets without initializing Git and reports activation pending', () => {
  const root = rootFixture(),
    document = answers();
  document.answers['workflow.mode'] = 'bootstrap';
  document.configuration = {
    schemaVersion: 1,
    workflow: {
      gitProtection: { enabled: true, protectedBranches: ['main'], hooksPath: '.repo-hooks' },
    },
  };
  const base = createPlan({
    root,
    name: 'Example',
    track: 'greenfield',
    mode: 'bootstrap',
    answers: document,
    sourceRoot,
    configurationHome: 'directory',
  });
  const config = plannedRepositoryConfiguration(base, locateDistribution(sourceRoot).config),
    plan = augmentInitializationPlan(base, { config, answers: document, sourceRoot });
  assert.equal(plan.gitGuardActivation, undefined);
  assert.ok(
    plan.operations.some((operation) => operation.path === '.repo-hooks/stavel.git-hook.cjs'),
  );
  applyPlan(plan, { dryRun: true });
  assert.deepEqual(fs.readdirSync(root), []);
  applyPlan(plan);
  const readiness = initializationReadiness({ root, sourceRoot });
  assert.equal(readiness.documentsReady, true);
  assert.equal(readiness.state, 'partial');
  assert.equal(readiness.guards!.state, 'pending-git');
  assert.equal(readiness.guards!.active, false);
  assert.equal(fs.existsSync(path.join(root, '.git')), false);
  assert.ok(readiness.gaps.every((gap) => gap.component === 'guards'));
  assert.throws(
    () =>
      previewInitializationCompletion({
        readiness,
        alignment: { confirmed: false, instruction: '' },
        sourceRoot,
      }),
    /alignment/,
  );
});

test('guard-only completion reuses the shared preserving installer after Git becomes available', () => {
  const root = rootFixture(),
    document = answers();
  document.answers['workflow.mode'] = 'bootstrap';
  document.configuration = {
    schemaVersion: 1,
    workflow: {
      gitProtection: { enabled: true, protectedBranches: ['main'], hooksPath: '.repo-hooks' },
    },
  };
  const base = createPlan({
    root,
    name: 'Example',
    track: 'greenfield',
    mode: 'bootstrap',
    answers: document,
    sourceRoot,
    configurationHome: 'directory',
  });
  const config = plannedRepositoryConfiguration(base, locateDistribution(sourceRoot).config);
  applyPlan(augmentInitializationPlan(base, { config, answers: document, sourceRoot }));
  assert.equal(spawnSync('git', ['init', '-b', 'work', root], { windowsHide: true }).status, 0);
  fs.unlinkSync(path.join(root, '.repo-hooks/pre-commit'));
  const before = fs.readFileSync(path.join(root, '.git/config')),
    readiness = initializationReadiness({ root, sourceRoot });
  assert.equal(readiness.documentsReady, true);
  assert.equal(readiness.guards!.state, 'incomplete');
  const completion = previewInitializationCompletion({
    readiness,
    alignment: document.alignment,
    sourceRoot,
  });
  assert.deepEqual(
    completion.plan.operations.map((operation) => operation.path),
    ['.repo-hooks/pre-commit'],
  );
  assert.ok(completion.plan.gitGuardActivation);
  assert.ok(completion.guardActivation);
  assert.equal(
    Object.hasOwn(completion.plan.inputs, '.git/config'),
    false,
    'Git config belongs to the serialized activation effect',
  );
  assert.deepEqual(fs.readFileSync(path.join(root, '.git/config')), before);
  applyPlan(completion.plan, { dryRun: true });
  assert.deepEqual(fs.readFileSync(path.join(root, '.git/config')), before);
  const saved = JSON.parse(JSON.stringify(completion.plan)),
    applied = applyPlan(saved);
  assert.equal(initializationReadiness({ root, sourceRoot }).state, 'ready');
  assert.equal(verifyPlan(saved).ok, true);
  assert.equal(resumeMigration({ root, journal: applied.journal! }).state, 'complete');
  assert.equal(verifyPlan(saved).ok, true);
  assert.equal(rollbackMigration({ root, journal: applied.journal! }).state, 'rolled-back');
  assert.deepEqual(fs.readFileSync(path.join(root, '.git/config')), before);
  assert.equal(fs.existsSync(path.join(root, '.repo-hooks/pre-commit')), false);
  assert.equal(verifyPlan(saved).ok, false);
});

test('partial init previews exact missing owned assets and preserves amendments through apply and rollback', async () => {
  const root = rootFixture(),
    document = answers();
  const legacy = JSON.parse(fs.readFileSync('.stavel-config/taxonomy.config.json', 'utf8'));
  document.configuration = {
    schemaVersion: 1,
    documentation: {
      delivery: 'legacy',
      kinds: [
        ...new Set([
          ...locateDistribution(sourceRoot).config.documentation!.kinds!,
          ...legacy.documentation.kinds,
        ]),
      ],
    },
    workflow: {
      gitProtection: { enabled: false },
      work: { participation: 'native', backend: 'legacy-json' },
      stories: { generation: 'ask', template: 'docs/internal/templates/design/story.template.md' },
    },
  };
  const base = createPlan({
    root,
    name: 'Example',
    track: 'existing',
    mode: 'adopt',
    answers: document,
    sourceRoot,
    configurationHome: 'directory',
  });
  const config = plannedRepositoryConfiguration(base, locateDistribution(sourceRoot).config);
  applyPlan(augmentInitializationPlan(base, { config, answers: document, sourceRoot }));
  const asset = 'docs/internal/dev/change-provenance.md';
  const expected = fs.readFileSync(path.join(root, asset));
  fs.unlinkSync(path.join(root, asset));
  const amended = path.join(root, 'docs/internal/dev/bootstrap.md');
  fs.appendFileSync(amended, '\nPreserve this accepted local amendment.\n');
  const amendmentBytes = fs.readFileSync(amended);
  const readiness = initializationReadiness({ root, sourceRoot });
  assert.equal(readiness.state, 'partial');
  assert.ok(
    readiness.gaps.every((gap) => gap.repairable),
    JSON.stringify(readiness.gaps),
  );
  const discovery = await guidedInit({ target: root, sourceRoot, persistSession: false });
  assert.equal(discovery.state, 'incomplete');
  const preview = await guidedInit({
    target: root,
    sourceRoot,
    alignment: document.alignment,
    persistSession: false,
  });
  assert.equal(preview.state, 'preview', JSON.stringify(preview.questions));
  assert.deepEqual(
    preview.plan!.operations.map((operation) => operation.path),
    [asset],
  );
  assert.equal(fs.existsSync(path.join(root, asset)), false);
  applyPlan(preview.plan!, { dryRun: true });
  assert.equal(fs.existsSync(path.join(root, asset)), false);
  const applied = applyPlan(preview.plan!);
  assert.deepEqual(fs.readFileSync(path.join(root, asset)), expected);
  assert.deepEqual(fs.readFileSync(amended), amendmentBytes);
  assert.equal(initializationReadiness({ root, sourceRoot }).state, 'ready');
  rollbackMigration({ root, journal: applied.journal! });
  assert.equal(fs.existsSync(path.join(root, asset)), false);
  assert.deepEqual(fs.readFileSync(amended), amendmentBytes);
  const registry = path.join(root, 'docs/internal/work-index.json');
  fs.writeFileSync(registry, JSON.stringify({ schemaVersion: 1, capabilities: [] }));
  const migrationReadiness = initializationReadiness({ root, sourceRoot });
  const migrated = previewInitializationCompletion({
    readiness: migrationReadiness,
    alignment: document.alignment,
    sourceRoot,
  }).plan;
  assert.ok(
    migrated.operations.some((operation) => operation.path === 'docs/internal/work-index.json'),
  );
  const migrationEffect = applyPlan(migrated);
  assert.equal(JSON.parse(fs.readFileSync(registry, 'utf8')).schemaVersion, 2);
  assert.equal(initializationReadiness({ root, sourceRoot }).state, 'ready');
  rollbackMigration({ root, journal: migrationEffect.journal! });
  assert.equal(JSON.parse(fs.readFileSync(registry, 'utf8')).schemaVersion, 1);
  const stale = initializationReadiness({ root, sourceRoot });
  fs.writeFileSync(path.join(root, asset), 'a newly restored owner edit');
  assert.throws(
    () =>
      previewInitializationCompletion({
        readiness: stale,
        alignment: document.alignment,
        sourceRoot,
      }),
    /stale initialization readiness/,
  );
  assert.equal(fs.readFileSync(path.join(root, asset), 'utf8'), 'a newly restored owner edit');
});

test('missing editable owner documents and templates remain explicit reconstruction gaps', () => {
  const root = rootFixture(),
    document = answers();
  document.configuration!.documentation!.selectedTemplates = [
    'docs/internal/templates/design/design.template.md',
  ];
  document.configuration = {
    ...document.configuration,
    schemaVersion: 1,
    workflow: { ...document.configuration?.workflow, gitProtection: { enabled: false } },
  };
  const base = createPlan({
    root,
    name: 'Example',
    track: 'existing',
    mode: 'adopt',
    answers: document,
    sourceRoot,
    configurationHome: 'directory',
  });
  const config = plannedRepositoryConfiguration(base, locateDistribution(sourceRoot).config);
  applyPlan(augmentInitializationPlan(base, { config, answers: document, sourceRoot }));
  const template = 'docs/internal/templates/design/design.md';
  fs.unlinkSync(path.join(root, template));
  fs.unlinkSync(path.join(root, 'docs/internal/product/product.md'));
  const readiness = initializationReadiness({ root, sourceRoot });
  assert.ok(readiness.gaps.some((gap) => gap.component === 'product' && !gap.repairable));
  assert.ok(readiness.gaps.some((gap) => gap.component === 'templates' && !gap.repairable));
  assert.throws(
    () => previewInitializationCompletion({ readiness, alignment: document.alignment, sourceRoot }),
    /unavailable original bytes|explicit owner decisions/,
  );
  assert.equal(fs.existsSync(path.join(root, template)), false);
});
