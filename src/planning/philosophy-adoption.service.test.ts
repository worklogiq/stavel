import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import type { AnswersDocument } from '../framework.types.js';
import { applyPlan, resumeMigration, rollbackMigration } from '../migration/migration.service.js';
import {
  philosophyPlanningFixture,
  philosophyTemplate,
  writePhilosophyFile,
} from '../philosophies/philosophy-planning.fixture.js';
import { inspectPhilosophyStatus } from '../philosophies/philosophy-status.service.js';
import { PhilosophyReviewRequired } from '../philosophies/philosophy-review.service.js';
import { missingPinnedAssets } from '../initialization/restoration.service.js';
import { planPhilosophyPack } from '../philosophies/philosophy-planning.service.js';
import { requiredPhilosophyPlan } from '../philosophies/philosophy-planning.fixture.js';
import { augmentInitializationPlan } from '../initialization/initialization.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { plannedRepositoryConfiguration } from '../configuration/configuration-serialization.service.js';
import { createPlan } from './planning.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';

const answers = (): AnswersDocument => ({
  useDefaults: true,
  alignment: { confirmed: true, instruction: 'user:fixture:aligned-shared-reference-init' },
  answers: {
    'project.name': 'Pack adopter',
    'project.owner': 'maintainer',
    'project.intent': 'Build a tested library with selected engineering policy.',
    'source.languages': ['typescript'],
    'documentation.naming.style': 'typed',
    'verification.commands': 'npm test',
    'product.audience': 'Library developers',
    'product.scope': 'One library',
    'product.outcomes': 'A coherent local policy authority',
    'data.ownership': 'Repository metadata only',
  },
  configuration: {
    schemaVersion: 1,
    documentation: { naming: { shape: 'typed', identifierCase: 'kebab' } },
    workflow: { gitProtection: { enabled: false } },
  },
});

function options(fixture: ReturnType<typeof philosophyPlanningFixture>) {
  const { root, mode, ...philosophyPack } = fixture.options();
  philosophyPack.selections[0].template =
    philosophyTemplate + '\n[Pending local profile](../dev/project-profile.overview.md)\n';
  return {
    root,
    name: 'Pack adopter',
    sourceRoot: process.cwd(),
    track: 'greenfield' as const,
    configurationHome: 'directory' as const,
    answers: answers(),
    philosophyPack,
  };
}

test('init repository plan composes pending policy and pack before one checked offline apply', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const selected = options(fixture);
  const plan = createPlan(selected);
  const paths = plan.operations.map((operation) => operation.path);
  assert.ok(paths.includes('.stavel-config/stavel.config.json'));
  assert.ok(paths.includes('.stavel-config/philosophies.lock.json'));
  assert.ok(paths.includes(fixture.target));
  assert.ok(paths.includes('docs/internal/philosophies/architecture.philosophy.md'));
  assert.ok(paths.includes('docs/internal/philosophies/cli-tools.philosophy.md'));
  assert.equal(plan.inputs['docs/internal/dev/project-profile.overview.md'], null);
  assert.ok(plan.sourceInventories?.length);
  applyPlan(plan, { dryRun: true });
  assert.deepEqual(fs.readdirSync(fixture.root), []);
  fs.renameSync(fixture.packRoot, fixture.packRoot + '-unavailable');
  const applied = applyPlan(plan);
  assert.equal(inspectPhilosophyStatus({ root: fixture.root }).state, 'intact');
  const manifest = JSON.parse(fs.readFileSync(path.join(fixture.root, '.stavel.json'), 'utf8'));
  assert.equal(fixture.target in manifest.files, false);
  assert.equal('.stavel-config/philosophies.lock.json' in manifest.files, false);
  assert.equal(
    Object.keys(manifest.files).some((name) => name.startsWith('tools/vendor/philosophies/')),
    false,
  );
  const target = fs.readFileSync(path.join(fixture.root, fixture.target), 'utf8');
  assert.match(target, /\[Pending local profile\]/);
  assert.match(target, /# Design/);
  assert.equal(
    resumeMigration({ root: fixture.root, journal: applied.journal! }).state,
    'complete',
  );
  assert.equal(
    rollbackMigration({ root: fixture.root, journal: applied.journal! }).state,
    'rolled-back',
  );
  assert.equal(fs.existsSync(path.join(fixture.root, fixture.target)), false);
});

test('init seals inherited profile policy before generation and preserves local overrides', (t) => {
  const fixture = philosophyPlanningFixture(t);
  fixture.manifest.profiles = [
    {
      id: 'library',
      configuration: {
        schemaVersion: 1,
        rules: { encoding: { enabled: false } },
        source: { roots: ['library'] },
      },
    },
  ];
  fixture.advance('1.1.0');
  const selected = {
    ...options(fixture),
    philosophyPack: { ...options(fixture).philosophyPack, profiles: ['library'] },
  };
  selected.answers.configuration!.source = { roots: ['selected'] };
  const plan = createPlan(selected);
  const paths = plan.operations.map((operation) => operation.path);
  assert.equal(
    paths.filter((name) => name === '.stavel-config/philosophies.config.json').length,
    1,
  );
  assert.equal(paths.filter((name) => name === '.stavel-config/philosophies.lock.json').length, 1);
  applyPlan(plan, { dryRun: true });
  assert.deepEqual(fs.readdirSync(fixture.root), []);
  applyPlan(plan);
  const effective = resolveRepositoryConfiguration({
    root: fixture.root,
    packagedBaseline: locateDistribution().config,
  });
  assert.equal(effective.config.rules?.encoding.enabled, false);
  assert.deepEqual(effective.config.source?.roots, ['selected']);
  assert.deepEqual(effective.config.philosophies?.packs[0].profiles, ['library']);
  assert.equal(inspectPhilosophyStatus({ root: fixture.root }).state, 'intact');
  const tooling = JSON.parse(
    fs.readFileSync(path.join(fixture.root, '.stavel-config/tooling.config.json'), 'utf8'),
  );
  assert.equal(
    tooling.rules?.encoding,
    undefined,
    'inherited profile settings must not become local overrides',
  );
  fixture.manifest.profiles[0].configuration.rules!.encoding.enabled = true;
  fixture.advance('1.2.0');
  const update = { ...fixture.options('update'), profiles: ['library'] };
  const review = planPhilosophyPack(update);
  assert.equal(review.state, 'review-required');
  if (review.state !== 'review-required') return;
  applyPlan(
    requiredPhilosophyPlan(
      planPhilosophyPack({
        ...update,
        semanticReviews: review.proposals.map((item) => ({
          id: item.id,
          target: item.target,
          sha256: item.reviewSha256,
          source: 'test:reviewed-profile-update-after-init',
        })),
      }),
    ),
  );
  assert.equal(
    resolveRepositoryConfiguration({
      root: fixture.root,
      packagedBaseline: locateDistribution().config,
    }).config.rules?.encoding.enabled,
    true,
  );
});

test('private pack adoption scopes the framework license and preserves independent ownership notices', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const rootLicense = Buffer.from('Generic consumer proprietary license. All rights reserved.\r\n');
  const notice = Buffer.from('Generic inherited material retains its separate ownership.\r\n');
  writePhilosophyFile(fixture.root, 'LICENSE', rootLicense);
  writePhilosophyFile(fixture.root, 'NOTICE', notice);
  const packManifest = fs.readFileSync(path.join(fixture.packRoot, 'philosophy-pack.json'));
  const inheritedSource = fs.readFileSync(path.join(fixture.packRoot, 'design.md'));
  applyPlan(createPlan(options(fixture)));
  const license = fs.readFileSync(path.join(fixture.root, 'docs/internal/LICENSE'));
  assert.ok(license.toString('utf8').startsWith('Stavel framework license notice\n\n'));
  assert.match(license.toString('utf8'), /Installed-file tracking does not establish ownership/);
  const frameworkLicense = fs.readFileSync(path.join(process.cwd(), 'LICENSE'));
  assert.ok(license.subarray(license.length - frameworkLicense.length).equals(frameworkLicense));
  assert.deepEqual(fs.readFileSync(path.join(fixture.root, 'LICENSE')), rootLicense);
  assert.deepEqual(fs.readFileSync(path.join(fixture.root, 'NOTICE')), notice);
  assert.deepEqual(
    fs.readFileSync(path.join(fixture.packRoot, 'philosophy-pack.json')),
    packManifest,
  );
  assert.deepEqual(fs.readFileSync(path.join(fixture.packRoot, 'design.md')), inheritedSource);
  const manifest = JSON.parse(fs.readFileSync(path.join(fixture.root, '.stavel.json'), 'utf8'));
  assert.equal(fixture.target in manifest.files, false);
  assert.equal('LICENSE' in manifest.files, false);
  assert.equal('NOTICE' in manifest.files, false);
  assert.equal(inspectPhilosophyStatus({ root: fixture.root }).state, 'intact');
});

test('existing policy replacement in init requires exact semantic proof and refuses stale proof', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const selected = options(fixture);
  writePhilosophyFile(
    fixture.root,
    fixture.target,
    '# Accepted local policy\n\nKeep my decisions.\n',
  );
  let proposal;
  try {
    createPlan(selected);
    assert.fail('expected concrete semantic review');
  } catch (error) {
    assert.ok(error instanceof PhilosophyReviewRequired);
    proposal = error.proposals[0];
  }
  assert.equal(fs.existsSync(path.join(fixture.root, '.stavel-config')), false);
  selected.philosophyPack.semanticReviews = [
    {
      id: proposal.id,
      target: proposal.target,
      sha256: proposal.reviewSha256,
      source: 'test:reviewed-complete-reconciliation',
    },
  ];
  const plan = createPlan(selected);
  assert.equal(plan.execution?.kind, 'agent-assisted');
  selected.answers.configuration!.documentation = { metadata: { requiredFields: [] } };
  assert.throws(() => createPlan(selected), PhilosophyReviewRequired);
  assert.equal(
    fs.readFileSync(path.join(fixture.root, fixture.target), 'utf8'),
    '# Accepted local policy\n\nKeep my decisions.\n',
  );
});

test('repeat planning preserves pack authority and never restores generic bytes over a missing managed target', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const selected = options(fixture);
  applyPlan(createPlan(selected));
  const before = fs.readFileSync(path.join(fixture.root, fixture.target));
  const repeat = createPlan({ ...selected, mode: 'migrate', philosophyPack: undefined });
  assert.equal(
    repeat.operations.some((operation) => operation.path === fixture.target),
    false,
  );
  assert.equal(
    repeat.operations.some((operation) => operation.path.endsWith('/architecture.philosophy.md')),
    false,
  );
  assert.deepEqual(fs.readFileSync(path.join(fixture.root, fixture.target)), before);
  const manifestPath = path.join(fixture.root, '.stavel.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.files[fixture.target] = 'a'.repeat(64);
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  fs.unlinkSync(path.join(fixture.root, fixture.target));
  assert.equal(missingPinnedAssets({ root: fixture.root }).has(fixture.target), false);
  assert.equal(inspectPhilosophyStatus({ root: fixture.root }).state, 'modified');
});

test('whole init plan refuses stale pending profile preimages without writing pack or configuration', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const plan = createPlan(options(fixture));
  writePhilosophyFile(
    fixture.root,
    'docs/internal/dev/project-profile.overview.md',
    '# Concurrent profile\n',
  );
  assert.throws(() => applyPlan(plan), /stale|changed|precondition/i);
  assert.equal(fs.existsSync(path.join(fixture.root, '.stavel-config')), false);
  assert.equal(fs.existsSync(path.join(fixture.root, fixture.target)), false);
});

test('init refuses a canonical pack target reserved for agent instruction routing', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const selected = options(fixture);
  selected.philosophyPack.selections[0] = {
    id: 'design',
    target: 'AGENTS.md',
    template: philosophyTemplate,
  };
  assert.throws(() => createPlan(selected), /reserved|collision/i);
  assert.deepEqual(fs.readdirSync(fixture.root), []);
});

test('migration to a pack never silently retires existing framework philosophy subjects', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const selected = options(fixture);
  applyPlan(createPlan({ ...selected, philosophyPack: undefined }));
  const directory = path.join(fixture.root, 'docs/internal/philosophies');
  const names = fs.readdirSync(directory).filter((name) => name.endsWith('.philosophy.md'));
  assert.ok(names.length > 1);
  const before = Object.fromEntries(
    names.map((name) => [name, fs.readFileSync(path.join(directory, name), 'utf8')]),
  );
  const migration = createPlan({ ...selected, mode: 'migrate' });
  assert.equal(
    migration.operations.some(
      (operation) =>
        operation.kind === 'delete' && operation.path.startsWith('docs/internal/philosophies/'),
    ),
    false,
  );
  assert.deepEqual(
    Object.fromEntries(
      names.map((name) => [name, fs.readFileSync(path.join(directory, name), 'utf8')]),
    ),
    before,
  );
});

test('init without a new pack request cannot restore any missing previously locked destination', (t) => {
  for (const target of ['AGENTS.md', 'docs/internal/process/development-constitution.policy.md']) {
    const fixture = philosophyPlanningFixture(t);
    const selected = options(fixture);
    const request = fixture.options();
    request.selections[0] = { id: 'design', target, template: philosophyTemplate };
    applyPlan(requiredPhilosophyPlan(planPhilosophyPack(request)));
    fs.unlinkSync(path.join(fixture.root, target));
    assert.throws(
      () => createPlan({ ...selected, philosophyPack: undefined }),
      /pack-owned|reserved initialization/i,
    );
    assert.equal(fs.existsSync(path.join(fixture.root, target)), false);
    assert.equal(fs.existsSync(path.join(fixture.root, '.stavel.json')), false);
  }
});

test('product augmentation cannot recreate a missing locked canonical owner outside philosophy directories', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const selected = options(fixture);
  const request = fixture.options();
  const target = 'docs/internal/product/product.overview.md';
  request.selections[0] = { id: 'design', target, template: philosophyTemplate };
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(request)));
  fs.unlinkSync(path.join(fixture.root, target));
  const plan = createPlan({ ...selected, philosophyPack: undefined });
  const config = plannedRepositoryConfiguration(plan, locateDistribution().config);
  assert.throws(
    () =>
      augmentInitializationPlan(plan, {
        config,
        answers: selected.answers,
        sourceRoot: process.cwd(),
      }),
    /pack-owned/i,
  );
  assert.equal(fs.existsSync(path.join(fixture.root, target)), false);
});

test('retired or empty pack policy preserves authored guidance and independent bundled coverage', (t) => {
  for (const authority of ['retired-lock', 'empty-policy'] as const) {
    const fixture = philosophyPlanningFixture(t);
    const selected = options(fixture);
    const local = philosophyTemplate.replace(
      '<!-- stavel:philosophy-source -->',
      '# Retained local policy\n\nThe accepted inherited and authored obligations remain binding.',
    );
    writePhilosophyFile(fixture.root, fixture.target, local);
    if (authority === 'retired-lock')
      writePhilosophyFile(
        fixture.root,
        '.stavel-config/philosophies.lock.json',
        JSON.stringify({ schemaVersion: 1, packs: [] }),
      );
    else selected.answers.configuration!.philosophies = { packs: [] };
    const plan = createPlan({ ...selected, philosophyPack: undefined });
    assert.ok(
      plan.operations.some((operation) => operation.path.endsWith('/cli-tools.philosophy.md')),
    );
    assert.ok(!plan.operations.some((operation) => operation.path === fixture.target));
    applyPlan(plan);
    assert.equal(fs.readFileSync(path.join(fixture.root, fixture.target), 'utf8'), local);
    const subjects = fs
      .readdirSync(path.join(fixture.root, 'docs/internal/philosophies'))
      .filter((name) => name.endsWith('.philosophy.md'));
    assert.ok(subjects.includes(path.basename(fixture.target)));
    assert.ok(subjects.includes('cli-tools.philosophy.md'));
    const manifest = JSON.parse(fs.readFileSync(path.join(fixture.root, '.stavel.json'), 'utf8'));
    assert.equal(fixture.target in manifest.files, false);
  }
});

test('compound init requires independent typed pack authorization and refuses downgrade injection', (t) => {
  const f = philosophyPlanningFixture(t);
  const selected = options(f);
  const pack = selected.philosophyPack;
  for (const extra of [
    { alignment: { confirmed: 'false', instruction: 'fixture' } },
    { allowDowngrade: true },
  ]) {
    const philosophyPack = { ...pack, ...extra } as typeof pack;
    assert.throws(() => createPlan({ ...selected, philosophyPack }), /alignment|downgrade/);
  }
  assert.deepEqual(fs.readdirSync(f.root), []);
});
