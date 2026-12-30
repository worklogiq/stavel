import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { fixture, snapshot, write } from '../configuration/configuration.fixture.js';
import { fixturePlan } from '../migration/migration.fixture.js';
import { applyPlan, rollbackMigration } from '../migration/migration.service.js';
import { inspectRepository } from './repository-inspection.service.js';

const config = 'stavel.config.json';
const product = {
  id: 'reports',
  role: 'product',
  path: 'docs',
  canonical: { 'artifact.product-overview': 'docs/book.md' },
};
const owner = { id: 'exports', role: 'capability', parent: 'reports', path: 'docs/exports' };
const roleDocument =
  '# Book\n\n## Intent\nServe reports.\n\n## Design\nReject revoked sessions.\n\n## Tests\nCheck both roles.\n';
const declaration = {
  schemaVersion: 1,
  id: 'exports',
  parent: 'reports',
  maturity: 'active',
  activation: 'decision:2026-03-22',
  surfaces: ['service-api'],
  roles: {
    product: { owner: 'reports', ref: 'docs/book.md#intent' },
    design: { ref: 'docs/book.md#design' },
    'test-plan': { ref: 'docs/book.md#tests' },
  },
};
function setup(t: test.TestContext) {
  const { directory, root } = fixture();
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const configure = (...owners: unknown[]) =>
    write(root, config, { schemaVersion: 1, documentation: { roots: ['docs'], owners } });
  const inspect = (scope?: string) =>
    inspectRepository({ root, scope, sourceRoot: process.cwd() }).capabilities;
  return { root, configure, inspect };
}

test('physical and inline declarations resolve identical coverage without claiming completion', (t) => {
  const { root, configure, inspect } = setup(t);
  write(root, 'docs/book.md', roleDocument);
  configure(product, { ...owner, declaration });
  const before = snapshot(root);
  const inline = inspect();
  assert.deepEqual(snapshot(root), before);
  configure({ ...product, canonical: {} }, { ...owner, declaration });
  const unbound = inspect().owners[0];
  assert.deepEqual(unbound.roles.product.findings, ['unbound upstream role reports.product']);
  assert.equal(unbound.roles.product.location, 'missing');
  assert.ok(unbound.gaps.includes('product'));
  configure(product, { ...owner, declaration });
  const manifest = 'docs/exports/capability.manifest.json';
  write(root, manifest, declaration);
  assert.throws(() => inspect(), /competing manifest/);
  configure(product, { ...owner, manifest });
  const physical = inspect();
  for (const report of [inline, physical]) {
    const item = report.owners.find((o) => o.id === 'exports')!;
    assert.equal(item.roles.product.location, 'inherited');
    assert.equal(item.roles.design.location, 'present');
    assert.equal(item.roles['test-plan'].location, 'present');
    assert.equal(item.roles.requirements.location, 'missing');
    assert.deepEqual(item.gaps, ['requirements']);
    assert.deepEqual(report.activeGaps, ['exports']);
    for (const key of ['ready', 'status', 'complete']) assert(!Object.hasOwn(item, key));
  }
  assert.deepEqual(inline.owners[0].roles, physical.owners[0].roles);
  write(
    root,
    'docs/book.md',
    roleDocument.replace('## Tests', '## Renamed').replace('Reject revoked sessions.', 'TBD'),
  );
  const changed = inspect().owners[0];
  assert.deepEqual(changed.gaps, ['requirements', 'design', 'test-plan']);
  assert.deepEqual(changed.roles.design.findings, ['placeholder']);
  assert.deepEqual(changed.roles['test-plan'].findings, ['missing section']);
  assert.notEqual(changed.roles.design.sha256, physical.owners[0].roles.design.sha256);
  write(root, 'docs/book.md', roleDocument + '\n## Design\nSecond claim.\n');
  assert.throws(() => inspect(), /ambiguous section/);
});

test('flat and domain sources behind a placeholder are candidates even without a registered owner', (t) => {
  const { root, inspect } = setup(t);
  write(root, 'docs/index.md', '# Capabilities\n\nPlaceholder.\n');
  write(root, 'packages/lib/package.json', { name: 'lib' });
  for (let i = 0; i < 41; i++) {
    const base = i % 2 ? 'docs/domain/sales' : 'docs';
    write(root, base + '/area' + i + '.design.md', '# Area ' + i + '\n\nA behavior.\n');
  }
  const report = inspect();
  assert.equal(report.candidates.filter((c) => c.kind === 'design' && !c.owners.length).length, 41);
  assert.equal(report.candidates.find((c) => c.kind === 'index')!.placeholder, true);
  assert.deepEqual(
    report.candidates.filter((c) => c.kind === 'package').map((c) => c.path),
    ['packages/lib/package.json'],
  );
  assert.deepEqual(report.owners, []);
  assert.equal(report.workState, 'missing');
});

test('four of six owners distinguish active and proposed declarations from package evidence', (t) => {
  const { root, configure, inspect } = setup(t);
  const owners = [];
  for (let i = 1; i <= 6; i++) {
    const id = 'item' + i,
      path = 'docs/' + id,
      manifest = path + '/capability.manifest.json';
    write(root, manifest, {
      schemaVersion: 1,
      id,
      maturity: i % 3 ? 'active' : 'proposal',
      activation: i % 3 ? 'decision:42' : undefined,
      owns: i < 4 ? ['packages/lib/src', 'packages/other/src/**'] : [],
    });
    if (i <= 4) owners.push({ id, path, role: 'capability', manifest });
  }
  configure(...owners);
  write(root, 'packages/lib/src/code.ts', 'export {}');
  write(root, 'packages/other/src/file.ts', 'export {}');
  write(root, 'packages/lib/package.json', { name: 'lib' });
  const report = inspect();
  assert.equal(report.owners.length, 4);
  assert.deepEqual(report.activeGaps, ['item1', 'item2', 'item4']);
  assert.deepEqual(report.proposals, ['item3']);
  assert.match(report.owners[2].findings.join(' '), /observed/);
  assert.deepEqual(report.findings, [
    'unregistered active candidate docs/item5/capability.manifest.json',
    'unregistered proposal candidate docs/item6/capability.manifest.json',
  ]);
  assert.deepEqual(
    report.overlaps.map((o) => o.owners),
    [
      ['item1', 'item2', 'item3'],
      ['item1', 'item2', 'item3'],
    ],
  );
});

test('alternate and nested feature gaps propagate only through the accountable capability', (t) => {
  const { root, configure, inspect } = setup(t);
  write(root, 'docs/book.md', roleDocument);
  const features = [
    {
      id: 'exports.csv',
      parent: 'exports',
      home: 'docs/features/csv',
      roles: { design: { owner: 'exports', ref: 'docs/book.md#design' } },
    },
    { id: 'exports.pdf', parent: 'exports', home: 'docs/exports/pdf' },
  ];
  configure(product, {
    ...owner,
    alternateRoots: ['docs/features'],
    declaration: { ...declaration, features },
  });
  const { owners } = inspect();
  assert.deepEqual(owners[0].findings, [
    'unresolved feature exports.csv',
    'unresolved feature exports.pdf',
  ]);
  assert.equal(owners[1].roles.design.location, 'inherited');
  assert.equal(owners[2].roles.design.location, 'missing');
  assert.deepEqual(owners[3].findings, []);
});

test('independent scopes keep mapped behavior separate from presentation and offline references', (t) => {
  const { root, inspect } = setup(t);
  const scopes = ['api', 'web'].map((id) => {
    const path = 'projects/' + id;
    const roles = {
      design: { ref: path + '/guide.md' },
      requirements: { ref: 'ticket:42', authority: 'team', revision: 'd'.repeat(40) },
    };
    const entry = {
      id,
      path,
      role: 'capability',
      declaration: { schemaVersion: 1, id, maturity: 'active', roles },
    };
    write(root, path + '/guide.md', '# Guide\nA local decision.\n');
    write(root, path + '/other.design.md', '# Other\nA design.\n');
    return {
      id,
      path,
      configuration: { schemaVersion: 1, documentation: { roots: [path], owners: [entry] } },
    };
  });
  write(root, config, { schemaVersion: 1, workflow: { scopes } });
  for (const id of ['api', 'web']) {
    const report = inspect(id),
      item = report.owners[0];
    assert.deepEqual(
      report.owners.map((o) => o.id),
      [id],
    );
    assert.equal(item.roles.requirements.location, 'external');
    assert.deepEqual(item.roles.requirements.findings, ['external evidence unverifiable offline']);
    assert.equal(item.roles.design.location, 'present');
    assert.deepEqual(
      report.candidates.map((c) => c.path),
      ['projects/' + id + '/other.design.md'],
    );
    assert.ok(item.findings.includes('unverified activation decision'));
  }
});

test('qualified work hints resolve one namespace and only exact tracker backlinks appear in discovery', (t) => {
  const { root, inspect, configure } = setup(t);
  configure(product, {
    ...owner,
    declaration: {
      ...declaration,
      workRefs: ['exports:W1', 'W1', 'absent'],
      deliveries: ['D1', 'D2'],
    },
  });
  write(root, 'docs/book.md', roleDocument);
  write(root, 'docs/work-index.json', {
    schemaVersion: 2,
    capabilities: ['exports', 'other'].map((id) => ({ id, statusFile: id + '/status.json' })),
  });
  for (const id of ['exports', 'other']) {
    write(root, 'docs/' + id + '/status.json', {
      schemaVersion: 2,
      capabilityId: id,
      owner: 'team',
      title: id,
      updated: '2026-06-01',
      items: [
        {
          id: 'W1',
          title: 'Test',
          record: 'record.md',
          tracker: 'tracker.md',
          phase: 'implementation',
          status: 'active',
          mode: 'EXECUTE',
          implementationStatus: 'not-started',
          nextAction: 'Review',
          blockers: [],
          history: [],
        },
      ],
    });
    write(root, 'docs/' + id + '/record.md', '# Source\n');
    write(root, 'docs/' + id + '/tracker.md', '# Tracker\n');
  }
  const manifest = 'docs/exports/packet.manifest.json';
  write(root, manifest, {
    schemaVersion: 2,
    id: 'D1',
    macro: 'docs/exports/tracker.md',
    selection: { capabilityId: 'exports', itemId: 'W1' },
  });
  const report = inspect();
  assert.deepEqual(report.owners[0].work, ['W1']);
  assert.deepEqual(report.owners[0].deliveries, ['D1']);
  assert.deepEqual(report.owners[0].findings, [
    'stale or ambiguous work hint W1',
    'stale or ambiguous work hint absent',
    'stale or ambiguous delivery hint D2',
  ]);
  assert.deepEqual(report.findings, ['active work has unregistered owner other']);
  write(root, manifest, { schemaVersion: 2, id: 'D1', macro: 'docs/exports/other.md' });
  assert.deepEqual(inspect().owners[0].deliveries, []);
});

test('guarded restoration reverts only selected bindings and refuses a concurrent owner edit', (t) => {
  const { root, configure, inspect } = setup(t);
  configure(product, owner);
  write(root, 'docs/book.md', roleDocument);
  const before = snapshot(root);
  const updated = JSON.stringify({
    schemaVersion: 1,
    documentation: { roots: ['docs'], owners: [product, { ...owner, declaration }] },
  });
  const plan = fixturePlan(
    root,
    [{ kind: 'update', path: config, value: updated }],
    ['docs/book.md'],
  );
  assert.equal(applyPlan(plan, { dryRun: true }).changed, 1);
  assert.deepEqual(snapshot(root), before);
  const journal = applyPlan(plan).journal!;
  assert.deepEqual(inspect().activeGaps, ['exports']);
  write(root, config, updated + '\n');
  const concurrent = snapshot(root);
  assert.throws(() => rollbackMigration({ root, journal }), /user work changed/);
  assert.deepEqual(snapshot(root), concurrent);
  write(root, config, updated);
  assert.equal(rollbackMigration({ root, journal }).state, 'rolled-back');
  for (const [name, bytes] of Object.entries(before)) assert.equal(snapshot(root)[name], bytes);
  assert.deepEqual(inspect().activeGaps, []);
  assert.equal(inspect().owners[1].roles.product.location, 'present');
});
