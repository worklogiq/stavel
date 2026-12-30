import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { digest } from '../filesystem/filesystem.service.js';
import { preparePacketSources } from './packet-sources.service.js';

function fixture(t: test.TestContext) {
  const root = fs.realpathSync.native(
    fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-packet-sources-')),
  );
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const design = '# Actual design\n\nPreserve the agreed mechanism.\n';
  fs.writeFileSync(path.join(root, 'design.md'), design);
  fs.writeFileSync(
    path.join(root, 'review.md'),
    '# Independent review\n\nAccepted the actual design.\n',
  );
  return { root, design };
}

test('legacy source selection preserves whole-file pins and does not manufacture review acceptance', (t) => {
  const f = fixture(t);
  const result = preparePacketSources({ root: f.root, designs: ['design.md'], versioned: false });
  assert.deepEqual(result.designs, [{ path: 'design.md', sha256: digest(f.design) }]);
  assert.deepEqual(result.review, {
    kind: 'design-selection',
    source: 'design.md',
    sha256: digest(f.design),
  });
  assert.deepEqual(result.inputs, { 'design.md': digest(f.design) });
  assert.deepEqual(result.changes, []);
  assert.deepEqual(fs.readdirSync(f.root).sort(), ['design.md', 'review.md']);
});

test('versioned selection plans exact uncommitted bytes with one selected identity and no hidden writes', (t) => {
  const f = fixture(t);
  const result = preparePacketSources({ root: f.root, designs: ['design.md'], versioned: true });
  assert.equal(result.designs[0]!.reference!.kind, 'object');
  assert.deepEqual(result.review.reference, result.designs[0]!.reference);
  assert.equal(result.changes.length, 1);
  assert.deepEqual(Buffer.from(result.changes[0]!.content!), Buffer.from(f.design));
  assert.equal(result.inputs['design.md'], digest(f.design));
  assert.equal(result.inputs[result.changes[0]!.path], null);
  assert.deepEqual(fs.readdirSync(f.root).sort(), ['design.md', 'review.md']);
});

test('explicit review pins are checked without mutating caller records; external review remains scoped', (t) => {
  const f = fixture(t);
  const review = { kind: 'accepted-design' as const, source: 'review.md' };
  const result = preparePacketSources({
    root: f.root,
    designs: ['design.md'],
    versioned: true,
    review,
  });
  assert.equal(result.review.source, 'review.md');
  assert.equal(result.review.reference!.kind, 'object');
  assert.equal(result.changes.length, 2);
  assert.deepEqual(review, { kind: 'accepted-design', source: 'review.md' });
  assert.throws(
    () =>
      preparePacketSources({
        root: f.root,
        designs: ['design.md'],
        versioned: false,
        review: { ...review, sha256: '0'.repeat(64) },
      }),
    /changed since explicit selection/,
  );
  assert.throws(
    () =>
      preparePacketSources({
        root: f.root,
        designs: ['design.md'],
        versioned: true,
        review: { ...review, source: 'user:review' },
      }),
    /explicit task exception/,
  );
  assert.throws(
    () =>
      preparePacketSources({
        root: f.root,
        designs: ['design.md'],
        versioned: true,
        review: { kind: 'task-exception', source: 'user:scoped-review-exception' },
      }),
    /task exception requires explicit permission/,
  );
});
