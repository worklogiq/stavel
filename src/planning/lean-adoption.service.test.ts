import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { renderArtifactTemplate } from '../artifact/artifact-rendering.service.js';
import { checkRepository } from '../checking/checking.service.js';
import { assetDelivery, validateAssetCatalog } from '../distribution/asset-delivery.service.js';
import { frameworkReferenceDiagnostics } from '../distribution/framework-references.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { assembleSkillExport } from '../export/assembly.service.js';
import type { AnswersDocument, AssetCatalog, FrameworkConfig } from '../framework.types.js';
import { augmentInitializationPlan } from '../initialization/initialization.service.js';
import { initializationReadiness } from '../initialization/readiness.service.js';
import { missingPinnedAssets } from '../initialization/restoration.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { configurationForAnswers } from './configuration.mapper.js';
import { createPlan } from './planning.service.js';
import { repositoryDeliveryLinks } from './delivery-links.service.js';

const sourceRoot = process.cwd();
function fixture(t: test.TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-lean-adoption-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const answers: AnswersDocument = {
    useDefaults: true,
    alignment: { confirmed: true, instruction: 'user:fixture:lean-adoption' },
    answers: {
      'project.name': 'Lean fixture',
      'project.owner': 'maintainer',
      'project.intent': 'Provide a tested library.',
      'source.languages': ['typescript'],
      'verification.commands': 'npm test',
      'product.audience': 'Library developers',
      'product.scope': 'One library.',
      'product.outcomes': 'A useful tested API.',
      'data.ownership':
        'No application persistence; only repository configuration and historical evidence.',
    },
    configuration: { schemaVersion: 1, workflow: { gitProtection: { enabled: false } } },
  };
  return { root, answers };
}
function initialize(f: ReturnType<typeof fixture>) {
  const before = fs.readdirSync(f.root);
  const base = createPlan({
    root: f.root,
    sourceRoot,
    name: 'Lean fixture',
    answers: f.answers,
    track: 'greenfield',
  });
  const config = configurationForAnswers(
    locateDistribution(sourceRoot).config,
    f.answers,
    base.decisions,
  );
  const plan = augmentInitializationPlan(base, { config, answers: f.answers, sourceRoot });
  applyPlan(plan, { dryRun: true });
  assert.deepEqual(fs.readdirSync(f.root), before);
  applyPlan(plan);
  return { plan, config };
}

test('destination classifier validates schema2 and preserves schema1 repository behavior', () => {
  const catalog: AssetCatalog = {
    product: 'stavel',
    schemaVersion: 1,
    assets: [
      { source: 'docs/manual.guide.md', target: 'docs/manual.guide.md', role: 'documentation' },
    ],
  };
  assert.equal(
    assetDelivery(catalog, catalog.assets[0], 'repository', { schemaVersion: 1 })?.path,
    'docs/manual.guide.md',
  );
  const actual = locateDistribution(sourceRoot).catalog;
  validateAssetCatalog(actual);
  const broken = structuredClone(actual);
  broken.assets[0].deliveries![0].ownership = 'managed';
  assert.throws(() => validateAssetCatalog(broken), /ownership/);
  const manual = actual.assets.find((a) => a.source === 'docs/internal/dev/bootstrap.guide.md')!;
  assert.equal(
    assetDelivery(actual, manual, 'repository', {
      schemaVersion: 1,
      documentation: { delivery: 'lean' },
    }),
    undefined,
  );
  assert.equal(assetDelivery(actual, manual, 'skill')?.ownership, 'distribution');
  assert.equal(
    assetDelivery(actual, manual, 'repository', { schemaVersion: 1 })?.selection,
    'legacy',
  );
  const distribution = locateDistribution(sourceRoot);
  assert.deepEqual(
    frameworkReferenceDiagnostics(
      distribution,
      'local.md',
      '[Guide](stavel://framework/docs/internal/dev/bootstrap.guide.md)',
    ),
    [],
  );
  for (const reference of [
    'stavel://framework/../outside.md',
    'stavel://framework/docs/not-registered.guide.md',
    'stavel://framework/docs/internal/dev/bootstrap.guide.md#missing-section',
  ])
    assert.equal(
      frameworkReferenceDiagnostics(distribution, 'local.md', `[bad](${reference})`).length,
      1,
    );
});

test('offline package references preserve definitions, escaping and fragments', (t) => {
  const f = fixture(t);
  const source = 'docs/internal/dev/a b.guide.md';
  fs.mkdirSync(path.join(f.root, 'docs/internal/dev'), { recursive: true });
  fs.writeFileSync(path.join(f.root, source), '# Valid heading\n');
  const distribution = {
    ...locateDistribution(sourceRoot),
    root: f.root,
    catalog: {
      product: 'stavel' as const,
      schemaVersion: 1,
      assets: [{ source, target: source, role: 'documentation' }],
    },
  };
  const input =
    '[Guide][ref]\n\n[ref]: <../dev/a%20b.guide.md#valid-heading>\n\n[Inline](<../dev/a%20b.guide.md#valid-heading>)\n';
  const output = repositoryDeliveryLinks(
    input,
    'docs/internal/process/local.policy.md',
    'handbook/process/local.policy.md',
    {},
  );
  assert.match(
    output,
    /\[ref\]: <stavel:\/\/framework\/docs\/internal\/dev\/a%20b.guide.md#valid-heading>/,
  );
  assert.match(output, /\[Guide\]\[ref\]/);
  assert.deepEqual(frameworkReferenceDiagnostics(distribution, 'local.md', output), []);
  assert.equal(
    frameworkReferenceDiagnostics(distribution, 'local.md', output.replaceAll('a%20b', 'A%20b'))
      .length > 0,
    true,
  );
});

test('lean init creates local authority and ten core templates without native tracking', async (t) => {
  const f = fixture(t);
  initialize(f);
  for (const name of [
    'docs/internal/dev/bootstrap.guide.md',
    'docs/internal/process/prompts/strict.prompt.md',
    'config/default.profile.json',
    'examples/README.md',
    'docs/internal/work-index.json',
  ])
    assert.equal(fs.existsSync(path.join(f.root, name)), false, name);
  const manifest = JSON.parse(fs.readFileSync(path.join(f.root, '.stavel.json'), 'utf8'));
  assert.equal(manifest.format, 3);
  assert.equal(Object.keys(manifest.repository_templates).length, 10);
  assert.ok(manifest.repository_templates['docs/internal/templates/execution/defect.md']);
  assert.equal(fs.existsSync(path.join(f.root, 'docs/internal/dev/defects')), false);
  assert.equal(manifest.files['docs/internal/templates/design/design.md'], undefined);
  assert.equal(initializationReadiness({ root: f.root, sourceRoot }).state, 'ready');
  const checked = await checkRepository({ root: f.root, sourceRoot });
  assert.equal(checked.ok, true, JSON.stringify(checked.diagnostics));
  const policy = 'docs/internal/process/development-constitution.md';
  const originalPolicy = fs.readFileSync(path.join(f.root, policy));
  fs.unlinkSync(path.join(f.root, policy));
  const restored = missingPinnedAssets({ root: f.root, sourceRoot });
  assert(
    restored.get(policy)?.equals(originalPolicy),
    'restoration reproduces exact local policy references, not package links',
  );
  fs.writeFileSync(path.join(f.root, policy), originalPolicy);
  const index = 'docs/internal/index.md';
  const indexBytes = fs.readFileSync(path.join(f.root, index));
  fs.unlinkSync(path.join(f.root, index));
  assert(missingPinnedAssets({ root: f.root, sourceRoot }).get(index)?.equals(indexBytes));
  fs.writeFileSync(path.join(f.root, index), indexBytes);
  const again = createPlan({
    root: f.root,
    sourceRoot,
    name: 'Lean fixture',
    answers: f.answers,
    track: 'greenfield',
  });
  assert.equal(
    again.operations.some(
      (o) => o.path.includes('bootstrap.guide') || o.path.includes('work-index'),
    ),
    false,
  );
});

test('repair never reconstructs an unowned customized index or resurrects retired guides', (t) => {
  const f = fixture(t);
  const index = 'docs/internal/index.md';
  fs.mkdirSync(path.dirname(path.join(f.root, index)), { recursive: true });
  fs.writeFileSync(path.join(f.root, index), '# Team-owned navigation\n');
  initialize(f);
  fs.unlinkSync(path.join(f.root, index));
  assert.equal(missingPinnedAssets({ root: f.root, sourceRoot }).has(index), false);
  assert.equal(fs.existsSync(path.join(f.root, 'docs/internal/dev/bootstrap.guide.md')), false);
});

test('selected templates are customizable seeds; unselected templates remain offline', (t) => {
  const f = fixture(t);
  f.answers.configuration!.documentation = {
    selectedTemplates: ['docs/internal/templates/design/accessibility-plan.template.md'],
  };
  const { config } = initialize(f);
  const name = 'docs/internal/templates/design/design.md';
  const file = path.join(f.root, name);
  const original = fs.readFileSync(file, 'utf8');
  fs.writeFileSync(
    file,
    original + '\n## Local engineering requirement\n\nPreserve bounded resource use.\n',
  );
  const artifact = renderArtifactTemplate({
    root: f.root,
    sourceRoot,
    config,
    artifactId: 'artifact.design',
    destination: 'docs/internal/architecture/example.design.md',
    facts: { title: 'Example', owner: 'maintainer' },
    alignment: f.answers.alignment,
  });
  assert.match(artifact.content, /Preserve bounded resource use/);
  const repeat = createPlan({
    root: f.root,
    sourceRoot,
    name: 'Lean fixture',
    answers: f.answers,
    track: 'greenfield',
  });
  assert.equal(
    repeat.operations.some((o) => o.path === name),
    false,
  );
  assert.equal(
    fs.existsSync(path.join(f.root, 'docs/internal/templates/design/accessibility-plan.md')),
    true,
  );
  const exported = assembleSkillExport({ sourceRoot });
  for (const name of [
    'docs/internal/dev/bootstrap.guide.md',
    'docs/internal/templates/design/observability-plan.template.md',
  ])
    assert(exported.files.has(`assets/framework/${name}`));
  const invalid = fixture(t);
  invalid.answers.configuration!.documentation = { selectedTemplates: ['missing-template'] };
  assert.throws(() => initialize(invalid), /unknown or unavailable/);
});

test('lean migration preserves customizations and historical sources while retiring unused assets', async (t) => {
  const f = fixture(t);
  const legacy = JSON.parse(
    fs.readFileSync('.stavel-config/baseline.profile.json', 'utf8'),
  ) as FrameworkConfig;
  legacy.documentation!.delivery = 'legacy';
  legacy.documentation!.naming = { shape: 'typed', identifierCase: 'kebab' };
  legacy.documentation!.kinds = [
    ...new Set([
      ...(legacy.documentation!.kinds ?? []),
      'integration.contract',
      'canvas.design',
      'high-level.design',
      'public-docs.design',
      'example',
    ]),
  ];
  f.answers.answers['documentation.naming.style'] = 'typed';
  legacy.workflow = {
    ...legacy.workflow,
    gitProtection: { enabled: false },
    work: { registryFile: 'docs/internal/work-index.json' },
  };
  f.answers.configuration = legacy;
  const base = createPlan({
    root: f.root,
    sourceRoot,
    name: 'Lean fixture',
    answers: f.answers,
    track: 'existing',
    mode: 'adopt',
  });
  applyPlan(base);
  const manual = 'config/profiles/frontend.example.json';
  const customized = 'docs/internal/dev/research.guide.md';
  fs.appendFileSync(path.join(f.root, customized), '\nCustom research requirements.\n');
  const pinned = 'docs/internal/dev/existing-system.guide.md';
  fs.writeFileSync(path.join(f.root, 'historical-proof.json'), JSON.stringify({ source: pinned }));
  const embeddedSource = 'docs/internal/dev/configuration.contract.md';
  const embeddedPath = 'docs/internal/retained-proof.execution-slice.md';
  const embedded =
    '# Retained proof\n\n<!-- mdcomposer:meta\ntitle: Retained proof\nkind: execution-slice\n' +
    'state: draft\naudience: internal\nowner: maintainer\nupdated: 2026-12-06\n-->\n\n<!-- stavel:execution\n' +
    JSON.stringify({
      evidence: [embeddedSource],
      sourceHashes: { [embeddedSource]: '0'.repeat(64) },
    }) +
    '\n-->\n';
  fs.writeFileSync(path.join(f.root, embeddedPath), embedded);
  const template = 'docs/internal/templates/design/design.template.md';
  fs.appendFileSync(path.join(f.root, template), '\nLocal design conventions.\n');
  const templateBytes = fs.readFileSync(path.join(f.root, template));
  f.answers.configuration = { schemaVersion: 1, documentation: { delivery: 'lean' } };
  assert.throws(
    () =>
      createPlan({
        root: f.root,
        sourceRoot,
        name: 'Lean fixture',
        answers: f.answers,
        track: 'existing',
        mode: 'adopt',
      }),
    /explicit aligned migrate/,
  );
  const migration = createPlan({
    root: f.root,
    sourceRoot,
    name: 'Lean fixture',
    answers: f.answers,
    track: 'existing',
    mode: 'migrate',
  });
  assert(migration.operations.some((o) => o.path === manual && o.kind === 'delete'));
  assert.equal(
    migration.operations.some((o) => o.path === customized && o.kind === 'delete'),
    false,
  );
  applyPlan(migration, { dryRun: true });
  assert(fs.existsSync(path.join(f.root, manual)));
  applyPlan(migration);
  assert.equal(fs.existsSync(path.join(f.root, manual)), false);
  assert(
    fs.existsSync(path.join(f.root, pinned)),
    'historical structured source remains available',
  );
  assert(fs.readFileSync(path.join(f.root, template)).equals(templateBytes));
  assert(
    fs.existsSync(path.join(f.root, embeddedSource)),
    'embedded execution evidence source remains available',
  );
  assert.equal(fs.readFileSync(path.join(f.root, embeddedPath), 'utf8'), embedded);
  const manifest = JSON.parse(fs.readFileSync(path.join(f.root, '.stavel.json'), 'utf8'));
  assert.equal(manifest.files[manual], undefined);
  assert.equal(manifest.files[customized], undefined);
  assert.equal(manifest.retired_assets[customized].retained, true);
  const repeat = createPlan({
    root: f.root,
    sourceRoot,
    name: 'Lean fixture',
    answers: f.answers,
    track: 'existing',
    mode: 'migrate',
  });
  assert.equal(
    repeat.operations.some((o) => o.path === manual),
    false,
  );
  const checked = await checkRepository({ root: f.root, sourceRoot });
  assert.equal(checked.ok, true, JSON.stringify(checked.diagnostics));
});
