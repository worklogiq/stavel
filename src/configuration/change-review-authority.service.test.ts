import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { snapshot } from './configuration.fixture.js';
import { reviewFixture } from './change-review.fixture.js';
import { applyChangeReview, previewChangeReview } from './change-review.service.js';
import { policyInputs } from './policy-inputs.service.js';
import { resolveRepositoryConfiguration } from './repository-configuration.service.js';
import { hash } from '../distribution/release-data.service.js';
import { discoverChanges } from '../distribution/release.service.js';
import { readReviewHistory } from '../distribution/release-history.service.js';
import { readCatalog } from '../distribution/release.service.js';

test('review storage preserves controls, refuses untrusted approval and ignores stray files', (t) => {
  const { root, preview, approve, store, read, set, history, topic } = reviewFixture(t);
  const p = preview();
  approve(p);
  const local = 'candidate.json';
  fs.copyFileSync(store, path.join(root, local));
  process.env.STAVEL_CHANGE_REVIEW_AUTHORITY = path.join(root, local);
  assert.throws(() => applyChangeReview({ root, preview: p }));
  delete process.env.STAVEL_CHANGE_REVIEW_AUTHORITY;
  fs.unlinkSync(path.join(root, local));
  set(history, { schemaVersion: 1, changeReviews: [] });
  assert.throws(() => preview(), /unreferenced/);
  fs.unlinkSync(path.join(root, history));
  const effective = () =>
    policyInputs(resolveRepositoryConfiguration({ root, packagedBaseline: { schemaVersion: 1 } }));
  const before = effective();
  approve(p);
  applyChangeReview({ root, preview: p });
  assert.deepEqual(effective(), before);
  const old = read(history);
  set(topic, { schemaVersion: 2, reviewRef: '../outside.json', decisions: [] });
  assert.throws(() => preview());
  assert(old.equals(read(history)));
});
test('A14 newer, missing, corrupt, over-capacity and incompatible history are never truncated', (t) => {
  const { root, preview, set, history, topic } = reviewFixture(t);
  const batch = preview().batch!;
  const { catalog } = readCatalog();
  const rows = Array.from({ length: 4096 }, () => batch);
  const encode = (changeReviews: unknown[]) =>
    Buffer.from(JSON.stringify({ schemaVersion: 1, changeReviews }));
  assert.equal(readReviewHistory(encode(rows), catalog).length, 1);
  assert.throws(() => readReviewHistory(encode([...rows, batch]), catalog));
  set(topic, { schemaVersion: 2, reviewRef: 'change-reviews.config.json', decisions: [] });
  const malformed = { ...batch.items[0], semantics: hash(1) };
  const { digest: _digest, ...body } = { ...batch, items: [malformed] };
  for (const bytes of [
    undefined,
    Buffer.from([255]),
    encode([{ ...body, digest: hash(body) }]),
    Buffer.alloc(4194305),
    Buffer.from('{"schemaVersion":3,"changeReviews":[]}'),
  ]) {
    if (bytes) fs.writeFileSync(path.join(root, history), bytes);
    const before = snapshot(root);
    assert.equal(discoverChanges({ root }).coverage, 'incomplete');
    assert.throws(() => preview());
    assert.deepEqual(snapshot(root), before);
  }
});
test('checks-only settings support an exportable evaluation without creating a decisions topic', (t) => {
  const { root, set } = reviewFixture(t);
  set('.stavel-config/stavel.config.json', {
    schemaVersion: 1,
    topics: { workflow: 'workflow.json' },
  });
  set('.stavel-config/workflow.json', {
    schemaVersion: 1,
    workflow: { context: { schemaVersion: 1, use: 'checks-only' } },
  });
  const result = discoverChanges({ root, operation: 'explain', id: 'release.discovery' });
  const { id, revision, basis } = result.items[0];
  const before = snapshot(root);
  const p = previewChangeReview({
    root,
    input: {
      scope: 'repository',
      source: result.source,
      authority: 'decision:42',
      items: [{ id, revision, basis, decision: 'evaluate' }],
    },
  });
  assert.equal(p.state, 'read-only');
  assert.equal(p.effects.length, 0);
  assert.throws(() => applyChangeReview({ root, preview: p }));
  assert.deepEqual(snapshot(root), before);
});
