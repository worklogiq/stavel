import { taskVerification } from './assessment.service.js';
import { parseMarkdownWork, replaceMarkdownWork } from './markdown-record.service.js';
import { humanStatus } from '../cli/rendering.cli.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { digest } from '../filesystem/filesystem.service.js';
import { captureTask } from '../task/capture.service.js';
import { applyWorkPlan } from './application.service.js';
import { discoveryFixture } from './query.fixture.js';
import { queryWork } from './query.service.js';
import { readWork } from './reader.service.js';
import { reviewWork } from './review.service.js';
import { summarizeWork } from './summary.service.js';
import { planWorkUpdate } from './update.service.js';
import type { WorkUpdateInput } from './work.types.js';

for (const backend of ['legacy-json', 'markdown'] as const) {
  test(
    backend +
      ': request preserves unresolved A -> B -> C dependencies and failed checks across rereads',
    (t) => {
      const { root, work, update } = discoveryFixture(t, backend);
      const task = (id: string) =>
        captureTask({
          root,
          ownerId: 'cli',
          requestId: id,
          text: 'Task ' + id,
          outcome: 'Reviewed changes',
          acceptance: ['Check outputs'],
        }).id!;
      const a = task('before'),
        b = task('middle'),
        c = task('after');
      const row = (itemId: string) => queryWork(work, { itemId }).items[0]!;
      const verification = {
        result: 'failed',
        results: ['passed', 'failed', 'skipped', 'unknown'],
      };
      update(b, { dependencies: [a], verification, blockers: ['Missing export'] });
      update(c, { dependencies: [b] });
      const before = row(a).item;
      const request: WorkUpdateInput = {
        capabilityId: 'cli',
        itemId: b,
        completion: 'user-directed',
        source: 'user:complete middle task',
        changes: { status: 'completed' },
        expectedRevision: row(b).assessment.workRevision,
      };
      const plan = () => planWorkUpdate(work, request);
      assert.throws(
        () =>
          planWorkUpdate(work, {
            ...request,
            completion: 'reviewed',
            review: {
              criteria: [],
              philosophies: 'missing',
              candidate: {},
            },
          }),
        /dependencies/,
      );
      assert.throws(() => planWorkUpdate(work, { ...request, source: undefined }), /source/);
      assert.throws(
        () => planWorkUpdate(work, { ...request, changes: { status: 'completed', blockers: [] } }),
        /completion/,
      );
      const saved = plan();
      applyWorkPlan(saved);
      assert.equal(plan().changes.length, 0);
      assert.deepEqual(row(a).item, before);
      const done = row(b);
      assert.equal(done.item.status, 'completed');
      assert.equal(done.item.phase, 'closed');
      assert.equal(done.assessment.completion, 'user-directed');
      assert.equal(done.assessment.residual.length, 1);
      assert.deepEqual(done.item.verification, verification);
      assert.deepEqual(done.item.blockedBy, [a]);
      assert.deepEqual(row(c).item.blockedBy, [b]);
      assert.equal(reviewWork(work, { itemId: b }).ok, false);
      assert.equal(reviewWork(work, { itemId: c }).ok, false);
      const summary = summarizeWork(readWork(work));
      assert.deepEqual(summary.completedTasks?.[0]?.verification, verification);
      assert.deepEqual(summary.completedTasks?.[0]?.blockedBy, [a]);
      const status = humanStatus(readWork(work), summary);
      assert.ok(status.includes('Waiting on: ' + b));
      assert.match(status, /done by request.*verification failed.*Missing export/);
      applyWorkPlan(
        planWorkUpdate(work, {
          capabilityId: 'cli',
          itemId: b,
          changes: { status: 'active', phase: 'verification' },
          source: 'user:reopen',
          reason: 'Retest',
        }),
      );
      assert.throws(plan, /stale/);
      assert.throws(() => applyWorkPlan(saved), /stale|changed|already|history|conflict|differs/i);
      assert.equal(row(b).item.status, 'active');
    },
  );

  test(
    backend +
      ': reviewed completion binds exact criteria and outputs through apply and future review',
    (t) => {
      const { root, work, update, write } = discoveryFixture(t, backend);
      const itemId = captureTask({
        root,
        ownerId: 'cli',
        requestId: 'review',
        text: 'Test output',
        outcome: 'Current outputs',
        acceptance: ['First', 'Second'],
      }).id!;
      const row = () => queryWork(work, { itemId }).items[0]!;
      write('result.txt', 'tested');
      update(itemId, { implementationStatus: 'complete' });
      const { criteria, workRevision } = row().assessment;
      const review = {
        criteria: criteria.map(({ id, revision, text }) => ({
          id,
          revision,
          observation: text + ' matches inspected output',
        })),
        philosophies: 'Observed preservation of actual records',
        candidate: { 'result.txt': digest('tested') },
      };
      const input: WorkUpdateInput = {
        itemId,
        capabilityId: 'cli',
        changes: { status: 'completed' },
        source: 'review:request',
        completion: 'reviewed',
        expectedRevision: workRevision,
        review,
      };
      const plan = (overrides: Partial<WorkUpdateInput> = {}) =>
        planWorkUpdate(work, { ...input, ...overrides });
      assert.throws(() => plan({ completion: undefined, review: undefined }), /completion/);
      assert.throws(() => plan({ review: { ...review, criteria: [] } }), /coverage/);
      assert.throws(
        () => plan({ review: { ...review, criteria: [review.criteria[0]!, review.criteria[0]!] } }),
        /conflicting/,
      );
      assert.throws(() => plan({ review: { ...review, philosophies: '' } }), /philosophy/);
      const saved = plan();
      write('result.txt', 'stale');
      assert.throws(() => applyWorkPlan(saved), /stale|changed/i);
      assert.equal(row().item.status, 'planned');
      write('result.txt', 'tested');
      applyWorkPlan(plan());
      assert.equal(row().assessment.completion, 'reviewed');
      assert.equal(row().assessment.residual.length, 0);
      assert.equal(reviewWork(work, { itemId }).ok, true);
      write('result.txt', 'changed');
      assert.equal(reviewWork(work, { itemId }).ok, false);
      assert.equal(row().assessment.residual.length, 2);
      assert.equal(row().item.status, 'completed');
    },
  );
}

test('TASK verification distinguishes required outcomes from optional notes and unsupported shapes', () => {
  for (const failed of [
    null,
    {},
    [],
    { result: 'passed', results: [] },
    { result: 'passed', results: 'failed' },
    { passed: true },
    { result: 'passed', checks: ['failed'] },
    { results: [{ required: 'false', result: 'passed' }] },
    { results: [{ name: 'empty', required: true }] },
    { results: ['pending'] },
    { result: 'inapplicable', results: ['passed'] },
    { results: [{ required: false, applicable: true, result: 'inapplicable' }] },
    { required: true, applicable: false, result: 'skipped' },
    { results: [{ required: true, result: 'inapplicable' }] },
    { state: 'unrecognized' },
    { result: 'passed', results: [{ required: true, result: 'failed' }] },
    { results: [{ applicable: false, result: 'failed' }] },
    {
      results: [
        { name: 'a', result: 'passed' },
        { name: 'a', state: 'passed' },
      ],
    },
  ]) {
    assert.ok(taskVerification(failed).unresolved.length, JSON.stringify(failed));
  }
  for (const positive of [
    undefined,
    'passed',
    { state: 'passed' },
    { state: 'passed', result: 'passed' },
    { results: ['passed', { required: true, result: 'passed' }] },
  ]) {
    assert.deepEqual(taskVerification(positive).unresolved, []);
  }
  const optional = taskVerification({
    result: 'passed',
    results: [
      { name: 'remote', required: false, result: 'failed' },
      { name: 'windows', applicable: false, result: 'skipped' },
    ],
  });
  assert.deepEqual(optional.unresolved, []);
  assert.deepEqual(optional.notes, [
    'verification remote failed (optional)',
    'verification windows inapplicable',
  ]);
});

for (const backend of ['legacy-json', 'markdown'] as const) {
  for (const [label, verification, expected] of [
    [
      'required failure',
      { results: [{ name: 'replay', required: true, result: 'failed' }] },
      /replay failed/,
    ],
    ['contradiction', { result: 'passed', state: 'failed' }, /conflicting result\/state/],
    ['mixed', { results: ['passed', 'failed', 'skipped', 'unknown'] }, /check 2 failed/],
  ] as const) {
    test(
      backend +
        ' ' +
        label +
        ' blocks review and dependencies through completion, historical reread and reopen',
      (t) => {
        const { root, work, write, read, update } = discoveryFixture(t, backend);
        const task = (requestId: string) =>
          captureTask({
            root,
            ownerId: 'cli',
            requestId,
            text: 'Build ' + requestId,
            outcome: 'Replay',
            acceptance: ['Replay verified'],
          }).id!;
        const a = task('first'),
          b = task('middle'),
          c = task('last');
        const row = (itemId: string) => queryWork(work, { itemId }).items[0]!;
        write('result.txt', 'checked');
        const finish = (itemId: string, directed = false) => {
          const { criteria, workRevision } = row(itemId).assessment;
          return applyWorkPlan(
            planWorkUpdate(work, {
              itemId,
              capabilityId: 'cli',
              source: directed ? 'user:finish' : 'user:review',
              expectedRevision: workRevision,
              changes: { status: 'completed' },
              ...(directed
                ? { completion: 'user-directed' as const }
                : {
                    completion: 'reviewed' as const,
                    review: {
                      criteria: criteria.map(({ id, revision }) => ({
                        id,
                        revision,
                        observation: 'Replayed saved result',
                      })),
                      philosophies: 'Checked regression and preservation against output',
                      candidate: { 'result.txt': digest('checked') },
                    },
                  }),
            }),
          );
        };
        finish(a);
        update(b, { dependencies: [a], verification });
        update(c, { dependencies: [b] });
        const before = row(a).item;
        const original = row(b);
        const checkGap = () => {
          const report = reviewWork(work, { itemId: b });
          assert.equal(report.ok, false);
          assert.match(report.diagnostics.join(' '), expected);
          assert.match(humanStatus(readWork(work), summarizeWork(readWork(work))), expected);
          assert.deepEqual(row(c).item.blockedBy, [b]);
          assert.deepEqual(row(b).item.verification, verification);
          assert.deepEqual(row(a).item, before);
        };
        checkGap();
        assert.throws(() => finish(b), expected);
        assert.deepEqual(row(b).item, original.item);
        finish(b, true);
        checkGap();
        assert.equal(row(b).assessment.completion, 'user-directed');
        const reopen = () =>
          applyWorkPlan(
            planWorkUpdate(work, {
              capabilityId: 'cli',
              itemId: b,
              source: 'user:retest',
              reason: 'Replay verification',
              changes: { status: 'active', phase: 'verification' },
            }),
          );
        reopen();
        update(b, {
          verification: {
            results: [
              { result: 'passed', required: true },
              { result: 'skipped', required: false },
            ],
          },
        });
        finish(b);
        assert.equal(reviewWork(work, { itemId: b }).ok, true);
        assert.deepEqual(row(c).item.blockedBy, []);
        // Simulate a previously accepted record read with the new evaluator.
        const file = row(b).sourceFile;
        const bytes = read(file);
        if (backend === 'legacy-json') {
          const record = JSON.parse(bytes);
          record.items.find((item: { id: string }) => item.id === b).verification = verification;
          write(file, JSON.stringify(record));
        } else {
          const record = parseMarkdownWork(bytes, file)!.value;
          record.verification = verification;
          write(file, replaceMarkdownWork(bytes, record, file));
        }
        const frozen = read(file);
        checkGap();
        assert.equal(row(b).item.status, 'completed');
        assert.equal(row(b).assessment.disposition, 'unverified');
        assert.equal(row(b).assessment.residual.length, 1);
        assert.equal(read(file), frozen);
        assert.throws(() => update(b, { verification: 'passed' }), /reopen/);
        assert.equal(read(file), frozen);
        reopen();
        update(b, { verification: 'passed' });
        finish(b);
        assert.equal(reviewWork(work, { itemId: b }).ok, true);
        assert.deepEqual(row(c).item.blockedBy, []);
      },
    );
  }
}
