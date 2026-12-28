import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { digest, fileHash } from '../filesystem/filesystem.service.js';
import { applyPlan, rollbackMigration, resumeMigration } from '../migration/migration.service.js';
import { applyWorkPlan } from '../work/application.service.js';
import { planWorkUpdate } from '../work/update.service.js';
import { planWorkCreate } from '../work/creation.service.js';
import { readWork } from '../work/reader.service.js';
import { successorInput } from './successor.fixture.js';
import { planPacketSuccessor } from './successor.service.js';
import { readExecutionPacket } from './packet-reading.service.js';
import { planSliceTransition } from './slice-transition.service.js';
import { evidenceObjectPath } from './source-reference.service.js';
import type { SuccessorInput } from './successor.types.js';

function sandbox(t: test.TestContext) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-impact-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}
function authorize(root: string, input: SuccessorInput, native = false, subsequent = false) {
  const preview = planPacketSuccessor(root, input);
  const request = preview.successorSelection!.request;
  const field = subsequent ? 'nextPacketAuthorization' : 'packetAuthorization';
  applyWorkPlan(
    planWorkUpdate(
      { target: root, ...(native ? { backend: 'markdown' as const } : {}) },
      {
        itemId: 't1',
        capabilityId: 'test',
        changes: { [field]: { digest: request, source: input.source } },
      },
    ),
  );
  const plan = planPacketSuccessor(root, input);
  assert.equal(plan.successorSelection!.request, request);
  return plan;
}

function mixed(t: test.TestContext) {
  const root = sandbox(t);
  const input = successorInput(
    root,
    ['two', 'three', 'four'].map((id) => ({
      id,
      title: 'Step ' + id,
      endpoint: 'Local verification',
      objective: 'Test ' + id,
      checks: ['check ' + id],
      dependencies: id === 'three' ? ['two'] : [],
    })),
  );
  const options = { root, manifestFile: input.predecessor, alignment: input.candidate.alignment };
  for (const sliceId of ['one', 'two', 'three']) {
    applyPlan(planSliceTransition({ ...options, sliceId, status: 'in-progress' }));
    const evidence = sliceId + '.txt';
    fs.writeFileSync(path.join(root, evidence), sliceId + '\r\n');
    const state = readExecutionPacket(root, input.predecessor).states.find(
      (s) => s.sliceId === sliceId,
    )!;
    applyPlan(
      planSliceTransition({
        ...options,
        sliceId,
        status: 'complete',
        evidence: [evidence],
        checks: state.checks.map((c) => ({ ...c, evidence, state: 'passed' })),
        result: 'Verified original ' + sliceId,
        review: { state: 'passed', source: evidence },
      }),
    );
  }
  const original = digest('one\r\n');
  fs.renameSync(path.join(root, 'one.txt'), path.join(root, 'archive.bin'));
  fs.writeFileSync(path.join(root, 'one.txt'), 'one\n');
  fs.unlinkSync(path.join(root, evidenceObjectPath(original)));
  const before = fileHash(root, 'approved.md');
  fs.writeFileSync(
    path.join(root, 'approved.md'),
    '# Approved fixture plan\n\nNew link to equivalent oracle.\n',
  );
  fs.writeFileSync(
    path.join(root, 'review.md'),
    'Independent review and design approval for revision 2.\n',
  );
  fs.writeFileSync(
    path.join(root, 'mechanism.md'),
    'Replace local validation with remote validation.\n',
  );
  input.candidate.review = { kind: 'accepted-design', source: 'review.md' };
  input.candidate.designs.push('mechanism.md');
  input.dispositions = input.candidate.slices.map(({ id }) => ({
    id,
    replacement: id,
    outcome: id === 'one' ? 'retained' : id === 'four' ? 'superseded' : 'requalification-required',
    rationale: 'Reviewer assessment ' + id,
  }));
  input.impact = {
    reviewer: 'owner',
    rationale: 'Oracle unchanged, remote validation requires new evidence.',
    revisions: [
      {
        path: 'approved.md',
        before,
        after: fileHash(root, 'approved.md'),
        classification: 'editorial',
        affected: [],
        rationale: 'Checked both oracle targets.',
      },
      {
        path: 'mechanism.md',
        before: null,
        after: fileHash(root, 'mechanism.md'),
        classification: 'changed-mechanism',
        affected: ['two'],
        rationale: 'Remote validator and integration checks need requalification.',
      },
    ],
    recoveries: [
      {
        source: 'one.txt',
        original: 'archive.bin',
        sha256: original,
        provenance: 'Retained fixture capture',
      },
    ],
  };
  const reviewSource = 'retention.json';
  const body = JSON.stringify({
    schemaVersion: 1,
    kind: 'successor-impact',
    reviewer: input.impact.reviewer,
    rationale: input.impact.rationale,
    predecessor: input.predecessor,
    packetId: input.candidate.packetId,
    planSha256: fileHash(root, input.source),
    designSha256: fileHash(root, 'review.md'),
    retained: [
      {
        id: 'one',
        replacement: 'one',
        rationale: input.dispositions[0]!.rationale,
        sliceSha256: fileHash(
          root,
          path.posix.join(path.posix.dirname(input.predecessor), 'one.execution-slice.md'),
        ),
      },
    ],
  });
  fs.writeFileSync(path.join(root, reviewSource), body);
  Object.assign(input.impact, { reviewSource, reviewSha256: digest(body) });
  return { root, input, options };
}
test('exact proof survives editorial change while affected and transitive checks lose credit', (t) => {
  const { root, input, options } = mixed(t);
  const plan = authorize(root, input);
  const selection = plan.successorSelection!;
  const old = fileHash(root, input.predecessor);
  assert.ok(selection.recoveredProof?.some((p) => p.length === 5 && p.source === 'one.txt'));
  assert.equal(applyPlan(plan, { dryRun: true }).changed, plan.operations.length);
  assert.equal(fileHash(root, selection.successor), null);
  applyPlan(plan);
  assert.equal(fileHash(root, input.predecessor), old);
  const result = readExecutionPacket(root, selection.successor);
  assert.deepEqual(
    result.states.map((s) => s.status),
    ['complete', 'planned', 'planned', 'planned'],
  );
  assert.deepEqual(result.ready, ['two', 'four']);
  assert.equal(result.manifest.review.source, 'review.md');
  assert.equal(result.states[0]!.review!.source, 'retention.json');
  assert.equal(result.states[0]!.sourceReferences!['retention.json']!.kind, 'object');
  assert.equal(result.states[0]!.sourceHashes!['retention.json'], input.impact!.reviewSha256);
  assert.equal(result.states[0]!.checks[0]!.evidence, 'archive.bin');
  assert.equal(result.states[0]!.sourceReferences!['archive.bin']!.kind, 'object');
  assert.equal(planPacketSuccessor(root, input).operations.length, 0);
  assert.throws(
    () => planSliceTransition({ ...options, sliceId: 'four', status: 'in-progress' }),
    /superseded/,
  );
});
test('unavailable originals require an explicit fresh qualification decision', (t) => {
  const { root, input } = mixed(t);
  const impact = input.impact!;
  const previews = () => planPacketSuccessor(root, input);
  const good = impact.reviewSource!;
  delete impact.reviewSource;
  assert.throws(previews, /separate successor impact review/);
  impact.reviewSource = 'review.md';
  assert.throws(previews, /separate successor impact review/);
  impact.reviewSource = good;
  const review = path.join(root, good);
  const content = fs.readFileSync(review);
  fs.appendFileSync(review, '\\n');
  assert.throws(previews, /stale successor impact review/);
  fs.writeFileSync(review, content);
  impact.reviewer = 'another';
  assert.throws(previews, /differs from retained subjects/);
  impact.reviewer = 'owner';
  input.dispositions[2]!.outcome = 'retained';
  assert.throws(previews, /requalification/);
  input.dispositions[2]!.outcome = 'requalification-required';
  impact.revisions[0]!.before = null;
  assert.throws(previews, /impact/);
  impact.revisions[0]!.before = digest('# Approved fixture plan\n');
  fs.writeFileSync(path.join(root, 'archive.bin'), 'one\n');
  assert.throws(previews, /bytes do not match/);
  impact.recoveries = [];
  assert.throws(previews, /historical source unavailable/);
  const slice = path.join(root, path.dirname(input.predecessor), 'one.execution-slice.md');
  const original = fs.readFileSync(slice, 'utf8');
  fs.writeFileSync(
    slice,
    original.replace(/<!-- stavel:execution\s*\n([\s\S]*?)\n-->/, (_, body) => {
      const state = JSON.parse(body);
      delete state.sourceReferences;
      state.sourceHashes['one.txt'] = digest('one\n');
      return '<!-- stavel:execution\n' + JSON.stringify(state) + '\n-->';
    }),
  );
  assert.throws(previews, /original source identity/);
  fs.writeFileSync(slice, original);
  input.dispositions[0]!.outcome = 'requalification-required';
  const plan = authorize(root, input);
  applyPlan(plan);
  const packet = readExecutionPacket(root, plan.successorSelection!.successor);
  assert.ok(
    packet.states.every(
      (s) => s.status === 'planned' && s.checks.every((c) => c.state === 'unavailable'),
    ),
  );
  assert.throws(
    () => readExecutionPacket(root, input.predecessor),
    /historical source unavailable/,
  );
});

test('later execution authority binds a new scope without overwriting or reusing P0 authority', (t) => {
  const root = sandbox(t);
  const first = successorInput(root);
  const update = (changes: Record<string, unknown>) =>
    applyWorkPlan(
      planWorkUpdate({ target: root }, { capabilityId: 'test', itemId: 't1', changes }),
    );
  const prior = fileHash(root, first.source);
  const grant = {
    plan: prior,
    designDecision: prior,
    precursor: prior,
    scope: 'First selection',
    source: first.candidate.alignment.instruction,
  };
  update({ executionAuthorization: grant });
  const start = authorize(root, first);
  applyPlan(start);
  const predecessor = start.successorSelection!.successor;
  fs.writeFileSync(path.join(root, 'revision.md'), 'Reviewed revised implementation.\n');
  fs.writeFileSync(path.join(root, 'decision.md'), 'Revised design decision.\n');
  const candidate = {
    ...first.candidate,
    packetId: 'replacement',
    designs: ['revision.md'],
    review: { kind: 'accepted-design' as const, source: 'decision.md' },
    alignment: { confirmed: true, instruction: 'user:fixture:new-scope' },
  };
  const input = { ...first, source: 'revision.md', candidate, predecessor };
  const next = {
    predecessor,
    plan: fileHash(root, input.source),
    designDecision: fileHash(root, 'decision.md'),
    source: candidate.alignment.instruction,
    scope: 'Revised local selection',
  };
  assert.throws(() => planPacketSuccessor(root, input), /stale execution/);
  assert.throws(() => update({ executionAuthorization: next }), /cannot be replaced/);
  update({ nextExecutionAuthorization: { ...next, plan: prior } });
  assert.throws(() => planPacketSuccessor(root, input), /stale execution/);
  update({ nextExecutionAuthorization: next });
  const plan = authorize(root, input, false, true);
  assert.ok(plan.successorSelection!.scopeDigest);
  assert.throws(() => applyPlan(plan, { failAfterOperations: 1 }), /injected/);
  const journal = '.stavel/journals/' + plan.id + '.json';
  resumeMigration({ root, journal });
  assert.equal(planPacketSuccessor(root, input).operations.length, 0);
  const task = readWork({ target: root }).items[0]!.item;
  assert.deepEqual(task.executionAuthorization, grant);
  assert.deepEqual(task.nextExecutionAuthorization, next);
  rollbackMigration({ root, journal });
  assert.throws(
    () =>
      planSliceTransition({
        root,
        manifestFile: predecessor,
        sliceId: 'one',
        status: 'in-progress',
        alignment: candidate.alignment,
      }),
    /held for checked/,
  );
});

test('partial recovery preserves edited proof and permits checked rollback only after restoration', (t) => {
  const { root, input } = mixed(t);
  const plan = authorize(root, input);
  const { trackerPath, successor } = plan.successorSelection!;
  const authority = fileHash(root, trackerPath);
  const recovery = { root, journal: '.stavel/journals/' + plan.id + '.json' };
  assert.throws(() => applyPlan(plan, { failAfterOperations: 1 }), /injected/);
  const file = path.join(root, 'archive.bin');
  fs.writeFileSync(file, 'manual edit');
  for (const recover of [rollbackMigration, resumeMigration])
    assert.throws(() => recover(recovery));
  assert.equal(fs.readFileSync(file, 'utf8'), 'manual edit');
  fs.writeFileSync(file, 'one\r\n');
  rollbackMigration(recovery);
  assert.equal(fileHash(root, trackerPath), authority);
  assert.equal(fileHash(root, successor), null);
  fs.appendFileSync(path.join(root, 'approved.md'), 'Amended scope\n');
  assert.throws(() => applyPlan(plan), /stale|changed|preimage/);
});

test('native Markdown publishes exactly one pointer and preserves the embedded planning graph', (t) => {
  const root = sandbox(t);
  const input = successorInput(root);
  const work = { target: root, backend: 'markdown' as const };
  fs.unlinkSync(path.join(root, 'docs/internal/work-index.json'));
  fs.writeFileSync(
    path.join(root, 'stavel.config.json'),
    JSON.stringify({
      schemaVersion: 1,
      workflow: { work: { backend: 'markdown', roots: ['docs/internal'] } },
    }),
  );
  const planFile = readExecutionPacket(root, input.predecessor).manifest.plan!;
  const original = fs.readFileSync(path.join(root, planFile), 'utf8').trimEnd();
  applyWorkPlan(
    planWorkCreate(work, {
      capabilityId: 'test',
      recordFile: planFile,
      statusFile: 'unused.json',
      title: 'Markdown',
      owner: 'owner',
      item: {
        id: 't1',
        workType: 'task',
        title: 'First',
        status: 'planned',
        phase: 'implementation',
        mode: 'EXECUTE',
        implementationStatus: 'not-started',
        record: path.basename(planFile),
        nextAction: 'Select',
        blockers: [],
        history: [],
        packetFile: input.predecessor,
      },
    }),
  );
  const plan = authorize(root, input, true);
  const successor = plan.successorSelection!.successor;
  const update = (changes: Record<string, unknown>) =>
    planWorkUpdate(work, { itemId: 't1', capabilityId: 'test', changes });
  assert.throws(() => applyPlan(plan, { failAfterOperations: plan.operations.length }), /injected/);
  assert.throws(() => planPacketSuccessor(root, input), /recovery/);
  resumeMigration({ root, journal: '.stavel/journals/' + plan.id + '.json' });
  assert.equal(readWork(work).items[0]!.item.packetFile, successor);
  assert.ok(fs.readFileSync(path.join(root, planFile), 'utf8').startsWith(original));
  assert.equal(planPacketSuccessor(root, input).operations.length, 0);
  assert.throws(() => update({ packetFile: input.predecessor }), /checked successor/);
  applyWorkPlan(update({ nextAction: 'Continue' }));
  const next = {
    ...input,
    predecessor: successor,
    candidate: { ...input.candidate, packetId: 'third' },
  };
  const subsequent = authorize(root, next, true, true);
  applyPlan(subsequent);
  const transition = (manifestFile: string) =>
    planSliceTransition({
      root,
      manifestFile,
      sliceId: 'one',
      status: 'in-progress',
      alignment: input.candidate.alignment,
    });
  for (const name of [input.predecessor, successor])
    assert.throws(() => transition(name), /superseded/);
  applyPlan(transition(subsequent.successorSelection!.successor));
  assert.equal(readWork(work).items[0]!.item.status, 'active');
});
