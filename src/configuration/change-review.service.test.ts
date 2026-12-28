import assert from 'node:assert/strict';
import test from 'node:test';
import path from 'node:path';
import fs from 'node:fs';
import { snapshot } from './configuration.fixture.js';
import {
  applyChangeReview,
  previewChangeReview,
  mergeReviewHistories,
  previewAdoption,
} from './change-review.service.js';
import { discoverChanges } from '../distribution/release.service.js';
import { reviewFixture, charter, sibling } from './change-review.fixture.js';
import { resumeMigration, rollbackMigration, applyPlan } from '../migration/migration.service.js';
import { readJournal } from '../migration/journal.service.js';
import { hash } from '../distribution/release-data.service.js';

test('A03 A16 group decisions require current authority and preserve siblings, clone coverage and replay', (t) => {
  const { root, directory, preview, approve, topic, history, read, request } = reviewFixture(t);
  const before = snapshot(root);
  const p = preview(request(), request(sibling, 'evaluate'));
  assert.equal(p.state, 'preview');
  assert.deepEqual(
    p.effects.map((x) => x.path),
    [history, topic],
  );
  const run = () => applyChangeReview({ root, preview: p });
  assert.throws(run, /approval/);
  approve(p, [], true);
  assert.throws(run, /approval/);
  assert.deepEqual(snapshot(root), before);
  approve(p);
  const applied = run();
  assert.equal(applied.changed, 2);
  assert.equal(JSON.parse(read(topic).toString()).reviewRef, 'change-reviews.config.json');
  const stable = snapshot(root);
  assert.equal(run().changed, 0);
  assert.equal(preview().state, 'unchanged');
  assert.deepEqual(snapshot(root), stable);
  const view = discoverChanges({ root });
  assert.equal(view.coverage, 'complete', JSON.stringify(view.blockers));
  assert(!view.items.some((i) => i.id === charter));
  assert(view.items.some((i) => i.id === sibling));
  const clone = path.join(directory, 'clone');
  fs.cpSync(root, clone, { recursive: true });
  delete process.env.STAVEL_CHANGE_REVIEW_AUTHORITY;
  const copy = discoverChanges({ root: clone });
  assert.equal(copy.coverage, 'complete');
  assert(!copy.items.some((i) => i.id === charter));
  assert.equal(discoverChanges({ root: clone, operation: 'history' }).total, 2);
});

test('A14 A17 interrupted history cannot be adopted or recovered through a weaker writer', (t) => {
  const { root, preview, approve, topic, read, set, history } = reviewFixture(t);
  const original = read(topic);
  const p = preview();
  approve(p);
  const fail = () => applyChangeReview({ root, preview: p }, { failAfterOperations: 1 });
  assert.throws(fail, /injected/);
  const lock = () => JSON.parse(read('.stavel/runtime/writer.lock').toString());
  const journal = lock().journal;
  const opts = { root, journal, approvedChangeReview: p.approval! };
  const plan = readJournal(root, journal).journal.plan;
  assert.equal(plan.schemaVersion, 6);
  assert.throws(() => applyPlan(plan));
  assert.throws(() => resumeMigration({ root, journal }));
  assert.equal(discoverChanges({ root }).coverage, 'incomplete');
  assert.throws(() => preview(), /journal/);
  approve(p, [], true);
  assert.throws(() => resumeMigration(opts), /approval/);
  approve(p);
  const expected = read(history);
  set(history, { schemaVersion: 1, changeReviews: [] });
  assert.throws(() => resumeMigration(opts));
  assert.throws(() => rollbackMigration(opts));
  fs.writeFileSync(path.join(root, history), expected);
  rollbackMigration(opts);
  assert(read(topic).equals(original));
  assert(!fs.existsSync(path.join(root, history)));
  assert.throws(fail, /injected/);
  resumeMigration({ ...opts, journal: lock().journal });
  const resumed = snapshot(root);
  assert.equal(applyChangeReview({ root, preview: p }).state, 'already-recorded');
  assert.deepEqual(snapshot(root), resumed);
  assert.equal(discoverChanges({ root, operation: 'history' }).total, 1);
});

test('A18 preserve branch union, missing trusted leaves and a material join even for an identical disposition', (t) => {
  const { root, preview, approve, topic, history, read, set, request } = reviewFixture(t);
  const decline = preview(),
    adopt = preview(request(charter, 'adopt'));
  const branch = (p: typeof decline) =>
    Buffer.from(JSON.stringify({ schemaVersion: 1, changeReviews: [p.batch] }));
  const a = branch(decline),
    b = branch(adopt);
  const union = mergeReviewHistories([a, b]);
  assert.deepEqual(union, mergeReviewHistories([b, a, Buffer.from(b)]));
  const parents = [decline.batch!.digest, adopt.batch!.digest];
  set(topic, { schemaVersion: 2, reviewRef: 'change-reviews.config.json', decisions: [] });
  set(history, JSON.parse(a.toString()));
  approve(decline, parents);
  assert.throws(() => preview());
  fs.writeFileSync(path.join(root, history), union);
  const evalOnly = preview(request(charter, 'evaluate'));
  assert.equal(evalOnly.batch!.items[0].parents.length, 2);
  approve(evalOnly, parents);
  applyChangeReview({ root, preview: evalOnly });
  const conflict = discoverChanges({ root, operation: 'explain', id: charter });
  assert.equal(conflict.items[0].decision, 'conflict');
  const join = preview();
  assert.equal(join.batch!.items[0].parents.length, 2);
  approve(join, parents);
  assert.equal(applyChangeReview({ root, preview: join }).changed, 1);
  assert.equal(JSON.parse(read(history).toString()).changeReviews.length, 4);
  assert.equal(preview().state, 'unchanged');
});

test('A11 modified previews, changed context and invalid groups do not record partial decisions', (t) => {
  const { root, input, request, approve, preview, write } = reviewFixture(t);
  for (const items of [
    [request(), request()],
    [request(), { ...request(sibling), basis: hash('stale') }],
    [request(), { ...request(sibling, 'adopt'), option: 'unknown' }],
    [{ ...request(), reason: 'token=secret' }],
  ]) {
    assert.throws(() => previewChangeReview({ root, input: input(...items) }));
  }
  const p = preview();
  approve(p);
  const changed = structuredClone(p);
  changed.input.items[0].decision = 'defer';
  assert.throws(() => applyChangeReview({ root, preview: changed }));
  write('other.md', 'Changed review evidence.');
  const before = snapshot(root);
  assert.throws(() => applyChangeReview({ root, preview: p }), /Stale/);
  assert.deepEqual(snapshot(root), before);
  assert.equal(previewAdoption({ root, all: true }).authorized, false);
});

test('replay binds the complete request including settled choices in a mixed group', (t) => {
  const { root, request, preview, approve, history, read, input } = reviewFixture(t);
  const first = preview();
  const run = (p: typeof first) => applyChangeReview({ root, preview: p }).state;
  approve(first);
  assert.equal(run(first), 'recorded');
  const stable = snapshot(root);
  const extra = request(sibling, 'evaluate');
  assert.throws(() => run({ ...first, input: input(request(), extra) }), /replay/);
  assert.throws(() => run({ ...first, input: input(request(charter, 'defer')) }), /replay/);
  assert.throws(() => run({ ...first, input: { ...first.input, intentRef: 'altered' } }), /replay/);
  assert.equal(run(first), 'already-recorded');
  assert.deepEqual(snapshot(root), stable);

  const mixed = preview(request(), extra);
  assert.deepEqual(
    mixed.batch!.items.map((item) => item.id),
    [sibling],
  );
  approve(mixed);
  assert.equal(run(mixed), 'recorded');
  const after = snapshot(root);
  assert.equal(run(JSON.parse(JSON.stringify(mixed))), 'already-recorded');
  assert.equal(run(first), 'already-recorded');
  assert.throws(() => run({ ...mixed, input: input(extra) }), /replay/);
  assert.throws(() => run({ ...mixed, input: input(request(charter, 'adopt'), extra) }), /replay/);
  assert.equal(preview(request(), extra).state, 'unchanged');
  assert.deepEqual(JSON.parse(read(history).toString()).changeReviews, [first.batch, mixed.batch]);
  assert.deepEqual(snapshot(root), after);
});
