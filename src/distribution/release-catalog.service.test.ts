import test from 'node:test';
import assert from 'node:assert/strict';
import { publicReleaseSummary } from './release.service.js';
import { releaseJson, includes, hash, compare } from './release-data.service.js';
import {
  validateCatalog,
  matches,
  semantics,
  type ReleaseEntry,
  type ReleaseCatalog,
} from './release-catalog.service.js';
import { projectRelease } from './release-projection.service.js';
import { readReviewHistory, eventId } from './release-history.service.js';
import { assetDelivery } from './asset-delivery.service.js';
import { locateDistribution } from './distribution.service.js';
const catalog = (): ReleaseCatalog => {
  const { changes, source, target, catalog, supportedFrom } = publicReleaseSummary();
  return { schemaVersion: 1, changes, source, target, revision: catalog, supportedFrom };
};
const refs = (c: ReleaseCatalog) => ({
  target: c.target,
  questions: new Set<string>(),
  docs: new Set(c.changes.flatMap((e) => e.docs)),
});

test('A25 candidate matrix, typed routes, foreign source and mixed semantic versions', () => {
  const c = catalog(),
    r = refs(c);
  const dist = locateDistribution(),
    asset = dist.catalog.assets.find((a) => a.source === 'config/changes.catalog.json')!;
  assert.equal(assetDelivery(dist.catalog, asset, 'repository'), undefined);
  assert.equal(assetDelivery(dist.catalog, asset, 'skill')?.selection, 'core');
  for (const current of ['0.2.0', '0.3.0', '0.4.0']) assert(includes(c.supportedFrom, current));
  assert(compare('0.10.0', '0.9.9') > 0);
  assert.throws(() => includes(c.supportedFrom, '0.3.1-alpha'));
  const editorial = structuredClone(c);
  editorial.changes[0].title += '.';
  validateCatalog(editorial, r, c);
  for (const modify of [
    (v: ReleaseCatalog) => (v.source = 'spoof'),
    (v) => (v.schemaVersion = 2),
    (v) => v.changes.push({ ...v.changes[0] }),
    (v) => (v.changes[0].action = 'required'),
    (v) => (v.changes[0].when = { scope: '../escape' }),
    (v) => (v.changes[0].when = { eval: 'alert()' }),
    (v) => (v.changes[0].options = [{ id: 'bad', route: 'https://host' }]),
    (v) => (v.changes[0].questions = ['unknown']),
    (v) => (v.changes[0].docs = ['absent']),
    (v) => (v.changes[0].requires = ['absent']),
    (v) => (v.changes[0].title = 'hidden\u001b[1A'),
    (v) => (v.changes[0].compatibility = 'breaking'),
    (v) => (v.changes[0].when = { use: 'checks-only' }),
    (v) => (v.changes[0].targetRange = '>=0.5.0 <0.2.0'),
    (v) => (v.changes[0].requires = null),
    (v) => {
      v.changes[0].requires = [v.changes[1].id];
      v.changes[1].supersedes = [v.changes[0].id];
    },
    (v) => {
      v.changes[1].replaces = v.changes[0].id;
      v.changes[2].replaces = v.changes[0].id;
    },
  ] as ((v: any) => unknown)[]) {
    const bad = structuredClone(c);
    modify(bad);
    assert.throws(() => validateCatalog(bad, r, c), String(modify));
  }
  for (const name of ['question', 'subject', 'control']) {
    const bad = structuredClone(c);
    bad.changes[0].when = { [name]: 'not-on-file' };
    assert.throws(() => validateCatalog(bad, r));
  }
  for (const bytes of [
    Buffer.from([255]),
    Buffer.from('{"id":1,"\\u0069d":2}'),
    Buffer.from(JSON.stringify('a'.repeat(4097))),
    Buffer.alloc(4 * 1024 * 1024 + 1),
    Buffer.from('['.repeat(13) + ']'.repeat(13)),
  ])
    assert.throws(() => releaseJson(bytes));
  assert.equal(matches({ packs: true, use: 'engineering' }, { use: 'checks-only' }), 'no');
  assert.equal(matches({ packs: true, use: 'engineering' }, { use: 'engineering' }), 'unknown');
});

test('A05 skipped releases carry required conversions while replacing obsolete advice', () => {
  const c = catalog();
  c.target = '0.7.0';
  c.supportedFrom = '>=0.2.0 <0.8.0';
  function entry(id: string, introduced: string, old?: string): ReleaseEntry {
    return {
      ...c.changes[1],
      action: 'optional',
      targetRange: '>=0.5.0 <0.8.0',
      when: {},
      id,
      introduced,
      fromRange: c.supportedFrom,
      replaces: old,
    };
  }
  const step = (id: string, start: string, requires: string[]): ReleaseEntry => ({
    ...entry(id, start),
    kind: 'migration',
    action: 'required',
    enforcement: 'migration.plan',
    requires,
    migration: {
      operation: 'apply',
      transition: 'baseline.upgrade',
      verify: 'verify',
      recover: 'rollback',
    },
    options: [{ id: 'inspect', route: 'migrate.plan' }],
  });
  c.changes = [
    entry('new', '0.7.0', 'middle'),
    entry('middle', '0.6.0', 'old'),
    entry('old', '0.5.0'),
    step('second', '0.6.0', ['first']),
    step('first', '0.5.0', []),
  ];
  c.changes[0].requires = ['second'];
  const run = (origin: string) =>
    projectRelease(c, validateCatalog(c, refs(c)), {
      origin,
      facts: {},
      events: [],
      scope: 'repository',
      configured: {},
      blockers: {},
    });
  for (const origin of ['0.2.0', '0.6.0', '0.7.0']) {
    const rows = run(origin);
    assert(rows.find((r) => r.id === 'second')!.blockers.includes('unresolved-prerequisite:first'));
    assert(rows.find((r) => r.id === 'new')!.blockers.includes('unresolved-prerequisite:second'));
    assert.deepEqual(
      rows.filter((r) => r.pending).map((r) => r.id),
      ['first', 'second', 'new'],
    );
    assert.deepEqual(
      rows.filter((r) => r.supersededBy).map((r) => r.id),
      ['old', 'middle'],
    );
  }
  c.changes[4].when = { baseline: 'default@3' };
  c.changes[3].when = { baseline: 'default@4' };
  const pinned = (baseline: string, verified = true) =>
    projectRelease(c, validateCatalog(c, refs(c)), {
      origin: '0.2.0',
      scope: 'repository',
      facts: { baseline },
      pinnedBaseline: verified ? baseline : undefined,
      events: [],
      configured: {},
      blockers: {},
    }).find((r) => r.id === 'new')!;
  assert(pinned('default@3').blockers.length);
  assert(pinned('default@4').blockers.length);
  assert(pinned('custom@5').blockers.length);
  assert(pinned('default@5', false).blockers.length);
  assert.deepEqual(pinned('default@5').blockers, []);
  c.changes.splice(3, 1);
  assert.throws(() => run('0.2.0'), /prerequisite/);
});

test('A11 review tips retain history, conflicts and parent identity without guessing authority', () => {
  const c = catalog(),
    e = c.changes.find((v) => v.id === 'philosophy.governing')!;
  const scope = 'repository';
  const project = (batches: unknown[]) =>
    projectRelease(c, [e], {
      origin: c.target,
      scope,
      facts: { philosophies: true },
      events: readReviewHistory(
        Buffer.from(JSON.stringify({ schemaVersion: 1, changeReviews: batches })),
        c,
      ),
      configured: {},
      blockers: {},
    })[0];
  const item = {
    id: e.id,
    revision: e.revision,
    semantics: semantics(e),
    basis: project([]).basis,
    parents: [],
    decision: 'decline',
    reason: 'Local policy',
  };
  const batch = (data: unknown, target = c.target) => {
    const body = {
      source: c.source,
      scope,
      target,
      catalog: c.revision,
      distribution: hash(1),
      catalogDigest: hash(c),
      assessment: hash(2),
      authority: 'decision:42',
      items: [data],
    };
    return { digest: hash(body), ...body };
  };
  assert.throws(() => project([batch(item, '0.0.0')]), /invalid review event/);
  assert.throws(() => project([batch(item, '0.3.0')]), /invalid review event/);
  const decline = batch(item),
    adopt = batch({ ...item, decision: 'adopt', option: 'bind' });
  assert.equal(project([decline, decline]).pending, false);
  assert.equal(project([adopt, decline]).decision, 'conflict');
  assert.equal(project([decline, adopt]).decision, 'conflict');
  const join = batch({ ...item, parents: [adopt, decline].map((b) => eventId(b.digest, item.id)) });
  assert.equal(project([join, decline, adopt]).settled, true);
  assert.throws(() => project([join, adopt]), /parent/);
  assert.throws(() => project([batch({ ...item, semantics: hash(3) })]), /semantics/);
  e.title += '.';
  assert(project([decline]).settled);
  e.revision++;
  assert(project([decline]).pending);
});
