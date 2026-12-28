import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { applyPlan } from '../migration/migration.service.js';
import { planDigest } from '../planning/plan-digest.service.js';
import { planPacketSuccessor } from './successor.service.js';
import { successorInput, successorFixture } from './successor.fixture.js';
import { readExecutionPacket } from './packet-reading.service.js';
import { fileHash } from '../filesystem/filesystem.service.js';

function temporary(t: test.TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'selection-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

test('a rendered replacement is not authority and requires complete mapping', (t) => {
  const root = temporary(t),
    input = successorInput(root);
  assert.throws(
    () => planPacketSuccessor(root, { ...input, dispositions: [] }),
    /pending replacement/,
  );
  const preview = planPacketSuccessor(root, input);
  assert.equal(preview.execution?.kind, 'agent-assisted');
  assert.throws(() => applyPlan(preview), /authorization/);
  assert.equal(fileHash(root, preview.successorSelection!.successor), null);
});

test('refuse a self-resealed mapping, downgraded provenance or unrelated work changes', (t) => {
  const root = temporary(t),
    preview = successorFixture(root);
  for (const mutate of ['mapping', 'warning', 'tracker']) {
    const forged = structuredClone(preview);
    if (mutate === 'mapping') forged.successorSelection!.input.dispositions[0]!.id = 'other';
    if (mutate === 'warning') forged.execution = { kind: 'deterministic', warnings: [] };
    if (mutate === 'tracker') forged.successorSelection!.at = '2020-01-01T00:00:00.000Z';
    forged.id = planDigest(forged);
    assert.throws(() => applyPlan(forged), /authorization|provenance|transition/);
  }
  assert.equal(fileHash(root, preview.successorSelection!.successor), null);
});

test('published replacement has no inherited credit and identical replay has no effect', (t) => {
  const root = temporary(t),
    preview = successorFixture(root);
  const s = preview.successorSelection!,
    before = readExecutionPacket(root, s.input.predecessor);
  assert.equal(applyPlan(preview, { dryRun: true }).changed, preview.operations.length);
  applyPlan(preview);
  assert.deepEqual(readExecutionPacket(root, s.input.predecessor).inputs, before.inputs);
  const after = readExecutionPacket(root, s.successor);
  assert.deepEqual(after.ready, ['one']);
  assert.equal(after.states[0]!.checks[0]!.state, 'unavailable');
  assert.equal(planPacketSuccessor(root, s.input).operations.length, 0);
});
