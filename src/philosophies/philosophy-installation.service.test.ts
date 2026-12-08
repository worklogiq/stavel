import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { repositoryFrameworkLicense } from '../distribution/license-provenance.service.js';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import { applyPlan, resumeMigration, rollbackMigration } from '../migration/migration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import {
  philosophyPlanningFixture,
  requiredPhilosophyPlan,
  writePhilosophyFile,
} from './philosophy-planning.fixture.js';
import {
  planPhilosophyPack,
  preparePhilosophyPackInContext,
} from './philosophy-planning.service.js';
import { readPhilosophyLock, philosophyLockPath } from './philosophy-lock.service.js';
import {
  installedFixture,
  reviewed,
  licenseName,
  sourceLicense,
} from './philosophy-installation.fixture.js';

test('standalone adoption releases only accepted ownership and qualifies known raw framework notice', (t) => {
  const fixture = installedFixture(t);
  const manifestBefore = fs.readFileSync(path.join(fixture.root, '.stavel.json'));
  const plan = reviewed(fixture.options);
  assert.equal(plan.profileVersion, 'default@1');
  applyPlan(plan);
  const actual = JSON.parse(fs.readFileSync(path.join(fixture.root, '.stavel.json'), 'utf8'));
  const expected = structuredClone(fixture.manifest);
  for (const selection of fixture.options.selections) delete expected.files[selection.target];
  expected.files[licenseName] = digest(repositoryFrameworkLicense(sourceLicense()));
  assert.deepEqual(actual, expected);
  assert.equal(plan.inputs['.stavel.json'], digest(manifestBefore));
  assert.equal(plan.inputs[licenseName], digest(sourceLicense()));
  assert.deepEqual(
    fs.readFileSync(path.join(fixture.root, licenseName)),
    repositoryFrameworkLicense(sourceLicense()),
  );
  assert.deepEqual(
    fs.readFileSync(path.join(fixture.root, 'stavel.config.json')),
    fixture.baseline,
  );
  assert.equal(
    fs.readFileSync(path.join(fixture.root, 'NOTICE'), 'utf8'),
    'Generic private fixture ownership.\n',
  );
});

test('unadopted roots bind absence without creating a manifest, license or governance', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const plan = requiredPhilosophyPlan(planPhilosophyPack(fixture.options()));
  assert.equal(plan.inputs['.stavel.json'], null);
  assert.equal(
    plan.operations.some((op) => op.path === '.stavel.json' || op.path.endsWith('/LICENSE')),
    false,
  );
  writePhilosophyFile(
    fixture.root,
    '.stavel.json',
    jsonText({
      product: 'stavel',
      format: 2,
      framework_path: 'docs/framework',
      track: 'existing',
      entrypoint: 'AGENTS.md',
      files: {},
    }),
  );
  assert.throws(() => applyPlan(plan), /stale|changed/);
  assert.equal(fs.existsSync(path.join(fixture.root, fixture.target)), false);
  fs.unlinkSync(path.join(fixture.root, '.stavel.json'));
  applyPlan(plan);
  assert.equal(fs.existsSync(path.join(fixture.root, '.stavel.json')), false);
  assert.equal(fs.existsSync(path.join(fixture.root, 'AGENTS.md')), false);
  assert.equal(fs.existsSync(path.join(fixture.root, licenseName)), false);
});

test('custom, amended and historical notices retain bytes and their old tracking value', (t) => {
  for (const kind of ['custom', 'amended', 'historical', 'untracked-custom']) {
    const fixture = installedFixture(t);
    const bytes = Buffer.from(
      kind === 'amended'
        ? sourceLicense().toString() + '\nConsumer amendment.\n'
        : kind === 'historical'
          ? 'MIT License\nCopyright historical fixture\n'
          : 'Private fixture notice.\n',
    );
    writePhilosophyFile(fixture.root, licenseName, bytes);
    if (kind === 'untracked-custom') delete fixture.manifest.files[licenseName];
    writePhilosophyFile(fixture.root, '.stavel.json', jsonText(fixture.manifest));
    const before = fixture.manifest.files[licenseName];
    const plan = reviewed(fixture.options);
    assert.equal(
      plan.operations.some((op) => op.path === licenseName),
      false,
      kind,
    );
    applyPlan(plan);
    const manifest = JSON.parse(fs.readFileSync(path.join(fixture.root, '.stavel.json'), 'utf8'));
    assert.equal(manifest.files[licenseName], before, kind);
    assert.deepEqual(fs.readFileSync(path.join(fixture.root, licenseName)), bytes, kind);
  }
});

test('missing tracked and untracked or stale raw notices require provenance review without writes', (t) => {
  for (const kind of ['missing', 'untracked', 'stale']) {
    const fixture = installedFixture(t);
    if (kind === 'missing') fs.unlinkSync(path.join(fixture.root, licenseName));
    if (kind === 'untracked') delete fixture.manifest.files[licenseName];
    if (kind === 'stale') fixture.manifest.files[licenseName] = digest('other bytes');
    writePhilosophyFile(fixture.root, '.stavel.json', jsonText(fixture.manifest));
    const before = fs.readFileSync(path.join(fixture.root, '.stavel.json'));
    assert.throws(
      () => planPhilosophyPack(fixture.options),
      /license provenance review required/,
      kind,
    );
    assert.deepEqual(fs.readFileSync(path.join(fixture.root, '.stavel.json')), before, kind);
    assert.equal(fs.existsSync(path.join(fixture.root, philosophyLockPath)), false, kind);
  }
});

test('malformed installation records and unsafe index paths refuse before any pack effects', (t) => {
  for (const kind of ['json', 'product', 'entrypoints', 'index', 'escape', 'utf8']) {
    const fixture = installedFixture(t);
    const value: Record<string, unknown> = structuredClone(fixture.manifest);
    if (kind === 'product') value.product = 'other';
    if (kind === 'entrypoints') value.entrypoints = [];
    if (kind === 'index') value.entrypoints = { index: 17 };
    if (kind === 'escape') value.entrypoints = { index: '../outside/index.md' };
    const bytes =
      kind === 'json'
        ? Buffer.from('{')
        : kind === 'utf8'
          ? Buffer.concat([Buffer.from('{"x":"'), Buffer.from([0xff]), Buffer.from('"}')])
          : Buffer.from(jsonText(value));
    writePhilosophyFile(fixture.root, '.stavel.json', bytes);
    assert.throws(
      () => planPhilosophyPack(fixture.options),
      /manifest|entrypoint|relative|JSON/i,
      kind,
    );
    assert.deepEqual(fs.readFileSync(path.join(fixture.root, '.stavel.json')), bytes, kind);
    assert.equal(fs.existsSync(path.join(fixture.root, philosophyLockPath)), false, kind);
  }
});

test('ownership metadata refuses case, slash and NFC aliases rather than retaining stale claims', (t) => {
  for (const kind of ['case', 'duplicate', 'slash', 'nfc']) {
    const fixture = installedFixture(t);
    const files = fixture.manifest.files;
    if (kind === 'nfc') {
      files['docs/café.md'] = digest('one');
      files['docs/cafe\u0301.md'] = digest('two');
    } else {
      const name =
        kind === 'slash' ? fixture.target.replaceAll('/', '\\') : fixture.target.toUpperCase();
      files[name] = files[fixture.target];
      if (kind !== 'duplicate') delete files[fixture.target];
    }
    writePhilosophyFile(fixture.root, '.stavel.json', jsonText(fixture.manifest));
    assert.throws(
      () => planPhilosophyPack(fixture.options),
      /ambiguous installed ownership metadata/,
      kind,
    );
    assert.equal(fs.existsSync(path.join(fixture.root, philosophyLockPath)), false, kind);
  }
});

test('stale installed manifest and license preimages prevent checked apply without policy writes', (t) => {
  for (const kind of ['manifest', 'license']) {
    const fixture = installedFixture(t);
    const plan = reviewed(fixture.options);
    const policies = fixture.options.selections.map((s) =>
      fs.readFileSync(path.join(fixture.root, s.target)),
    );
    if (kind === 'manifest')
      writePhilosophyFile(
        fixture.root,
        '.stavel.json',
        jsonText({ ...fixture.manifest, newValue: 'concurrent' }),
      );
    else writePhilosophyFile(fixture.root, licenseName, 'Concurrent authored notice.\n');
    assert.throws(() => applyPlan(plan), /stale|changed/, kind);
    for (const [i, s] of fixture.options.selections.entries())
      assert.deepEqual(fs.readFileSync(path.join(fixture.root, s.target)), policies[i], kind);
    assert.equal(fs.existsSync(path.join(fixture.root, philosophyLockPath)), false, kind);
  }
});

test('every semantic proof binds the complete installation and notice transition', (t) => {
  for (const kind of ['manifest', 'license']) {
    const fixture = installedFixture(t);
    const first = planPhilosophyPack(fixture.options);
    assert.equal(first.state, 'review-required');
    if (first.state !== 'review-required') throw Error('Expected proposals');
    const approved = {
      ...fixture.options,
      semanticReviews: first.proposals.map((p) => ({
        id: p.id,
        target: p.target,
        sha256: p.reviewSha256,
        source: 'test:previous exact fixture proposals',
      })),
    };
    if (kind === 'manifest')
      writePhilosophyFile(
        fixture.root,
        '.stavel.json',
        jsonText({ ...fixture.manifest, newValue: 'different transition' }),
      );
    else
      writePhilosophyFile(
        fixture.root,
        licenseName,
        'Custom notice requiring separate provenance.\n',
      );
    const next = planPhilosophyPack(approved);
    assert.equal(next.state, 'review-required', kind);
    if (next.state !== 'review-required') throw Error('Expected renewed proposals');
    assert.equal(next.proposals.length, 2, kind);
    for (const p of next.proposals)
      assert.notEqual(
        p.reviewSha256,
        first.proposals.find((old) => old.id === p.id)!.reviewSha256,
        kind,
      );
    assert.equal(fs.existsSync(path.join(fixture.root, philosophyLockPath)), false, kind);
  }
});

test('version updates release exact old and new same-pack paths and preserve unrelated claims', (t) => {
  const fixture = installedFixture(t);
  applyPlan(reviewed(fixture.options));
  const previous = readPhilosophyLock(fixture.root).packs[0];
  fixture.advance('2.0.0', '# Design\n\nUpdated generic policy.\n');
  const nextManifestHash = digest(
    fs.readFileSync(path.join(fixture.packRoot, 'philosophy-pack.json')),
  );
  const nextCache = `tools/vendor/philosophies/${fixture.packManifest.id}/${nextManifestHash}`;
  const record = JSON.parse(fs.readFileSync(path.join(fixture.root, '.stavel.json'), 'utf8'));
  const released = [
    ...fixture.options.selections.map((s) => s.target),
    philosophyLockPath,
    ...[previous.cachePath, nextCache].flatMap((cache) =>
      ['philosophy-pack.json', 'design.md', 'support.md', 'testing.md'].map((p) => `${cache}/${p}`),
    ),
  ];
  for (const p of released) record.files[p] = digest('old full-file claim');
  const unrelated = [
    `${previous.cachePath}/not-declared.md`,
    `${nextCache}-sibling/design.md`,
    'tools/vendor/philosophies/other.pack/hash/design.md',
  ];
  for (const p of unrelated) record.files[p] = digest('preserve unrelated ownership');
  writePhilosophyFile(fixture.root, '.stavel.json', jsonText(record));
  const options = {
    ...fixture.optionsFor(),
    mode: 'update' as const,
    selections: fixture.options.selections,
  };
  const plan = requiredPhilosophyPlan(planPhilosophyPack(options));
  applyPlan(plan);
  const actual = JSON.parse(fs.readFileSync(path.join(fixture.root, '.stavel.json'), 'utf8'));
  const expected = structuredClone(record);
  for (const p of released) delete expected.files[p];
  assert.deepEqual(actual, expected);
  const before = fs.statSync(path.join(fixture.root, '.stavel.json')).mtimeMs;
  const repeated = requiredPhilosophyPlan(planPhilosophyPack(options));
  assert.equal(repeated.operations.length, 0);
  applyPlan(repeated);
  assert.equal(fs.statSync(path.join(fixture.root, '.stavel.json')).mtimeMs, before);
});

test('full retirement relinquishes stale same-pack ownership while retaining ordinary local documents', (t) => {
  const fixture = installedFixture(t);
  applyPlan(reviewed(fixture.options));
  const previous = readPhilosophyLock(fixture.root).packs[0];
  const record = JSON.parse(fs.readFileSync(path.join(fixture.root, '.stavel.json'), 'utf8'));
  for (const p of [
    philosophyLockPath,
    ...fixture.options.selections.map((s) => s.target),
    `${previous.cachePath}/design.md`,
  ])
    record.files[p] = digest('stale ownership');
  writePhilosophyFile(fixture.root, '.stavel.json', jsonText(record));
  const options = {
    ...fixture.optionsFor(),
    mode: 'update' as const,
    selections: [],
    selectionMigration: {
      source: 'test:retain exact generic local policies',
      retainedRemovals: fixture.options.selections.map(({ id, target }) => ({ id, target })),
    },
  };
  applyPlan(reviewed(options));
  const actual = JSON.parse(fs.readFileSync(path.join(fixture.root, '.stavel.json'), 'utf8'));
  for (const p of [
    philosophyLockPath,
    ...fixture.options.selections.map((s) => s.target),
    `${previous.cachePath}/design.md`,
  ])
    assert.equal(actual.files[p], undefined);
  assert.deepEqual(readPhilosophyLock(fixture.root).packs, []);
  for (const s of fixture.options.selections)
    assert.match(fs.readFileSync(path.join(fixture.root, s.target), 'utf8'), /# Design|# Testing/);
  assert.ok(fs.existsSync(path.join(fixture.root, previous.cachePath, 'design.md')));
});

test('compound application resumes offline and rolls back exact manifest, notice and policy preimages', (t) => {
  const fixture = installedFixture(t);
  const names = [
    '.stavel.json',
    licenseName,
    'NOTICE',
    'stavel.config.json',
    ...fixture.options.selections.map((s) => s.target),
  ];
  const before = new Map(names.map((p) => [p, fs.readFileSync(path.join(fixture.root, p))]));
  const sourceBefore = sourceLicense();
  const plan = reviewed(fixture.options);
  fs.renameSync(fixture.packRoot, `${fixture.packRoot}-offline`);
  const count = plan.operations.findIndex((op) => op.path === licenseName) + 1;
  assert.ok(count > 0);
  assert.throws(
    () => applyPlan(plan, { failAfterOperations: count }),
    /injected filesystem failure/,
  );
  const journal = `.stavel/journals/${plan.id}.json`;
  assert.equal(resumeMigration({ root: fixture.root, journal }).state, 'complete');
  assert.deepEqual(
    fs.readFileSync(path.join(fixture.root, licenseName)),
    repositoryFrameworkLicense(sourceBefore),
  );
  assert.equal(rollbackMigration({ root: fixture.root, journal }).state, 'rolled-back');
  for (const [p, bytes] of before)
    assert.deepEqual(fs.readFileSync(path.join(fixture.root, p)), bytes, p);
  assert.deepEqual(sourceLicense(), sourceBefore);
});

test('installed index mapping selects the exact license destination while legacy fallback remains supported', (t) => {
  for (const mapping of ['index', 'legacy']) {
    const fixture = installedFixture(t);
    const manifest: Record<string, unknown> = structuredClone(fixture.manifest);
    const selected = mapping === 'index' ? 'docs/selected/LICENSE' : licenseName;
    if (mapping === 'legacy') delete manifest.entrypoints;
    else {
      manifest.entrypoints = { index: 'docs/selected/index.md' };
      const files = manifest.files as Record<string, string>;
      delete files[licenseName];
      files[selected] = digest(sourceLicense());
      writePhilosophyFile(fixture.root, selected, sourceLicense());
      writePhilosophyFile(fixture.root, licenseName, 'Unrelated private notice.\n');
    }
    writePhilosophyFile(fixture.root, '.stavel.json', jsonText(manifest));
    applyPlan(reviewed(fixture.options));
    assert.deepEqual(
      fs.readFileSync(path.join(fixture.root, selected)),
      repositoryFrameworkLicense(sourceLicense()),
    );
    if (mapping === 'index')
      assert.equal(
        fs.readFileSync(path.join(fixture.root, licenseName), 'utf8'),
        'Unrelated private notice.\n',
      );
  }
});

test('compound initialization opts out of standalone manifest and license projection', (t) => {
  const fixture = installedFixture(t);
  const context = {
    configuration: resolveRepositoryConfiguration({
      root: fixture.root,
      packagedBaseline: locateDistribution().config,
    }),
  };
  const first = preparePhilosophyPackInContext(fixture.options, context);
  assert.equal(first.state, 'review-required');
  if (first.state !== 'review-required') throw Error('Expected exact fixture proposals');
  const options = {
    ...fixture.options,
    semanticReviews: first.proposals.map((p) => ({
      id: p.id,
      target: p.target,
      sha256: p.reviewSha256,
      source: 'test:exact compound fixture review',
    })),
  };
  const plan = requiredPhilosophyPlan(preparePhilosophyPackInContext(options, context));
  assert.equal(
    plan.operations.some((op) => op.path === '.stavel.json' || op.path === licenseName),
    false,
  );
  assert.equal(Object.hasOwn(plan.inputs, '.stavel.json'), false);
  assert.deepEqual(fs.readFileSync(path.join(fixture.root, licenseName)), sourceLicense());
});

test('lean manifest fields and repository-template provenance survive the scoped transition', (t) => {
  const fixture = installedFixture(t);
  const manifest = {
    ...fixture.manifest,
    format: 3,
    delivery_profile: 'lean',
    catalog_schema: 2,
    repository_templates: {
      'docs/custom.template.md': { source: 'docs/source.template.md', seed_sha256: digest('seed') },
    },
    retired_assets: {
      'docs/old.template.md': {
        source: 'docs/old-source.template.md',
        sha256: digest('old'),
        retained: true,
      },
    },
    generatedBlocks: { 'AGENTS.md#routing': digest('routing') },
  };
  writePhilosophyFile(fixture.root, '.stavel.json', jsonText(manifest));
  applyPlan(reviewed(fixture.options));
  const actual = JSON.parse(fs.readFileSync(path.join(fixture.root, '.stavel.json'), 'utf8'));
  const expected = structuredClone(manifest);
  for (const s of fixture.options.selections) delete expected.files[s.target];
  expected.files[licenseName] = digest(repositoryFrameworkLicense(sourceLicense()));
  assert.deepEqual(actual, expected);
});

test('framework notice junctions refuse without reading or writing outside the adopter', (t) => {
  const fixture = installedFixture(t);
  fs.renameSync(path.join(fixture.root, 'docs/internal'), path.join(fixture.root, 'docs/held'));
  fs.symlinkSync(fixture.packRoot, path.join(fixture.root, 'docs/internal'), 'junction');
  const before = fs.readFileSync(path.join(fixture.root, '.stavel.json'));
  assert.throws(() => planPhilosophyPack(fixture.options), /symlink or junction/);
  assert.deepEqual(fs.readFileSync(path.join(fixture.root, '.stavel.json')), before);
  assert.equal(fs.existsSync(path.join(fixture.packRoot, 'LICENSE')), false);
  assert.equal(fs.existsSync(path.join(fixture.root, philosophyLockPath)), false);
});

test('lossy numeric extension values refuse while ordinary nested JSON metadata is preserved', (t) => {
  for (const numeric of ['1e999', '9007199254740993', '-0']) {
    const fixture = installedFixture(t);
    const bytes = Buffer.from(
      jsonText(fixture.manifest).replace(/\n}\n$/, `,\n"extension":{"values":[${numeric}]}\n}\n`),
    );
    writePhilosophyFile(fixture.root, '.stavel.json', bytes);
    assert.throws(
      () => planPhilosophyPack(fixture.options),
      /numeric metadata cannot be preserved/,
    );
    assert.deepEqual(fs.readFileSync(path.join(fixture.root, '.stavel.json')), bytes);
    assert.equal(fs.existsSync(path.join(fixture.root, philosophyLockPath)), false);
  }
  const fixture = installedFixture(t);
  const manifest = {
    ...fixture.manifest,
    numericExtension: { values: [17, -3, 0, 1.25, Number.MAX_SAFE_INTEGER] },
  };
  writePhilosophyFile(fixture.root, '.stavel.json', jsonText(manifest));
  applyPlan(reviewed(fixture.options));
  const actual = JSON.parse(fs.readFileSync(path.join(fixture.root, '.stavel.json'), 'utf8'));
  assert.deepEqual(actual.numericExtension, manifest.numericExtension);
});
