import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { discoverChanges, readCatalog } from '../distribution/release.service.js';
import { hash } from '../distribution/release-data.service.js';
import type { AnswersDocument } from '../framework.types.js';
import { prepareGuidedInit } from '../guided/guided.service.js';
import { loadManifest } from '../inspection/manifest.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { bootstrapCoverage, bootstrapReceipt } from './bootstrap-coverage.service.js';

const answers: AnswersDocument = {
  alignment: { confirmed: true, instruction: 'user:current-setup-only' },
  useDefaults: true,
  answers: {
    'project.name': 'Reports',
    'project.intent': 'Verify selected setup choices.',
    'source.languages': ['typescript'],
    'verification.commands': 'npm test',
    'product.audience': 'Library developers',
    'product.scope': 'One library',
    'product.outcomes': 'Maintain a tested library',
  },
  configuration: { schemaVersion: 1, workflow: { gitProtection: { enabled: false } } },
};

test('A15 checked setup records only current choices, never a blanket disposition', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-bootstrap-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const { catalog, catalogDigest } = readCatalog();
  const request = { target: root, track: 'greenfield' as const, answers };
  const { plan } = await prepareGuidedInit(request);
  assert(plan);
  assert.equal(plan.mode, 'bootstrap');
  applyPlan(plan, { dryRun: true });
  assert.deepEqual(fs.readdirSync(root), []);
  fs.writeFileSync(path.join(root, 'README.md'), 'Existing repository');
  const existing = await prepareGuidedInit(request);
  assert(existing.plan);
  assert.equal(existing.plan.decisions.bootstrap, undefined);
  fs.unlinkSync(path.join(root, 'README.md'));
  applyPlan(plan);
  const manifest = loadManifest(root)!;
  const coverage = bootstrapCoverage(manifest, catalog, catalogDigest);
  assert(coverage);
  assert.deepEqual(coverage, plan.decisions.bootstrap);
  const report = discoverChanges({ root });
  assert.equal(report.coverage, 'complete', JSON.stringify(report.blockers));
  assert.deepEqual(report.bootstrap, coverage);
  assert.equal(report.reviewCoverage, 'unknown');
  assert.equal(report.total, 0, JSON.stringify(report.items.map((r) => r.id)));
  const all = discoverChanges({ root, view: 'all' });
  assert(all.items.some((r) => r.id === 'philosophy.governing'));
  assert.equal(discoverChanges({ root, operation: 'history' }).total, 0);
  assert.equal(coverage.scope, 'repository');
  assert.deepEqual(coverage.presented, []);
  assert.deepEqual(coverage.explicit, []);
  assert(coverage.pending.includes('philosophy.governing'));
  assert(!coverage.pending.includes('adoption.lean'));
  assert(!coverage.pending.includes('lint.retired'));
  assert(!fs.existsSync(path.join(root, '.stavel-config/change-reviews.config.json')));
  assert.equal(
    bootstrapCoverage({ ...manifest, bootstrap: undefined }, catalog, catalogDigest),
    undefined,
  );
  assert.equal(bootstrapCoverage(manifest, catalog, 'a'.repeat(64)), undefined);
  assert.equal(
    bootstrapCoverage(
      { ...manifest, decisions: { 'workflow.mode': 'bootstrap' } },
      catalog,
      catalogDigest,
    ),
    undefined,
  );
  assert.equal(
    bootstrapCoverage({ ...manifest, track: 'existing' }, catalog, catalogDigest),
    undefined,
  );
});

test('setup distinguishes presented defaults, explicit grouped answers and deferrals', () => {
  const { catalog } = readCatalog();
  const entry = catalog.changes.find((change) => change.id === 'artifact.ownership')!;
  entry.questions = ['project.name', 'project.owner'];
  const catalogDigest = hash(catalog);
  const decisions = {
    'workflow.mode': 'bootstrap',
    'project.name': 'Reports',
    'project.owner': 'maintainer',
  };
  const manifest = {
    track: 'greenfield',
    framework_version: catalog.target,
    alignment: answers.alignment,
    decisions,
  };
  const assess = (input: AnswersDocument) => {
    const bootstrap = bootstrapReceipt(manifest, catalog, catalogDigest, input);
    return bootstrapCoverage({ ...manifest, bootstrap }, catalog, catalogDigest)!;
  };
  const defaults = assess(answers);
  assert.deepEqual(defaults.presented, [entry.id]);
  assert.deepEqual(defaults.explicit, []);
  assert(defaults.pending.includes(entry.id));
  const supplied = { ...answers, answers: { ...answers.answers, 'project.owner': 'maintainer' } };
  const selected = assess(supplied);
  assert.deepEqual(selected.explicit, [entry.id]);
  assert(!selected.pending.includes(entry.id));
  const deferred = assess({
    ...answers,
    answers: { ...answers.answers, 'project.owner': { status: 'deferred' } },
  });
  assert.deepEqual(deferred.explicit, []);
  const omitted = assess({ ...answers, answers: { ...answers.answers, 'project.owner': null } });
  assert.deepEqual(omitted.explicit, []);
});
