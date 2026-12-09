import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import {
  composePhilosophyProfiles,
  mergePhilosophyProfileConfigurations,
} from '../configuration/philosophy-profiles.service.js';
import type { AcceptedProfileConfiguration } from '../configuration/configuration.types.js';
import { plannedRepositoryConfiguration } from '../configuration/configuration-serialization.service.js';
import { applyPlan, resumeMigration, rollbackMigration } from '../migration/migration.service.js';
import { validatePhilosophyPackManifest } from './manifest-validation.service.js';
import { readPhilosophyLock } from './philosophy-lock.service.js';
import { planPhilosophyPack } from './philosophy-planning.service.js';
import { inspectPhilosophyStatus } from './philosophy-status.service.js';
import {
  philosophyPlanningFixture,
  requiredPhilosophyPlan,
  writePhilosophyFile,
} from './philosophy-planning.fixture.js';

const resolve = (root: string) =>
  resolveRepositoryConfiguration({
    root,
    packagedBaseline: { schemaVersion: 1, rules: { encoding: { enabled: true } } },
  });

test('an unrelated repository option cannot resolve a structural enabled-rule profile conflict', () => {
  const pin = {
    version: '1.0.0',
    source: { repository: 'fixture/pack', ref: 'main', revision: 'a'.repeat(40) },
    manifestSha256: 'b'.repeat(64),
    cachePath: 'unused-pure-composition',
  };
  const profiles: AcceptedProfileConfiguration[] = [
    {
      packId: 'fixture',
      profile: { ...pin, id: 'a' },
      configuration: { schemaVersion: 1, rules: { encoding: false } },
    },
    {
      packId: 'fixture',
      profile: { ...pin, id: 'b' },
      configuration: { schemaVersion: 1, rules: { encoding: { enabled: true } } },
    },
  ];
  assert.throws(
    () =>
      mergePhilosophyProfileConfigurations({
        base: { schemaVersion: 1 },
        repository: { schemaVersion: 1, rules: { encoding: { severity: 'warning' } } },
        profiles,
        provenance: {},
      }),
    /conflicting philosophy profiles/,
  );
  assert.doesNotThrow(() =>
    mergePhilosophyProfileConfigurations({
      base: { schemaVersion: 1 },
      repository: {
        schemaVersion: 1,
        rules: { encoding: { enabled: false, severity: 'warning' } },
      },
      profiles,
      provenance: {},
    }),
  );
});

test('profile-only adoption seals canonical standing policy and independent offline pins together', (t) => {
  const f = philosophyPlanningFixture(t);
  f.manifest.profiles = [
    { id: 'library', configuration: { schemaVersion: 1, rules: { encoding: { enabled: false } } } },
  ];
  f.advance('1.1.0');
  const request = { ...f.options(), selections: [], profiles: ['library'] };
  const plan = requiredPhilosophyPlan(planPhilosophyPack(request));
  assert.deepEqual(fs.readdirSync(f.root), []);
  assert.equal(applyPlan(plan, { dryRun: true }).ok, true);
  assert.deepEqual(fs.readdirSync(f.root), []);
  const applied = applyPlan(plan);
  const actual = resolve(f.root);
  assert.equal(actual.config.rules?.encoding.enabled, false);
  assert.equal(actual.kind, 'configured-directory');
  assert.equal(actual.config.philosophies?.packs[0].profiles?.[0], 'library');
  assert.match(
    actual.provenance['rules.encoding.enabled'].source,
    /philosophy:fixture.pack\/library@1.1.0/,
  );
  assert.equal(readPhilosophyLock(f.root).packs[0].selections.length, 0);
  assert.equal(inspectPhilosophyStatus({ root: f.root }).state, 'intact');
  fs.renameSync(f.packRoot, `${f.packRoot}-offline`);
  assert.equal(resolve(f.root).config.rules?.encoding.enabled, false);
  assert.equal(rollbackMigration({ root: f.root, journal: applied.journal! }).ok, true);
  assert.equal(fs.existsSync(path.join(f.root, '.stavel-config/stavel.config.json')), false);
});

test('document updates retain accepted profile configuration until an explicit reviewed profile update', (t) => {
  const f = philosophyPlanningFixture(t);
  f.manifest.profiles = [
    { id: 'library', configuration: { schemaVersion: 1, rules: { encoding: { enabled: false } } } },
  ];
  f.advance('1.1.0');
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack({ ...f.options(), profiles: ['library'] })));
  const oldPin = readPhilosophyLock(f.root).packs[0].profiles![0];
  f.manifest.profiles[0].configuration.rules!.encoding.enabled = true;
  f.advance('1.2.0', '# Design\n\nUpdated document.\n\n[Support](support.md#support)\n');
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(f.options('update'))));
  assert.deepEqual(readPhilosophyLock(f.root).packs[0].profiles![0], oldPin);
  assert.equal(resolve(f.root).config.rules?.encoding.enabled, false);
  const request = { ...f.options('update'), profiles: ['library'] };
  const review = planPhilosophyPack(request);
  assert.equal(review.state, 'review-required');
  if (review.state !== 'review-required') return;
  assert.equal(review.proposals[0].reason, 'profile-enforcement-change');
  const reviewed = {
    ...request,
    semanticReviews: review.proposals.map((item) => ({
      id: item.id,
      target: item.target,
      sha256: item.reviewSha256,
      source: 'fixture:reviewed-exact-profile-delta',
    })),
  };
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(reviewed)));
  assert.equal(resolve(f.root).config.rules?.encoding.enabled, true);
  assert.equal(readPhilosophyLock(f.root).packs[0].profiles![0].version, '1.2.0');
});

test('profile conflicts require explicit repository values and array replacement remains deterministic', (t) => {
  const f = philosophyPlanningFixture(t);
  f.manifest.profiles = [
    {
      id: 'a',
      configuration: {
        schemaVersion: 1,
        source: { roots: ['one'] },
        rules: { encoding: { enabled: false } },
      },
    },
    {
      id: 'b',
      configuration: {
        schemaVersion: 1,
        source: { roots: ['two'] },
        rules: { encoding: { enabled: true } },
      },
    },
  ];
  f.advance('1.1.0');
  assert.throws(
    () => planPhilosophyPack({ ...f.options(), profiles: ['a', 'b'] }),
    /conflicting philosophy profiles/,
  );
  assert.deepEqual(fs.readdirSync(f.root), []);
  writePhilosophyFile(
    f.root,
    '.stavel-config/local/tools.json',
    JSON.stringify({
      schemaVersion: 1,
      source: { roots: ['local'] },
      rules: { encoding: { enabled: false } },
    }),
  );
  writePhilosophyFile(
    f.root,
    '.stavel-config/stavel.config.json',
    JSON.stringify({ schemaVersion: 1, topics: { tooling: 'local/tools.json' } }),
  );
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack({ ...f.options(), profiles: ['a', 'b'] })));
  const actual = resolve(f.root);
  assert.deepEqual(actual.config.source?.roots, ['local']);
  assert.equal(actual.config.rules?.encoding.enabled, false);
});

test('accepted lock does not establish standing selection and cached profile tampering refuses offline use', (t) => {
  const f = philosophyPlanningFixture(t);
  f.manifest.profiles = [
    { id: 'library', configuration: { schemaVersion: 1, rules: { encoding: { enabled: false } } } },
  ];
  f.advance('1.1.0');
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack({ ...f.options(), profiles: ['library'] })));
  const base = { schemaVersion: 1 as const, rules: { encoding: { enabled: true } } };
  assert.equal(
    composePhilosophyProfiles({
      root: f.root,
      base,
      repository: { schemaVersion: 1 },
      inputs: {},
      provenance: {},
    }).rules?.encoding.enabled,
    true,
  );
  const pin = readPhilosophyLock(f.root).packs[0].profiles![0];
  fs.appendFileSync(path.join(f.root, pin.cachePath, 'philosophy-pack.json'), ' ');
  assert.throws(() => resolve(f.root), /integrity mismatch/);
  assert.equal(inspectPhilosophyStatus({ root: f.root }).state, 'modified');
});

test('profile adoption interruptions recover through the existing journal with coherent policy and lock', (t) => {
  const f = philosophyPlanningFixture(t);
  f.manifest.profiles = [
    { id: 'library', configuration: { schemaVersion: 1, rules: { encoding: { enabled: false } } } },
  ];
  f.advance('1.1.0');
  const plan = requiredPhilosophyPlan(
    planPhilosophyPack({ ...f.options(), profiles: ['library'] }),
  );
  assert.throws(() => applyPlan(plan, { failAfterOperations: 1 }), /apply stopped/);
  assert.equal(
    resumeMigration({ root: f.root, journal: `.stavel/journals/${plan.id}.json` }).ok,
    true,
  );
  assert.equal(resolve(f.root).config.rules?.encoding.enabled, false);
  assert.equal(inspectPhilosophyStatus({ root: f.root }).state, 'intact');
});

test('profiles use the canonical schema and cannot acquire nested sources or baseline identities', () => {
  const manifest = {
    schemaVersion: 1,
    id: 'fixture.pack',
    version: '1.0.0',
    ownership: { notice: 'Private test' },
    documents: [],
  };
  assert.throws(
    () =>
      validatePhilosophyPackManifest({
        ...manifest,
        profiles: [{ id: 'bad', configuration: { schemaVersion: 1, unrelated: true } }],
      }),
    /unsupported configuration fields/,
  );
  assert.throws(
    () =>
      validatePhilosophyPackManifest({
        ...manifest,
        profiles: [{ id: 'bad', configuration: { schemaVersion: 1, philosophies: { packs: [] } } }],
      }),
    /cannot select sources/,
  );
  assert.throws(
    () =>
      validatePhilosophyPackManifest({
        ...manifest,
        profiles: [{ id: 'bad', configuration: { schemaVersion: 1, id: 'other' } }],
      }),
    /baseline identity/,
  );
  assert.doesNotThrow(() =>
    validatePhilosophyPackManifest({
      ...manifest,
      profiles: [
        {
          id: 'documentation',
          configuration: {
            schemaVersion: 1,
            documentation: { naming: { shape: 'plain', identifierCase: 'kebab' } },
          },
        },
      ],
    }),
  );
});

test('planned policy reads pending profile pins and cached bytes through the same offline composition', (t) => {
  const f = philosophyPlanningFixture(t);
  f.manifest.profiles = [
    {
      id: 'workflow',
      configuration: {
        schemaVersion: 1,
        workflow: {
          gitProtection: { enabled: false, protectedBranches: ['release'] },
          commits: { convention: 'conventional' },
        },
      },
    },
  ];
  f.advance('1.1.0');
  writePhilosophyFile(
    f.root,
    '.stavel-config/stavel.config.json',
    JSON.stringify({ schemaVersion: 1, topics: { workflow: 'custom/workflow.json' } }),
  );
  writePhilosophyFile(
    f.root,
    '.stavel-config/custom/workflow.json',
    JSON.stringify({ schemaVersion: 1, workflow: { commits: { convention: 'none' } } }),
  );
  const plan = requiredPhilosophyPlan(
    planPhilosophyPack({ ...f.options(), selections: [], profiles: ['workflow'] }),
  );
  const projected = plannedRepositoryConfiguration(plan, { schemaVersion: 1 });
  assert.equal(projected.workflow?.gitProtection?.enabled, false);
  assert.deepEqual(projected.workflow?.gitProtection?.protectedBranches, ['release']);
  assert.equal(projected.workflow?.commits?.convention, 'none');
  assert.equal(fs.existsSync(path.join(f.root, '.stavel-config/philosophies.lock.json')), false);
  applyPlan(plan);
  const actual = resolve(f.root).config;
  assert.deepEqual(projected.workflow, actual.workflow);
});

test('profile-only updates retain document pins and bytes with independent version controls', (t) => {
  const f = philosophyPlanningFixture(t);
  f.manifest.profiles = [
    { id: 'library', configuration: { schemaVersion: 1, rules: { encoding: { enabled: false } } } },
  ];
  f.advance('1.1.0');
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack({ ...f.options(), profiles: ['library'] })));
  const before = readPhilosophyLock(f.root).packs[0];
  const original = fs.readFileSync(path.join(f.root, f.target));
  f.manifest.profiles[0].configuration.rules!.encoding.enabled = true;
  f.advance('1.2.0', '# Design\n\nA changed document that profile-only update must not adopt.\n');
  const request = { ...f.options('update'), profiles: ['library'], profilesOnly: true };
  const review = planPhilosophyPack(request);
  assert.equal(review.state, 'review-required');
  if (review.state !== 'review-required') return;
  assert.deepEqual(
    review.proposals.map((item) => item.id),
    ['profile.library'],
  );
  const plan = requiredPhilosophyPlan(
    planPhilosophyPack({
      ...request,
      semanticReviews: review.proposals.map((item) => ({
        id: item.id,
        target: item.target,
        sha256: item.reviewSha256,
        source: 'test:exact-profile-only-review',
      })),
    }),
  );
  assert.equal(
    plan.operations.some((item) => item.path === f.target),
    false,
  );
  applyPlan(plan);
  const after = readPhilosophyLock(f.root).packs[0];
  const { profiles: beforeProfiles, ...beforeDocuments } = before;
  const { profiles: afterProfiles, ...afterDocuments } = after;
  assert.deepEqual(afterDocuments, beforeDocuments);
  assert.equal(afterProfiles![0].version, '1.2.0');
  assert.deepEqual(fs.readFileSync(path.join(f.root, f.target)), original);
  assert.equal(resolve(f.root).config.rules?.encoding.enabled, true);
  assert.equal(inspectPhilosophyStatus({ root: f.root }).state, 'intact');
  f.manifest.profiles[0].configuration.rules!.encoding.enabled = false;
  f.advance('1.1.0');
  assert.throws(
    () => planPhilosophyPack({ ...f.options('update'), profiles: ['library'], profilesOnly: true }),
    /profile downgrade/,
  );
});

test('retiring all written selections can retain independently selected profile policy and pins', (t) => {
  const f = philosophyPlanningFixture(t);
  f.manifest.profiles = [
    { id: 'library', configuration: { schemaVersion: 1, rules: { encoding: { enabled: false } } } },
  ];
  f.advance('1.1.0');
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack({ ...f.options(), profiles: ['library'] })));
  const before = readPhilosophyLock(f.root).packs[0];
  const topicPath = path.join(f.root, '.stavel-config/philosophies.config.json');
  const topic = JSON.parse(fs.readFileSync(topicPath, 'utf8'));
  topic.philosophies.packs[0].selections = [];
  fs.writeFileSync(topicPath, JSON.stringify(topic));
  const request = {
    ...f.options('update'),
    selections: [],
    selectionMigration: {
      source: 'test:retain-library-policy',
      retainedRemovals: [{ id: 'design', target: f.target }],
    },
  };
  const review = planPhilosophyPack(request);
  assert.equal(review.state, 'review-required');
  if (review.state !== 'review-required') return;
  applyPlan(
    requiredPhilosophyPlan(
      planPhilosophyPack({
        ...request,
        semanticReviews: review.proposals.map((item) => ({
          id: item.id,
          target: item.target,
          sha256: item.reviewSha256,
          source: 'test:reviewed-retained-local-document',
        })),
      }),
    ),
  );
  const after = readPhilosophyLock(f.root).packs[0];
  assert.deepEqual(after.profiles, before.profiles);
  assert.deepEqual(after.selections, []);
  assert.match(fs.readFileSync(path.join(f.root, f.target), 'utf8'), /# Design/);
  assert.doesNotMatch(fs.readFileSync(path.join(f.root, f.target), 'utf8'), /<!-- @include/);
  assert.equal(resolve(f.root).config.rules?.encoding.enabled, false);
  assert.equal(inspectPhilosophyStatus({ root: f.root }).state, 'intact');
});
