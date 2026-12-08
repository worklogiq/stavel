import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { digest } from '../filesystem/filesystem.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { philosophyLockPath } from './philosophy-lock.service.js';
import { preparePhilosophyPackInContext } from './philosophy-planning.service.js';
import {
  philosophyPlanningFixture,
  philosophyTemplate,
  requiredPhilosophyPlan,
  writePhilosophyFile,
} from './philosophy-planning.fixture.js';

test('internal preparation uses projected metadata and profile without writing pending files', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const configuration = resolveRepositoryConfiguration({
    root: fixture.root,
    packagedBaseline: locateDistribution().config,
  });
  configuration.baseline.version = 42;
  configuration.config.documentation = {
    ...configuration.config.documentation,
    metadata: { requiredFields: ['title', 'contextProof'] },
  };
  const options = fixture.options();
  assert.throws(() => preparePhilosophyPackInContext(options, { configuration }), /contextProof/);
  options.selections[0].template = philosophyTemplate.replace(
    'title: "Local design"',
    'title: "Local design"\ncontextProof: "Actual projected policy"',
  );
  const plan = requiredPhilosophyPlan(preparePhilosophyPackInContext(options, { configuration }));
  assert.equal(plan.profileVersion, 'default@42');
  assert.deepEqual(fs.readdirSync(fixture.root), []);
  assert.equal(plan.inputs['.stavel-config/stavel.config.json'], null);
});

test('internal preparation refuses stale configuration preimages and another target context', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const configuration = resolveRepositoryConfiguration({
    root: fixture.root,
    packagedBaseline: locateDistribution().config,
  });
  writePhilosophyFile(fixture.root, '.stavel-config/stavel.config.json', '{}\n');
  assert.throws(
    () => preparePhilosophyPackInContext(fixture.options(), { configuration }),
    /stale philosophy configuration input/,
  );
  configuration.root = fixture.packRoot;
  assert.throws(
    () => preparePhilosophyPackInContext(fixture.options(), { configuration }),
    /another target/,
  );
  assert.equal(fs.existsSync(path.join(fixture.root, philosophyLockPath)), false);
});

test('projected authored link context uses pending bytes but binds actual current preimages', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const guide = 'docs/internal/guide.md';
  const original = '# Old guide\n';
  writePhilosophyFile(fixture.root, guide, original);
  const configuration = resolveRepositoryConfiguration({
    root: fixture.root,
    packagedBaseline: locateDistribution().config,
  });
  const options = fixture.options();
  options.selections[0].template += '\n[Pending guide](../guide.md#pending-guide)\n';
  const projectedFiles = new Map([[guide, Buffer.from('# Pending guide\n')]]);
  const plan = requiredPhilosophyPlan(
    preparePhilosophyPackInContext(options, { configuration, projectedFiles }),
  );
  assert.equal(plan.inputs[guide], digest(original));
  assert.equal(
    plan.operations.some((item) => item.path === guide),
    false,
  );
  assert.equal(fs.readFileSync(path.join(fixture.root, guide), 'utf8'), original);
  writePhilosophyFile(fixture.root, guide, '# Concurrent actual edit\n');
  assert.throws(() => applyPlan(plan), /stale plan/);
  assert.equal(fs.existsSync(path.join(fixture.root, philosophyLockPath)), false);
});

test('projected indexed directories work before creation and bind the absent document', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const guide = 'docs/internal/reference/index.md';
  const options = fixture.options();
  options.selections[0].template += '\n[Reference](../reference/#reference)\n';
  const configuration = resolveRepositoryConfiguration({
    root: fixture.root,
    packagedBaseline: locateDistribution().config,
  });
  const plan = requiredPhilosophyPlan(
    preparePhilosophyPackInContext(options, {
      configuration,
      projectedFiles: new Map([[guide, Buffer.from('# Reference\n')]]),
    }),
  );
  assert.equal(plan.inputs[guide], null);
  assert.deepEqual(fs.readdirSync(fixture.root), []);
});

test('semantic review binds effective projected policy and used pending documentation bytes', (t) => {
  const fixture = philosophyPlanningFixture(t);
  writePhilosophyFile(fixture.root, fixture.target, '# Original policy\n');
  const guide = 'docs/internal/guide.md';
  const options = fixture.options();
  options.selections[0].template += '\n[Pending guide](../guide.md#guide)\n';
  const configuration = resolveRepositoryConfiguration({
    root: fixture.root,
    packagedBaseline: locateDistribution().config,
  });
  const projectedFiles = new Map([[guide, Buffer.from('# Guide\n\nFirst pending text.\n')]]);
  const proposal = preparePhilosophyPackInContext(options, { configuration, projectedFiles });
  assert.equal(proposal.state, 'review-required');
  if (proposal.state !== 'review-required') return;
  options.semanticReviews = [
    {
      id: 'design',
      target: fixture.target,
      sha256: proposal.proposals[0].reviewSha256,
      source: 'user:accepted-exact-projected-policy',
    },
  ];
  assert.equal(
    preparePhilosophyPackInContext(options, { configuration, projectedFiles }).state,
    'preview',
  );
  projectedFiles.set(guide, Buffer.from('# Guide\n\nDifferent pending requirement.\n'));
  assert.equal(
    preparePhilosophyPackInContext(options, { configuration, projectedFiles }).state,
    'review-required',
  );
  projectedFiles.set(guide, Buffer.from('# Guide\n\nFirst pending text.\n'));
  configuration.config.documentation = {
    ...configuration.config.documentation,
    defaultAudience: 'public',
  };
  assert.equal(
    preparePhilosophyPackInContext(options, { configuration, projectedFiles }).state,
    'review-required',
  );
});

test('projected context rejects unsafe paths, invalid bytes, bounds and competing drafts', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const configuration = resolveRepositoryConfiguration({
    root: fixture.root,
    packagedBaseline: locateDistribution().config,
  });
  for (const [name, bytes] of [
    ['../outside.md', Buffer.from('# Unsafe\n')],
    ['docs/policy.json', Buffer.from('{}\n')],
    ['docs/invalid.md', Buffer.from([0xff])],
    ['docs/large.md', Buffer.alloc(1024 * 1024 + 1, 65)],
    [fixture.target, Buffer.from('# Competing generic policy\n')],
    ['tools/vendor/philosophies/other/source.md', Buffer.from('# Unverified source\n')],
  ] as Array<[string, Buffer]>) {
    assert.throws(() =>
      preparePhilosophyPackInContext(fixture.options(), {
        configuration,
        projectedFiles: new Map([[name, bytes]]),
      }),
    );
  }
  assert.deepEqual(fs.readdirSync(fixture.root), []);
});

test('projected context refuses junctions and case-fold collisions without following them', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const configuration = resolveRepositoryConfiguration({
    root: fixture.root,
    packagedBaseline: locateDistribution().config,
  });
  const prepare = (projectedFiles: Map<string, Buffer>) =>
    preparePhilosophyPackInContext(fixture.options(), { configuration, projectedFiles });
  assert.throws(
    () =>
      prepare(
        new Map([
          ['docs/guide.md', Buffer.from('# Guide\n')],
          ['docs/Guide.md', Buffer.from('# Conflicting guide\n')],
        ]),
      ),
    /collision/,
  );
  assert.throws(
    () =>
      prepare(
        new Map(
          Array.from({ length: 4097 }, (_, index) => [
            `docs/guide-${index}.md`,
            Buffer.from('# Guide\n'),
          ]),
        ),
      ),
    /file count limit/,
  );
  fs.mkdirSync(path.join(fixture.root, 'docs'));
  fs.symlinkSync(fixture.packRoot, path.join(fixture.root, 'docs/linked'), 'junction');
  assert.throws(
    () => prepare(new Map([['docs/linked/guide.md', Buffer.from('# Linked guide\n')]])),
    /symlink|junction/,
  );
  assert.equal(fs.existsSync(path.join(fixture.packRoot, 'guide.md')), false);
  assert.equal(fs.existsSync(path.join(fixture.root, philosophyLockPath)), false);
});
