import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fixture } from '../philosophies/concept.fixture.js';
import { snapshot, sha } from '../configuration/configuration.fixture.js';
import { discoverChanges, publicReleaseSummary } from './release.service.js';
import { exportSkill } from '../export/export.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { fixture as isolatedSkills, plan } from '../managed-skills/managed-skills.fixture.js';
import { applyManagedSkills } from '../managed-skills/managed-skills.service.js';
import { pins } from '../philosophies/subject-pins.fixture.js';
import { planPhilosophyPack } from '../philosophies/philosophy-planning.service.js';
import { requiredPhilosophyPlan } from '../philosophies/philosophy-planning.fixture.js';
import { applyPlan } from '../migration/migration.service.js';
import { hash } from './release-data.service.js';

const manifest = {
  product: 'stavel',
  framework_version: '0.2.0',
  format: 2,
  entrypoint: 'AGENTS.md',
  framework_path: 'docs',
  track: 'existing',
  files: {},
  alignment: { confirmed: true, instruction: 'user:accepted-setup' },
  decisions: {
    'project.name': 'Reports',
    'project.intent': 'Support secure report downloads',
    'project.owner': 'team',
    'workflow.mode': 'bootstrap',
    'documentation.taxonomy': 'default',
    'documentation.audiences': 'public-and-internal',
    'documentation.lifecycle': 'default',
    'documentation.naming.style': 'kebab-case',
    'verification.commands': 'npm test',
    'tooling.modules': 'markdown-defaults',
    'verification.testPlacement': 'profile-default',
  },
};
test('A01 A04 A06 A15 A16 inspect fresh, partial and pinned local evidence without adoption', (t) => {
  const { root, write } = fixture(t);
  const fresh = discoverChanges({ root });
  assert.equal(fresh.coverage, 'complete');
  assert.equal(fresh.setup, 'fresh');
  assert.equal(fresh.items.length, 0);
  assert.deepEqual(snapshot(root), {});
  write('.stavel.json', JSON.stringify(manifest));
  const partial = discoverChanges({ root });
  assert.equal(partial.setup, 'partial');
  assert(partial.items.some((x) => x.id === 'adoption.lean'));
  write('AGENTS.md', 'private-sentinel');
  const base = JSON.stringify({ schemaVersion: 1, id: 'default', version: 3 });
  write('.stavel-config/base.json', base);
  write(
    '.stavel-config/stavel.config.json',
    JSON.stringify({
      schemaVersion: 1,
      baseline: { id: 'default', version: 3, path: 'base.json', sha256: sha(base) },
      topics: { workflow: 'workflow.json', philosophies: 'philosophies.json' },
    }),
  );
  write(
    '.stavel-config/philosophies.json',
    JSON.stringify({ schemaVersion: 1, philosophies: { packs: [] } }),
  );
  write(
    '.stavel-config/workflow.json',
    JSON.stringify({
      schemaVersion: 1,
      workflow: { releaseHints: false, issueTracking: { task: { enabled: true } } },
    }),
  );
  const before = snapshot(root);
  const report = discoverChanges({ root });
  assert.equal(report.coverage, 'complete', JSON.stringify(report.blockers));
  assert.equal(report.baseline?.sha256, sha(base));
  const governing = report.items.find((r) => r.id === 'philosophy.governing');
  assert(
    governing &&
      'recommended' in governing &&
      governing.recommended &&
      governing.configured === false,
  );
  assert.equal(report.alignment, 'complete', JSON.stringify(report.unresolved));
  const tracker = report.items.find((r) => r.id === 'tracking.exchange');
  assert(tracker && 'blockers' in tracker && !tracker.configured && tracker.blockers.length > 0);
  assert(report.items.some((r) => 'blockers' in r && r.blockers.includes('baseline-pinned')));
  assert(!JSON.stringify(report).includes('private-sentinel'));
  assert.deepEqual(snapshot(root), before);
});
test('A12 A24 notices never disguise owner refusal or bypass checks-only choices', (t) => {
  const { root, write } = fixture(t);
  write(
    'stavel.config.json',
    JSON.stringify({
      schemaVersion: 1,
      workflow: {
        releaseHints: false,
        context: { schemaVersion: 1, use: 'checks-only', mode: 'off' },
      },
    }),
  );
  const checks = discoverChanges({ root });
  assert.equal(checks.coverage, 'complete');
  assert.equal(checks.unresolved.length, 0);
  assert(!checks.items.some((r) => r.id === 'philosophy.governing'));
  write('stavel.lint.json', '{}');
  const before = snapshot(root);
  const blocked = discoverChanges({ root, view: 'recommended' });
  assert.equal(blocked.coverage, 'incomplete');
  assert(
    blocked.items.some((r) => 'action' in r && r.action === 'required' && r.id === 'lint.retired'),
  );
  assert.throws(
    () => resolveRepositoryConfiguration({ root, packagedBaseline: { schemaVersion: 1 } }),
    /retired/,
  );
  assert.deepEqual(snapshot(root), before);
});
test('A11 matching v2 decisions topic loads review history only on explicit discovery', (t) => {
  const { root, write } = fixture(t);
  const set = (name: string, data: unknown) =>
    write('.stavel-config/' + name, JSON.stringify(data));
  set('stavel.config.json', { schemaVersion: 1, topics: { decisions: 'decisions.json' } });
  set('decisions.json', { schemaVersion: 2, decisions: [], reviewRef: 'prior.json' });
  set('prior.json', { schemaVersion: 1, changeReviews: [] });
  write('.stavel.json', JSON.stringify(manifest));
  const first = discoverChanges({ root });
  assert.equal(first.coverage, 'complete');
  const e = first.items.find((r) => r.id === 'philosophy.governing')!;
  assert(e && 'semantics' in e);
  const body = {
    catalog: first.catalog,
    distribution: first.distribution,
    catalogDigest: first.catalogDigest,
    assessment: first.assessment,
    source: first.source,
    target: first.runtime,
    scope: first.scope,
    authority: 'decision:42',
    items: [
      {
        id: e.id,
        revision: e.revision,
        semantics: e.semantics,
        basis: e.basis,
        parents: [],
        decision: 'decline',
        reason: 'private rationale',
      },
    ],
  };
  set('prior.json', { schemaVersion: 1, changeReviews: [{ digest: hash(body), ...body }] });
  const before = snapshot(root);
  const live = discoverChanges({ root });
  assert.equal(live.coverage, 'complete');
  assert(!live.items.some((x) => x.id === e.id));
  const history = discoverChanges({ root, operation: 'history', decision: 'decline' });
  assert.equal(history.items.length, 1);
  assert(!JSON.stringify(history).includes('private rationale'));
  const all = discoverChanges({ root, view: 'all' });
  assert(all.items.some((x) => x.id === e.id && x.decision === 'decline'));
  assert.deepEqual(snapshot(root), before);
  set('prior.json', { schemaVersion: 2, changeReviews: [] });
  const unsupported = discoverChanges({ root });
  assert.equal(unsupported.coverage, 'incomplete');
  assert(unsupported.items.some((x) => x.id === e.id && x.decision === 'unreviewed'));
});

test('A20 A21 exported content and runtime identity are independent of proof and version', (t) => {
  const { root, directory } = fixture(t);
  const output = path.join(directory, 'portable');
  exportSkill({ output });
  const sourceRoot = path.join(output, 'assets/framework');
  assert.deepEqual(publicReleaseSummary(sourceRoot), publicReleaseSummary());
  const fixtureSource = isolatedSkills(t);
  fs.writeFileSync(
    path.join(fixtureSource.sourceRoot, 'VERSION'),
    publicReleaseSummary().target + '\n',
  );
  applyManagedSkills(
    plan({ ...fixtureSource, scope: 'project', projectRoot: root, hosts: ['codex'] }),
  );
  const current = discoverChanges({ root }),
    copy = discoverChanges({ root, sourceRoot });
  assert.equal(copy.coverage, 'complete');
  assert.equal(copy.distribution, current.distribution);
  const installed = current.installations?.find((x) => x.host === 'codex');
  assert(
    installed &&
      installed.version === current.runtime &&
      installed.freshness === 'different-content' &&
      installed.active === 'unknown',
  );
  assert.equal(copy.identity?.kind, 'standalone');
  assert(copy.installations?.every((i) => i.active === 'unknown'));
  const catalog = path.join(sourceRoot, 'config/changes.catalog.json');
  fs.writeFileSync(
    catalog,
    fs.readFileSync(catalog, 'utf8').replace('@worklogiq/stavel', 'unrelated'),
  );
  assert.equal(discoverChanges({ root, sourceRoot }).coverage, 'incomplete');
  assert.throws(() => publicReleaseSummary(sourceRoot));
});

test('A22 compare a local candidate by verified publisher, retain omissions and pin evidence', (t) => {
  const { root, packRoot, options, manifest, local, write, publish, text } = pins(t);
  const source = options().source;
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(options())));
  const reason = 'Local approved engineering principles.';
  local('choice.md', reason);
  const role = {
    id: 'org.intent',
    scope: 'org',
    role: 'governing',
    relation: 'bind',
    source: { kind: 'pack', lock: manifest.id, subject: 'tests', revision: source.revision },
    decision: { ref: 'choice.md', sha256: sha(reason) },
  };
  local(
    'stavel.config.json',
    JSON.stringify({
      schemaVersion: 1,
      philosophies: { packs: [], concepts: { schemaVersion: 1, bindings: [role] } },
    }),
  );
  write('tests.md', text + 'Check additional outcomes.\n');
  publish('2.0.0');
  const upstream = { packRoot, source: options().source };
  const before = snapshot(root);
  const report = discoverChanges({ root, upstream });
  assert.equal(report.coverage, 'complete', JSON.stringify(report.blockers));
  assert.equal(report.pack?.basis, 'publisher');
  assert(report.pack?.impacts.some((i) => i.reassess));
  assert(report.pack?.additions.some((a) => a.id === 'browser' && a.omitted));
  assert.equal(report.pack?.subjects.length, 2);
  assert.equal(report.pack?.activation, 'unchanged');
  const spoof = discoverChanges({
    root,
    upstream: { ...upstream, source: { ...upstream.source, repository: 'wrong/publisher' } },
  });
  assert.equal(spoof.coverage, 'incomplete');
  assert.deepEqual(snapshot(root), before);
});
