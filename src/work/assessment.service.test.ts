import assert from 'node:assert/strict';
import test from 'node:test';
import { planWorkUpdate } from './update.service.js';
import { digest } from '../filesystem/filesystem.service.js';
import { evidenceFixture } from './evidence.fixture.js';
import { applyWorkPlan } from './application.service.js';
import { readWork } from './reader.service.js';
import { reviewWork } from './review.service.js';
import { queryWork } from './query.service.js';

for (const backend of ['legacy-json', 'markdown'] as const) {
  test(
    backend +
      ': narrow evidence, decision within draft, shared branch outputs and separate activation',
    (t) => {
      const { work, write, read, task, amend, plan, row, issue, candidate, grants, install } =
        evidenceFixture(t, backend);
      const id = task('broad', ['Package works', 'Web interface', 'Design choice']);
      const [pkg, web, design] = row(id).assessment.criteria;
      const narrow = issue(id, 'engineering', pkg!.revision, {
        criterion: pkg!.id,
        head: 'tip-package',
      });
      const claim = (key: string, evidence: unknown) => ({ id: key, state: 'satisfied', evidence });
      const packageClaim = claim(pkg!.id, narrow);
      amend(id, { status: 'active', criteria: [packageClaim] });
      assert.deepEqual(row(id).assessment.residual, [web!.id, design!.id]);
      assert.throws(() => plan(id, { status: 'completed' }, narrow.source), /completion/);
      assert.throws(
        () => plan(id, { criteria: [packageClaim, claim(web!.id, narrow)] }),
        /mismatched/,
      );
      assert.throws(() => plan(id, { acceptance: ['Package works'] }), /preserve/);
      assert.throws(
        () =>
          plan(id, {
            criteria: [packageClaim, { id: web!.id, state: 'superseded', reason: 'skip' }],
          }),
        /proof/,
      );
      const source = 'docs/design.md';
      const draft =
        '# Plan\n\n<!-- mdcomposer:meta\nkind: design\nstate: draft\n-->\n\n## Selection\n' +
        'Accepted D-3 by maintainer: preserve CSV headers.\n';
      write(source, draft);
      const decision = {
        id: 'D-3',
        authority: 'maintainer',
        section: 'selection',
        source,
        sha256: digest(draft),
      };
      for (const extra of [
        { authority: 'main' },
        { id: 'D' },
        { accepted: false },
        { conditional: true },
        { disposition: 'rejected' },
      ]) {
        const invalid = issue(id, 'decision', design!.revision, {
          criterion: design!.id,
          decision: { ...decision, ...extra },
        });
        assert.throws(
          () => plan(id, { criteria: [packageClaim, claim(design!.id, invalid)] }),
          /accepted decision/,
        );
        grants.pop();
      }
      const accepted = issue(id, 'decision', design!.revision, { criterion: design!.id, decision });
      const browser = issue(id, 'engineering', web!.revision, {
        criterion: web!.id,
        head: 'tip-ui',
      });
      const criteria = [packageClaim, claim(web!.id, browser), claim(design!.id, accepted)];
      const saved = plan(id, { criteria });
      write(source, draft + 'Newer decision');
      assert.throws(() => applyWorkPlan(saved), /stale/);
      write(source, draft);
      applyWorkPlan(saved);
      const view = row(id).assessment;
      assert.deepEqual(view.residual, []);
      assert.equal(view.integration.state, 'pending');
      assert.deepEqual(view.integration.overlaps, ['lock.json', 'src/output.ts']);
      assert.equal(view.activation.state, 'not-selected');
      assert.equal(read(source), draft);
      assert.throws(() => plan(id, { status: 'completed' }, narrow.source), /completion/);
      const partial = issue(id, 'integration', view.integration.revision, {
        head: 'merge',
        candidate: { 'lock.json': candidate['lock.json'] },
      });
      assert.throws(() => plan(id, { integration: partial }), /every affected output/);
      grants.pop();
      install();
      const integration = issue(id, 'integration', view.integration.revision, { head: 'merged' });
      amend(id, { integration });
      assert.equal(row(id).assessment.integration.state, 'verified');
      assert.equal(row(id).assessment.activation.state, 'not-selected');
      assert.throws(() => plan(id, { activation: integration }), /mismatched/);
      for (const extra of [
        { head: 'other' },
        { head: 'merged', candidate: { 'lock.json': candidate['lock.json'] } },
      ]) {
        const invalid = issue(id, 'activation', row(id).assessment.activation.revision, extra);
        assert.throws(() => plan(id, { activation: invalid }), /qualified engineering/);
        grants.pop();
      }
      const activation = issue(id, 'activation', row(id).assessment.activation.revision, {
        head: 'merged',
      });
      const pending = plan(id, { activation });
      grants.at(-1)!.revoked = true;
      install();
      assert.throws(() => applyWorkPlan(pending), /revoked/);
      grants.at(-1)!.revoked = false;
      install();
      applyWorkPlan(pending);
      assert.equal(row(id).assessment.activation.state, 'verified');
      assert.throws(
        () => plan(id, { status: 'completed', phase: 'closed' }, integration.source),
        /completion/,
      );
      amend(id, { implementationStatus: 'complete' });
      const current = row(id).assessment;
      const close = planWorkUpdate(work, {
        itemId: id,
        capabilityId: 'cli',
        completion: 'reviewed',
        expectedRevision: current.workRevision,
        source: 'review:qualified',
        changes: { status: 'completed' },
        review: {
          candidate,
          philosophies: 'Reviewed design fidelity and combined outputs',
          criteria: current.criteria.map(({ id, revision, text }) => ({
            id,
            revision,
            observation: text + ' met',
          })),
        },
      });
      write('lock.json', 'changed');
      assert.throws(() => applyWorkPlan(close), /stale/);
      assert.equal(reviewWork(work, { itemId: id }).ok, false);
      write('lock.json', '{}');
      applyWorkPlan(close);
      assert.equal(reviewWork(work, { itemId: id }).ok, true);
      assert.throws(() => plan(id, { outcome: 'Unreviewed' }), /reopen/);
      amend(id, { status: 'active', phase: 'verification' });
      assert.equal(row(id).assessment.residual.length, 3);
      assert.throws(() => plan(id, { criteria }), /mismatched/);
      assert.equal(readWork(work).state, 'ready');
    },
  );
}

test('whole work review includes the final page and refuses paged or malformed input', (t) => {
  const { work, write, read, capture } = evidenceFixture(t, 'legacy-json');
  capture('seed');
  const path = readWork(work).items[0]!.sourceFile;
  const cap = JSON.parse(read(path));
  cap.items = Array.from({ length: 202 }, (_, i) => ({
    id: 'x' + String(i + 1).padStart(3, '0'),
    title: 'Task',
    status: 'active',
    phase: 'planning',
    mode: 'TASK',
    implementationStatus: 'not-started',
    record: '../test.md',
    blockers: i === 201 ? ['blocked'] : [],
    nextAction: 'Review',
    history: [],
  }));
  write('docs/test.md', '# Task');
  write(path, JSON.stringify(cap));
  assert.equal(queryWork(work).items.length, 50);
  const review = reviewWork(work);
  assert.equal(review.items.length, 202);
  assert.equal(review.ok, false);
  assert.match(review.diagnostics.join(' '), /x202: blocked/);
  for (const bad of [null, false, { limit: 1 }, { cursor: queryWork(work).nextCursor }])
    assert.throws(() => reviewWork(work, bad as any), /unpaged/);
});
