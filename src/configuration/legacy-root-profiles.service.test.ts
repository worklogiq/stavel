import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { mutationPlan } from '../effects/effects.service.js';
import { digest } from '../filesystem/filesystem.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { planConfigurationFiles } from '../planning/configuration-files.service.js';
import type { PlanningContext } from '../planning/planning.types.js';
import { planPhilosophyPack } from '../philosophies/philosophy-planning.service.js';
import {
  philosophyPlanningFixture,
  requiredPhilosophyPlan,
  writePhilosophyFile,
} from '../philosophies/philosophy-planning.fixture.js';
import {
  directoryConfigurationFiles,
  plannedRepositoryConfiguration,
} from './configuration-serialization.service.js';
import { resolveRepositoryConfiguration } from './repository-configuration.service.js';

test('root profile adoption activates inherited policy and projects the same effective values', (t) => {
  const f = philosophyPlanningFixture(t);
  f.manifest.profiles = [
    {
      id: 'library',
      configuration: {
        schemaVersion: 1,
        source: { roots: ['profile-src'] },
        rules: { 'line-width': { enabled: true, maxColumns: 2 }, encoding: true },
      },
    },
  ];
  f.advance('1.1.0');
  writePhilosophyFile(
    f.root,
    'stavel.config.json',
    JSON.stringify({ schemaVersion: 1, rules: { encoding: false } }),
  );
  const plan = requiredPhilosophyPlan(
    planPhilosophyPack({ ...f.options(), selections: [], profiles: ['library'] }),
  );
  const projected = plannedRepositoryConfiguration(plan, { schemaVersion: 1 });
  assert.deepEqual(projected.source?.roots, ['profile-src']);
  assert.deepEqual(projected.rules?.['line-width'], { enabled: true, maxColumns: 2 });
  assert.equal(projected.rules?.encoding, false);
  assert.equal(applyPlan(plan).ok, true);
  const raw = fs.readFileSync(path.join(f.root, 'stavel.config.json'));
  const actual = resolveRepositoryConfiguration({
    root: f.root,
    packagedBaseline: { schemaVersion: 1 },
  });
  assert.equal(actual.kind, 'legacy-root');
  assert.deepEqual(actual.baselineProfile, JSON.parse(raw.toString('utf8')));
  assert.equal(actual.baseline.sha256, digest(raw));
  assert.deepEqual(actual.config.source?.roots, projected.source?.roots);
  assert.deepEqual(actual.config.rules?.['line-width'], projected.rules?.['line-width']);
  assert.equal(actual.config.rules?.encoding, false);
  assert.match(actual.provenance['source.roots'].source, /philosophy:fixture.pack\/library@1.1.0/);
  assert.equal(actual.provenance['rules.encoding'].source, 'stavel.config.json');
});

test('written-document adoption preserves root policy without selecting profiles', (t) => {
  const f = philosophyPlanningFixture(t);
  const raw = Buffer.from('{ "schemaVersion": 1, "rules": { "encoding": false } }\n');
  writePhilosophyFile(f.root, 'stavel.config.json', raw);
  assert.equal(applyPlan(requiredPhilosophyPlan(planPhilosophyPack(f.options()))).ok, true);
  assert.deepEqual(fs.readFileSync(path.join(f.root, 'stavel.config.json')), raw);
  const actual = resolveRepositoryConfiguration({
    root: f.root,
    packagedBaseline: { schemaVersion: 1, rules: { encoding: true } },
  });
  assert.equal(actual.config.rules?.encoding, false);
  assert.equal(actual.profileBase, undefined);
  assert.equal(actual.baseline.sha256, digest(raw));
});

test('pending first-profile directory migration retains equal authored root choices', (t) => {
  const f = philosophyPlanningFixture(t);
  writePhilosophyFile(
    f.root,
    'stavel.config.json',
    JSON.stringify({ schemaVersion: 1, source: { languages: ['python'] } }),
  );
  const previous = resolveRepositoryConfiguration({
    root: f.root,
    packagedBaseline: { schemaVersion: 1 },
  });
  const files = directoryConfigurationFiles({
    config: previous.config,
    baseline: previous.baselineProfile,
    previous,
    inherited: { schemaVersion: 1, source: { languages: ['python'] } },
  });
  const tooling = JSON.parse(files['.stavel-config/tooling.config.json'].toString('utf8'));
  assert.deepEqual(tooling.source.languages, ['python']);
});

for (const configurationHome of ['root', 'directory'] as const)
  test(`${configurationHome} serialization retains profile ownership through a later profile update`, (t) => {
    const f = philosophyPlanningFixture(t);
    f.manifest.profiles = [
      {
        id: 'library',
        configuration: {
          schemaVersion: 1,
          source: { roots: ['profile-src'], extensions: ['.py'] },
          rules: { 'line-width': { enabled: true, maxColumns: 2 }, encoding: true },
        },
      },
    ];
    f.advance('1.1.0');
    writePhilosophyFile(
      f.root,
      'stavel.config.json',
      JSON.stringify({ schemaVersion: 1, rules: { encoding: false } }),
    );
    applyPlan(
      requiredPhilosophyPlan(
        planPhilosophyPack({ ...f.options(), selections: [], profiles: ['library'] }),
      ),
    );
    const previous = resolveRepositoryConfiguration({
      root: f.root,
      packagedBaseline: { schemaVersion: 1 },
    });
    const config = structuredClone(previous.config);
    config.source = { ...config.source, extensions: ['.py'] };
    const desired = new Map<string, Buffer>();
    planConfigurationFiles({
      configurationHome,
      config,
      options: {},
      decisions: {},
      persistedDecisions: new Map(),
      normalizedAnswers: { answers: {}, configuration: { source: { extensions: ['.py'] } } },
      resolved: previous,
      desired,
      reasons: new Map(),
    } as unknown as PlanningContext);
    const policyName =
      configurationHome === 'root' ? 'stavel.config.json' : '.stavel-config/tooling.config.json';
    const authored = JSON.parse(desired.get(policyName)!.toString('utf8'));
    assert.equal(authored.source.roots, undefined);
    assert.equal(authored.rules['line-width'], undefined);
    assert.equal(authored.rules['file-length'], undefined);
    assert.equal(authored.rules.encoding, false);
    assert.deepEqual(authored.source.extensions, ['.py']);
    const changes = [...desired].map(([name, content]) => ({
      path: name,
      content: content as Buffer | null,
      reason: 'Serialize the reviewed configuration without inherited overrides',
    }));
    if (configurationHome === 'directory')
      changes.push({
        path: 'stavel.config.json',
        content: null,
        reason: 'Retire the reviewed root',
      });
    const serialization = mutationPlan({
      root: f.root,
      alignment: f.options().alignment,
      inputs: previous.inputs,
      changes,
    });
    const projected = plannedRepositoryConfiguration(serialization, { schemaVersion: 1 });
    assert.deepEqual(projected.source?.roots, ['profile-src']);
    assert.deepEqual(projected.rules?.['line-width'], { enabled: true, maxColumns: 2 });
    assert.equal(applyPlan(serialization, { dryRun: true }).ok, true);
    assert.equal(applyPlan(serialization).ok, true);
    f.manifest.profiles[0].configuration.source!.roots = ['updated-profile-src'];
    f.manifest.profiles[0].configuration.source!.extensions = ['.rb'];
    f.manifest.profiles[0].configuration.rules!['line-width'] = { enabled: true, maxColumns: 3 };
    f.manifest.profiles[0].configuration.rules!['file-length'] = { enabled: true, maxLines: 1 };
    f.advance('1.2.0');
    const request = { ...f.options('update'), selections: [], profiles: ['library'] };
    const review = planPhilosophyPack(request);
    assert.equal(review.state, 'review-required');
    if (review.state !== 'review-required') return;
    applyPlan(
      requiredPhilosophyPlan(
        planPhilosophyPack({
          ...request,
          semanticReviews: review.proposals.map((proposal) => ({
            id: proposal.id,
            target: proposal.target,
            sha256: proposal.reviewSha256,
            source: 'user:reviewed-profile-update',
          })),
        }),
      ),
    );
    const updated = resolveRepositoryConfiguration({
      root: f.root,
      packagedBaseline: { schemaVersion: 1 },
    });
    assert.deepEqual(updated.config.source?.roots, ['updated-profile-src']);
    assert.deepEqual(updated.config.source?.extensions, ['.py']);
    assert.deepEqual(updated.config.rules?.['line-width'], { enabled: true, maxColumns: 3 });
    assert.deepEqual(updated.config.rules?.['file-length'], { enabled: true, maxLines: 1 });
    assert.equal(updated.config.rules?.encoding, false);
    assert.equal(updated.provenance['source.roots'].layer, 'philosophy');
  });
