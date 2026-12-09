import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { digest } from '../filesystem/filesystem.service.js';
import {
  applyPlan,
  resumeMigration,
  rollbackMigration,
  verifyPlan,
} from '../migration/migration.service.js';
import { inspectImportRegions } from '@worklogiq/mdcomposer';
import { philosophyLockPath, readPhilosophyLock } from './philosophy-lock.service.js';
import { planPhilosophyPack } from './philosophy-planning.service.js';
import {
  philosophyPlanningFixture,
  philosophyTemplate,
  requiredPhilosophyPlan,
  writePhilosophyFile,
} from './philosophy-planning.fixture.js';

test('new adoption previews without target writes and applies a complete pinned offline closure', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const plan = requiredPhilosophyPlan(planPhilosophyPack(fixture.options()));
  assert.equal(plan.profileVersion, 'default@2');
  assert.deepEqual(fs.readdirSync(fixture.root), []);
  assert.equal(applyPlan(plan, { dryRun: true }).ok, true);
  assert.deepEqual(fs.readdirSync(fixture.root), []);
  assert.equal(applyPlan(plan).ok, true);
  assert.equal(verifyPlan(plan).ok, true);
  const lock = readPhilosophyLock(fixture.root);
  assert.equal(lock.packs.length, 1);
  assert.equal(lock.packs[0].source.revision, fixture.options().source.revision);
  const content = fs.readFileSync(path.join(fixture.root, fixture.target), 'utf8');
  assert.match(content, /# Design/);
  assert.match(content, /## Local additions/);
  assert.equal(inspectImportRegions(content).regions.length, 1);
  assert.ok(fs.existsSync(path.join(fixture.root, lock.packs[0].cachePath, 'support.md')));
  assert.equal(
    fs.existsSync(path.join(fixture.root, lock.packs[0].cachePath, 'testing.md')),
    false,
  );
});

test('saved apply uses sealed immutable source bytes without needing the external checkout', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const plan = requiredPhilosophyPlan(planPhilosophyPack(fixture.options()));
  fs.renameSync(fixture.packRoot, path.join(path.dirname(fixture.packRoot), 'source-unavailable'));
  applyPlan(plan);
  assert.match(fs.readFileSync(path.join(fixture.root, fixture.target), 'utf8'), /# Design/);
});

test('repeat adoption is timestamp-preserving and planned as zero operations', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const modified = fs.statSync(path.join(fixture.root, fixture.target)).mtimeMs;
  const plan = requiredPhilosophyPlan(planPhilosophyPack(fixture.options()));
  assert.equal(plan.operations.length, 0);
  applyPlan(plan);
  assert.equal(fs.statSync(path.join(fixture.root, fixture.target)).mtimeMs, modified);
});

test('managed updates preserve BOM, authored CRLF spans and local additions exactly', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const options = fixture.options();
  options.selections[0].template = '\uFEFF' + philosophyTemplate.replace(/\n/g, '\r\n');
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(options)));
  const target = path.join(fixture.root, fixture.target);
  let original = fs.readFileSync(target, 'utf8');
  original = original.replace(
    '## Local additions\r\n',
    '## Local additions\r\n\r\nLocal accepted requirement.\r\n',
  );
  fs.writeFileSync(target, original);
  const region = inspectImportRegions(original).regions[0];
  const prefix = original.slice(0, region.directive!.start);
  const suffix = original.slice(region.end);
  fixture.advance(
    '1.1.0',
    '# Design\n\nUpdated inherited rule.\n\n[Support](support.md#support)\n',
  );
  const result = planPhilosophyPack(fixture.options('update'));
  applyPlan(requiredPhilosophyPlan(result));
  const updated = fs.readFileSync(target, 'utf8');
  const nextRegion = inspectImportRegions(updated).regions[0];
  assert.equal(updated.slice(0, nextRegion.directive!.start), prefix);
  assert.equal(updated.slice(nextRegion.end), suffix);
  assert.match(updated, /Updated inherited rule/);
});

test('existing unmanaged policy requires concrete exact semantic review before a plan is available', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const original = '# Existing accepted policy\r\n\r\nMaintain the local obligation.\r\n';
  writePhilosophyFile(fixture.root, fixture.target, original);
  const options = fixture.options();
  options.selections[0].template = philosophyTemplate.replace(
    '## Local additions',
    '## Local additions\n\nMaintain the local obligation.',
  );
  const first = planPhilosophyPack(options);
  assert.equal(first.state, 'review-required');
  if (first.state !== 'review-required') return;
  assert.equal('plan' in first, false);
  assert.equal(first.proposals[0].beforeHash, digest(original));
  assert.equal(fs.readFileSync(path.join(fixture.root, fixture.target), 'utf8'), original);
  assert.equal(fs.existsSync(path.join(fixture.root, philosophyLockPath)), false);
  options.semanticReviews = [
    {
      id: 'design',
      target: fixture.target,
      sha256: first.proposals[0].reviewSha256,
      source: 'user:reviewed-concrete-policy-diff',
    },
  ];
  const plan = requiredPhilosophyPlan(planPhilosophyPack(options));
  assert.equal(plan.execution?.kind, 'agent-assisted');
  applyPlan(plan);
  const output = fs.readFileSync(path.join(fixture.root, fixture.target), 'utf8');
  assert.match(output, /Maintain the local obligation/);
  assert.doesNotMatch(output, /Existing accepted policy/);
});

test('changed template or target bytes invalidates semantic-review acceptance', (t) => {
  const fixture = philosophyPlanningFixture(t);
  writePhilosophyFile(fixture.root, fixture.target, '# Original policy\n');
  const options = fixture.options();
  const first = planPhilosophyPack(options);
  assert.equal(first.state, 'review-required');
  if (first.state !== 'review-required') return;
  options.semanticReviews = [
    {
      id: 'design',
      target: fixture.target,
      sha256: first.proposals[0].reviewSha256,
      source: 'user:accepted-exact-diff',
    },
  ];
  options.selections[0].template += '\nA changed local requirement.\n';
  assert.equal(planPhilosophyPack(options).state, 'review-required');
  options.selections[0].template = philosophyTemplate;
  writePhilosophyFile(fixture.root, fixture.target, '# Concurrent policy edit\n');
  assert.equal(planPhilosophyPack(options).state, 'review-required');
});

test('updating inherited content with explicit scoped exceptions returns a review proposal', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const target = path.join(fixture.root, fixture.target);
  fs.appendFileSync(target, '\nAccepted exception: installation scope only.\n');
  fixture.advance(
    '1.1.0',
    '# Design\n\nChanged inherited obligation.\n[Support](support.md#support)\n',
  );
  const first = planPhilosophyPack(fixture.options('update'));
  assert.equal(first.state, 'review-required');
  if (first.state !== 'review-required') return;
  assert.equal(first.proposals[0].reason, 'inherited-update-with-local-exceptions');
  assert.match(first.proposals[0].content, /Accepted exception/);
});

test('unexpected managed body or directive edits refuse instead of being overwritten', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const target = path.join(fixture.root, fixture.target);
  const original = fs.readFileSync(target, 'utf8');
  fs.writeFileSync(target, original.replace('# Design', '# Unaccepted change'));
  assert.throws(() => planPhilosophyPack(fixture.options()), /managed content changed/);
  fs.writeFileSync(target, original.replace('<!-- @include(', '<!-- @embed('));
  assert.throws(() => planPhilosophyPack(fixture.options()), /associated|regions/);
});

test('stale target, lock or configuration refuses before maintained writes', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const plan = requiredPhilosophyPlan(planPhilosophyPack(fixture.options()));
  writePhilosophyFile(fixture.root, '.stavel-config/stavel.config.json', '{}\n');
  assert.throws(() => applyPlan(plan), /stale plan/);
  assert.equal(fs.existsSync(path.join(fixture.root, fixture.target)), false);
  assert.equal(fs.existsSync(path.join(fixture.root, philosophyLockPath)), false);
});

test('interrupted checked application resumes and rolls back exact original state', (t) => {
  const fixture = philosophyPlanningFixture(t);
  writePhilosophyFile(fixture.root, 'unrelated.md', '# Preserve unrelated work\r\n');
  const plan = requiredPhilosophyPlan(planPhilosophyPack(fixture.options()));
  assert.throws(() => applyPlan(plan, { failAfterOperations: 2 }), /injected filesystem failure/);
  const journal = `.stavel/journals/${plan.id}.json`;
  assert.equal(resumeMigration({ root: fixture.root, journal }).ok, true);
  assert.equal(verifyPlan(plan).ok, true);
  assert.equal(rollbackMigration({ root: fixture.root, journal }).ok, true);
  assert.equal(fs.existsSync(path.join(fixture.root, fixture.target)), false);
  assert.equal(fs.existsSync(path.join(fixture.root, philosophyLockPath)), false);
  assert.equal(
    fs.readFileSync(path.join(fixture.root, 'unrelated.md'), 'utf8'),
    '# Preserve unrelated work\r\n',
  );
});

test('multiple selected philosophies rebase inherited links to canonical local targets', (t) => {
  const fixture = philosophyPlanningFixture(t);
  fixture.manifest.documents[0].supportingDocuments.push('testing.md');
  fixture.advance('1.1.0', '# Design\n\n[Testing](testing.md#testing)\n');
  const options = fixture.options();
  options.selections.push({
    id: 'testing',
    target: 'docs/internal/philosophies/testing.philosophy.md',
    template: philosophyTemplate,
  });
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(options)));
  const content = fs.readFileSync(path.join(fixture.root, fixture.target), 'utf8');
  assert.match(content, /\[Testing\]\(\.\/testing\.philosophy\.md#testing\)/);
});

test('immutable cache corruption and same-version upstream replacement refuse', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const pack = readPhilosophyLock(fixture.root).packs[0];
  const support = path.join(fixture.root, pack.cachePath, 'support.md');
  const original = fs.readFileSync(support);
  fs.writeFileSync(support, '# Corrupted cache\n');
  assert.throws(() => planPhilosophyPack(fixture.options()), /integrity mismatch/);
  fs.writeFileSync(support, original);
  fixture.advance('1.0.0', '# Design\n\nDifferent content under the same version.\n');
  assert.throws(
    () => planPhilosophyPack(fixture.options('update')),
    /immutable philosophy version changed/,
  );
});

test('downgrade requires explicit selection and is distinct from journal rollback', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  fixture.advance('2.0.0', '# Design\n\nVersion two.\n');
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options('update'))));
  fixture.advance('1.5.0', '# Design\n\nIntentional lower version.\n');
  assert.throws(() => planPhilosophyPack(fixture.options('update')), /allowDowngrade/);
  const options = { ...fixture.options('update'), allowDowngrade: true };
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(options)));
  assert.equal(readPhilosophyLock(fixture.root).packs[0].version, '1.5.0');
});

test('selection additions or retargeting require a separate preservation migration', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const added = fixture.options('update');
  added.selections.push({
    id: 'testing',
    target: 'docs/internal/philosophies/testing.philosophy.md',
    template: philosophyTemplate,
  });
  assert.throws(() => planPhilosophyPack(added), /preservation migration/);
  const moved = fixture.options('update');
  moved.selections[0].target = 'docs/internal/philosophies/moved.philosophy.md';
  assert.throws(() => planPhilosophyPack(moved), /preservation migration/);
});

test('adopting another pack preserves unrelated lock entries and dirty authored targets', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const originalPack = readPhilosophyLock(fixture.root).packs[0];
  const target = path.join(fixture.root, fixture.target);
  fs.appendFileSync(target, '\nConcurrent local authored work.\n');
  const originalBytes = fs.readFileSync(target);
  fixture.manifest.id = 'another.pack';
  fixture.advance('1.0.0');
  const options = fixture.options();
  options.selections[0].target = 'docs/internal/philosophies/another.philosophy.md';
  const plan = requiredPhilosophyPlan(planPhilosophyPack(options));
  assert.equal(
    plan.operations.some((operation) => operation.path === fixture.target),
    false,
  );
  applyPlan(plan);
  assert.deepEqual(
    readPhilosophyLock(fixture.root).packs.find((pack) => pack.id === originalPack.id),
    originalPack,
  );
  assert.deepEqual(fs.readFileSync(target), originalBytes);
});

test('authored local link context is staged read-only and bound to actual consumer hashes', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const guide = 'docs/internal/guide.md';
  writePhilosophyFile(fixture.root, guide, '# Guide\n');
  const options = fixture.options();
  options.selections[0].template = philosophyTemplate.replace(
    '## Local additions',
    '## Local additions\n\n[Local guide](../guide.md#guide)',
  );
  const plan = requiredPhilosophyPlan(planPhilosophyPack(options));
  assert.equal(plan.inputs[guide], digest('# Guide\n'));
  assert.equal(
    plan.operations.some((operation) => operation.path === guide),
    false,
  );
  writePhilosophyFile(fixture.root, guide, '# Changed guide\n');
  assert.throws(() => applyPlan(plan), /stale plan/);
  assert.equal(fs.existsSync(path.join(fixture.root, philosophyLockPath)), false);
});

test('stable document identity survives an upstream source path rename', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  fixture.manifest.documents[0].path = 'renamed/design.md';
  writePhilosophyFile(
    fixture.packRoot,
    'renamed/design.md',
    '# Design\n\nRenamed source.\n[Support](../support.md#support)\n',
  );
  fixture.advance('1.1.0');
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options('update'))));
  assert.match(fs.readFileSync(path.join(fixture.root, fixture.target), 'utf8'), /Renamed source/);
  assert.equal(readPhilosophyLock(fixture.root).packs[0].selections[0].id, 'design');
});

test('ambiguous, missing or fenced template insertion markers cannot become owned regions', (t) => {
  const fixture = philosophyPlanningFixture(t);
  for (const template of [
    philosophyTemplate.replace('<!-- stavel:philosophy-source -->', ''),
    philosophyTemplate + '\n<!-- stavel:philosophy-source -->\n',
    philosophyTemplate.replace(
      '<!-- stavel:philosophy-source -->',
      '```md\n<!-- stavel:philosophy-source -->\n```',
    ),
  ]) {
    const options = fixture.options();
    options.selections[0].template = template;
    assert.throws(() => planPhilosophyPack(options), /marker|associated/);
    assert.deepEqual(fs.readdirSync(fixture.root), []);
  }
});

test('bare authored directory references refuse rather than omit their checked existence precondition', (t) => {
  const fixture = philosophyPlanningFixture(t);
  fs.mkdirSync(path.join(fixture.root, 'docs/internal/reference'), { recursive: true });
  const options = fixture.options();
  options.selections[0].template += '\n[Reference](../reference)\n';
  assert.throws(() => planPhilosophyPack(options), /concrete document target/);
  assert.equal(fs.existsSync(path.join(fixture.root, philosophyLockPath)), false);
});

test('indexed authored directory references bind their concrete source document', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const index = 'docs/internal/reference/index.md';
  writePhilosophyFile(fixture.root, index, '# Reference\n');
  const options = fixture.options();
  options.selections[0].template += '\n[Reference](../reference/#reference)\n';
  const plan = requiredPhilosophyPlan(planPhilosophyPack(options));
  assert.equal(plan.inputs[index], digest('# Reference\n'));
  applyPlan(plan);
  assert.equal(verifyPlan(plan).ok, true);
});
