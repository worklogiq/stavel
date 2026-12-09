import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import type { AnswersDocument } from '../framework.types.js';
import { assembleSkillExport } from '../export/assembly.service.js';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import { initializationReadiness } from '../initialization/readiness.service.js';
import { missingPinnedAssets } from '../initialization/restoration.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { createPlan } from '../planning/planning.service.js';
import {
  philosophyPlanningFixture,
  writePhilosophyFile,
} from '../philosophies/philosophy-planning.fixture.js';
import { planPhilosophyPack } from '../philosophies/philosophy-planning.service.js';
import { requiredPhilosophyPlan } from '../philosophies/philosophy-planning.fixture.js';
import { repositoryFrameworkLicense } from './license-provenance.service.js';

const sourceRoot = process.cwd();
const licenseName = 'docs/internal/LICENSE';
const originalLicense = () => fs.readFileSync(path.join(sourceRoot, 'LICENSE'));
const answers = (): AnswersDocument => ({
  useDefaults: true,
  alignment: { confirmed: true, instruction: 'user:fixture:preserve-license-provenance' },
  answers: {
    'project.name': 'License adopter',
    'project.owner': 'maintainer',
    'project.intent': 'Provide a tested library.',
    'source.languages': ['typescript'],
    'verification.commands': 'npm test',
    'product.audience': 'Library developers',
    'product.scope': 'One library.',
    'product.outcomes': 'A useful tested API.',
    'data.ownership': 'Generic repository fixtures only.',
  },
  configuration: { schemaVersion: 1, workflow: { gitProtection: { enabled: false } } },
});
function adoption(root: string, mode?: 'migrate') {
  return createPlan({
    root,
    sourceRoot,
    name: 'License adopter',
    answers: answers(),
    track: 'greenfield',
    mode,
  });
}
function installedLicense(root: string, content: Buffer, hash = digest(content)) {
  writePhilosophyFile(root, licenseName, content);
  const manifestPath = path.join(root, '.stavel.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.files[licenseName] = hash;
  fs.writeFileSync(manifestPath, jsonText(manifest));
}

test('repository license qualification preserves original MIT/copyright bytes after the exact scoped notice', () => {
  const original = Buffer.from('\uFEFFMIT License\r\n\r\nCopyright fixture\r\n');
  const before = Buffer.from(original);
  const notice =
    'Stavel framework license notice\n\n' +
    'The MIT license below applies only to material originating in the Stavel framework distribution. ' +
    'It does not grant rights in adopter-authored, inherited private, or other third-party material. ' +
    'Installed-file tracking does not establish ownership or license for an entire consumer document. ' +
    'Other material retains its own ownership and license notices.\n\n';
  assert.deepEqual(
    repositoryFrameworkLicense(original),
    Buffer.concat([Buffer.from(notice), original]),
  );
  assert.deepEqual(original, before);
});

test('new delivery records the scoped projection through ordinary installed hashes', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const source = originalLicense();
  applyPlan(adoption(fixture.root));
  const delivered = fs.readFileSync(path.join(fixture.root, licenseName));
  assert.deepEqual(delivered, repositoryFrameworkLicense(source));
  const manifest = JSON.parse(fs.readFileSync(path.join(fixture.root, '.stavel.json'), 'utf8'));
  assert.equal(manifest.files[licenseName], digest(delivered));
  assert.deepEqual(originalLicense(), source);
});

test('explicit migration qualifies only exact tracked legacy bytes and remains idempotent', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(adoption(fixture.root));
  const source = originalLicense();
  installedLicense(fixture.root, source);
  const repeat = adoption(fixture.root);
  assert.equal(
    repeat.operations.some((operation) => operation.path === licenseName),
    false,
  );
  const migration = adoption(fixture.root, 'migrate');
  const operation = migration.operations.find((item) => item.path === licenseName)!;
  assert.equal(operation.kind, 'update');
  assert.equal(operation.beforeHash, digest(source));
  assert.equal(operation.afterHash, digest(repositoryFrameworkLicense(source)));
  applyPlan(migration);
  const manifest = JSON.parse(fs.readFileSync(path.join(fixture.root, '.stavel.json'), 'utf8'));
  assert.equal(manifest.files[licenseName], operation.afterHash);
  assert.equal(
    adoption(fixture.root, 'migrate').operations.some((item) => item.path === licenseName),
    false,
  );
});

test('untracked, amended, custom and unknown historical consumer licenses are preserved', (t) => {
  const source = originalLicense();
  for (const kind of ['untracked', 'amended', 'custom', 'other-history', 'stale-hash']) {
    const fixture = philosophyPlanningFixture(t);
    applyPlan(adoption(fixture.root));
    const bytes =
      kind === 'amended'
        ? Buffer.concat([source, Buffer.from('\nAdopter amendment retained.\n')])
        : kind === 'custom'
          ? Buffer.from('Generic proprietary consumer license.\r\n')
          : kind === 'other-history'
            ? Buffer.from('Different historical framework notice.\n')
            : source;
    installedLicense(fixture.root, bytes, kind === 'stale-hash' ? 'a'.repeat(64) : digest(bytes));
    if (kind === 'untracked') {
      const file = path.join(fixture.root, '.stavel.json');
      const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
      delete manifest.files[licenseName];
      fs.writeFileSync(file, JSON.stringify(manifest));
    }
    const migration = adoption(fixture.root, 'migrate');
    assert.equal(
      migration.operations.some((item) => item.path === licenseName),
      false,
      kind,
    );
    applyPlan(migration);
    assert.deepEqual(fs.readFileSync(path.join(fixture.root, licenseName)), bytes, kind);
  }
});

test('first adoption preserves an existing custom framework-location license', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const custom = Buffer.from('Existing inherited third-party license.\r\n');
  writePhilosophyFile(fixture.root, licenseName, custom);
  const plan = adoption(fixture.root);
  assert.equal(
    plan.operations.some((item) => item.path === licenseName),
    false,
  );
  applyPlan(plan);
  assert.deepEqual(fs.readFileSync(path.join(fixture.root, licenseName)), custom);
});

test('recovery recognizes exact scoped bytes and compatible raw historical bytes without pack authority', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(adoption(fixture.root));
  for (const content of [repositoryFrameworkLicense(originalLicense()), originalLicense()]) {
    installedLicense(fixture.root, content);
    fs.unlinkSync(path.join(fixture.root, licenseName));
    const manifestBefore = fs.readFileSync(path.join(fixture.root, '.stavel.json'));
    const recovered = missingPinnedAssets({ root: fixture.root, sourceRoot });
    assert.deepEqual(recovered.get(licenseName), content);
    assert.equal(fs.existsSync(path.join(fixture.root, licenseName)), false);
    assert.deepEqual(fs.readFileSync(path.join(fixture.root, '.stavel.json')), manifestBefore);
  }
});

test('pack authority refuses raw legacy license recovery and retains an unrepairable explicit gap', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(adoption(fixture.root));
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  installedLicense(fixture.root, originalLicense());
  fs.unlinkSync(path.join(fixture.root, licenseName));
  const manifestBefore = fs.readFileSync(path.join(fixture.root, '.stavel.json'));
  assert.equal(missingPinnedAssets({ root: fixture.root, sourceRoot }).has(licenseName), false);
  const readiness = initializationReadiness({ root: fixture.root, sourceRoot });
  const gap = readiness.gaps.find((item) => item.path === licenseName);
  assert.ok(gap);
  assert.equal(gap.repairable, false);
  assert.deepEqual(fs.readFileSync(path.join(fixture.root, '.stavel.json')), manifestBefore);
  installedLicense(fixture.root, repositoryFrameworkLicense(originalLicense()));
  fs.unlinkSync(path.join(fixture.root, licenseName));
  assert.deepEqual(
    missingPinnedAssets({ root: fixture.root, sourceRoot }).get(licenseName),
    repositoryFrameworkLicense(originalLicense()),
  );
});

test('installed tracking cannot recover custom license bytes or qualify an unrelated path as framework-origin', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(adoption(fixture.root));
  installedLicense(fixture.root, Buffer.from('Custom inherited notice.\n'));
  fs.unlinkSync(path.join(fixture.root, licenseName));
  const manifestPath = path.join(fixture.root, '.stavel.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  manifest.files['missing-adopter-file.txt'] = digest(
    repositoryFrameworkLicense(originalLicense()),
  );
  manifest.files['missing-historical-file.txt'] = digest(originalLicense());
  fs.writeFileSync(manifestPath, JSON.stringify(manifest));
  const restored = missingPinnedAssets({ root: fixture.root, sourceRoot });
  assert.equal(restored.has(licenseName), false);
  assert.equal(restored.has('missing-adopter-file.txt'), false);
  assert.equal(restored.has('missing-historical-file.txt'), false);
});

test('recovery uses the validated index destination and retains the legacy framework-path fallback', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(
    createPlan({
      root: fixture.root,
      sourceRoot,
      name: 'License adopter',
      answers: answers(),
      track: 'greenfield',
      frameworkPath: 'handbook',
    }),
  );
  const mappedLicense = 'handbook/LICENSE';
  const expected = fs.readFileSync(path.join(fixture.root, mappedLicense));
  fs.unlinkSync(path.join(fixture.root, mappedLicense));
  const manifestPath = path.join(fixture.root, '.stavel.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const actualHome = manifest.framework_path;
  manifest.framework_path = 'different-historical-home';
  fs.writeFileSync(manifestPath, jsonText(manifest));
  assert.deepEqual(
    missingPinnedAssets({ root: fixture.root, sourceRoot }).get(mappedLicense),
    expected,
  );
  manifest.framework_path = actualHome;
  manifest.format = 2;
  delete manifest.entrypoints;
  fs.writeFileSync(manifestPath, jsonText(manifest));
  assert.deepEqual(
    missingPinnedAssets({ root: fixture.root, sourceRoot }).get(mappedLicense),
    expected,
  );
});

test('an empty pack lock does not invent private-pack authority or disable exact legacy recovery', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(adoption(fixture.root));
  installedLicense(fixture.root, originalLicense());
  writePhilosophyFile(
    fixture.root,
    '.stavel-config/philosophies.lock.json',
    jsonText({ schemaVersion: 1, packs: [] }),
  );
  fs.unlinkSync(path.join(fixture.root, licenseName));
  assert.deepEqual(
    missingPinnedAssets({ root: fixture.root, sourceRoot }).get(licenseName),
    originalLicense(),
  );
});

test('invalid index provenance cannot redirect missing license recovery to guessed paths', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(adoption(fixture.root));
  fs.unlinkSync(path.join(fixture.root, licenseName));
  const manifestPath = path.join(fixture.root, '.stavel.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  for (const index of [42, '../outside.md']) {
    manifest.entrypoints.index = index;
    fs.writeFileSync(manifestPath, jsonText(manifest));
    assert.throws(
      () => missingPinnedAssets({ root: fixture.root, sourceRoot }),
      /index|relative path/,
    );
    assert.equal(fs.existsSync(path.join(fixture.root, licenseName)), false);
  }
});

test('public source and portable skill licenses retain the original unqualified distribution bytes', () => {
  const source = originalLicense();
  const exported = assembleSkillExport({ sourceRoot });
  assert.deepEqual(exported.files.get('LICENSE'), source);
  assert.deepEqual(exported.files.get('assets/framework/LICENSE'), source);
  assert.deepEqual(originalLicense(), source);
});
