import test from 'node:test';
import { planWorkUpdate } from './update.service.js';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { deliveryFixture } from '../lifecycle/delivery-review.fixture.js';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import { applyWorkPlan, recoverWork } from './application.service.js';
import {
  previewCheckedClose,
  applyCheckedClose,
  verifyCloseSeal,
} from './checked-close.service.js';
import { guardReviewPlan } from '../lifecycle/review-effects.service.js';
import type { MigrationPlan } from '../framework.types.js';

test('legacy completion remains guarded for an extension-independent registry source', (t) => {
  const f = deliveryFixture(t);
  const registry = JSON.parse(f.read('docs/work-index.json'));
  const original = f.row(f.id).sourceFile;
  const moved = original.replace('.json', '.data');
  const legacy = JSON.parse(f.read(original));
  // An unrelated field must not make an open legacy idea appear already closed.
  legacy.items[0].coordinationStatus = 'completed';
  f.write(moved, jsonText(legacy));
  const record = registry.capabilities[0];
  record.statusFile = record.statusFile.replace('.json', '.data');
  f.write('docs/work-index.json', jsonText(registry));
  assert.equal(f.row(f.id).sourceFile, moved);
  const plan = planWorkUpdate(f.work, f.update);
  assert.throws(() => applyWorkPlan(plan), /checked CLOSE/);
  assert.equal(f.row(f.id).item.status, 'active');
});

for (const backend of ['legacy-json', 'markdown'] as const) {
  test(
    'h6 ' +
      backend +
      ': frozen completion requires external independent review, evidence and exact recovery',
    (t) => {
      const f = deliveryFixture(t, backend);
      const { selection, update, root } = f;
      f.commit('h5');
      if (backend === 'markdown') {
        f.write('trace.txt', 'Final check before close. Denied, retained and cleaned.');
        const owner = path.posix.dirname(f.row(f.id).sourceFile);
        update.closureEvidence.push(path.posix.relative(owner, 'trace.txt'));
      }
      const h5 = f.status();
      f.verdict(h5.basis);
      assert.equal(f.status().state, 'passed');
      const pending = previewCheckedClose(selection, {}, update);
      const { plan, digest: approved, review } = pending;
      assert.equal(review.state, 'missing');
      assert.notEqual(plan.basis.candidate, h5.basis.candidate);
      const effect = plan.work.changes.at(-1)!;
      const destination = path.join(root, effect.path);
      const original = fs.readFileSync(destination);
      const apply = () => applyCheckedClose(selection, JSON.parse(jsonText(plan)), approved);
      assert.throws(() => applyWorkPlan(plan.work), /checked CLOSE/);
      assert.throws(
        () => guardReviewPlan({ root, operations: plan.work.changes } as unknown as MigrationPlan),
        /checked CLOSE/,
      );
      assert.throws(apply, /independent/);
      const rejected = f.verdict(plan.basis, { verdict: 'failed' });
      assert.throws(apply, /failed/);
      const shifted = structuredClone(plan);
      shifted.now = new Date(Date.parse(shifted.now) + 1).toISOString();
      assert.throws(() => applyCheckedClose(selection, shifted, approved), /digest/);
      assert.throws(
        () => applyCheckedClose(selection, shifted, digest(jsonText(shifted))),
        /Changed CLOSE/,
      );
      f.verdict(plan.basis);
      f.grant('checked-close', plan.basis, { requester: 'owner' });
      assert.throws(apply, /receipt/);
      const receipt = f.grant('delivery-receipt', plan.basis, { receipt: 'ticket' });
      f.git('branch', '-f', 'main', 'HEAD');
      assert.throws(apply, /Changed CLOSE/);
      f.git('branch', '-f', 'main', 'HEAD~1');
      f.write('control.ts', 'relaxed');
      assert.throws(apply, /control|coverage|work|proof/);
      f.write('control.ts', 'protected');
      assert.equal(digest(fs.readFileSync(destination)), digest(original));
      const rename = fs.renameSync;
      const evidence = plan.work.changes[0];
      if (backend === 'markdown') assert.match(evidence.path, /^\.stavel-config\/evidence\//);
      let once = true;
      const mock = t.mock.method(fs, 'renameSync', (...args: Parameters<typeof fs.renameSync>) => {
        if (once && String(args[1]) === destination) {
          once = false;
          if (backend === 'markdown') {
            rename(...args);
            f.write(evidence.path, 'intervening evidence edit');
            return;
          }
          throw Error('fixture interruption');
        }
        return rename(...args);
      });
      try {
        assert.throws(apply, /explicit recovery/);
      } finally {
        mock.mock.restore();
      }
      assert.deepEqual(fs.readFileSync(destination), original);
      const substituted = JSON.parse(f.read(plan.work.runtimeDirectory + '/journal.json')).plan;
      substituted.checkedClose.selection.base = plan.basis.base;
      assert.throws(() => verifyCloseSeal(substituted), /Changed protected CLOSE binding/);
      if (backend === 'markdown') {
        assert.equal(f.read(evidence.path), 'intervening evidence edit');
        assert.throws(() => recoverWork(f.work), /evidence|source/);
        f.write(evidence.path, f.read('trace.txt'));
        const prior = process.env.STAVEL_CONFIRMATION_AUTHORITY;
        try {
          process.env.STAVEL_CONFIRMATION_AUTHORITY = f.authority;
          assert.throws(() => recoverWork(f.work), /proposal confirmation/);
        } finally {
          if (prior === undefined) delete process.env.STAVEL_CONFIRMATION_AUTHORITY;
          else process.env.STAVEL_CONFIRMATION_AUTHORITY = prior;
        }
      }
      receipt.revoked = true;
      f.save();
      assert.throws(() => recoverWork(f.work), /revoked/);
      receipt.revoked = false;
      f.save();
      f.write('worker.ts', 'unreviewed()');
      assert.throws(() => recoverWork(f.work), /candidate|source/);
      f.write('worker.ts', 'authorize(); read();');
      assert.deepEqual(fs.readFileSync(destination), original);
      assert.equal(recoverWork(f.work).recovered, true);
      assert.equal(f.row(f.id).item.status, 'completed');
      assert.equal(digest(fs.readFileSync(destination)), effect.afterHash);
      assert.ok(
        JSON.parse(fs.readFileSync(f.authority, 'utf8')).grants.some(
          (g: { id: string }) => g.id === rejected.id,
        ),
      );
    },
  );
}

test('CLOSE rechecks receipt expiry between evidence and publication and restores an open status', (t) => {
  const f = deliveryFixture(t, 'markdown');
  const expiry = Date.now() + 3600000;

  f.save();
  f.commit('h5');
  f.write('trace.txt', 'Denied before reading and checked retention.');
  f.update.closureEvidence.push(
    path.posix.relative(path.posix.dirname(f.row(f.id).sourceFile), 'trace.txt'),
  );
  const { plan, digest: approval } = previewCheckedClose(f.selection, {}, f.update);
  f.verdict(plan.basis);
  f.grant('checked-close', plan.basis, { requester: 'owner' });
  f.grant('delivery-receipt', plan.basis, {
    receipt: 'ticket',
    until: new Date(expiry).toISOString(),
  });
  assert(plan.work.changes.length > 1);
  const rename = fs.renameSync;
  const now = Date.now;
  let at = 0;
  t.mock.method(Date, 'now', () => at || now());
  t.mock.method(fs, 'renameSync', (...args: Parameters<typeof fs.renameSync>) => {
    rename(...args);
    if (String(args[1]) === path.join(f.root, plan.work.changes[0].path)) at = expiry;
  });
  assert.throws(() => applyCheckedClose(f.selection, plan, approval), /explicit recovery/);
  assert.equal(at, expiry);
  assert.equal(f.row(f.id).item.status, 'active');
  assert.throws(() => recoverWork(f.work));
  at = 0;
  assert.equal(recoverWork(f.work).recovered, true);
  assert.equal(f.row(f.id).item.status, 'completed');
});

for (const backend of ['legacy-json', 'markdown'] as const) {
  test(backend + ' retires interrupted old TASK seals without completing the task', (t) => {
    const f = deliveryFixture(t, backend);
    const itemId = f.task('obsolete', ['Inspect errors']);
    const identity = { itemId, capabilityId: 'cli' };
    const input = {
      ...identity,
      changes: { status: 'completed' },
      source: 'user:fixture',
      completion: 'user-directed' as const,
      expectedRevision: f.row(itemId).assessment.workRevision,
    };
    const { id: _id, ...body } = planWorkUpdate(f.work, input);
    // A pre-upgrade plan carries an old CLOSE seal and cannot confer current authority.
    const old = { ...body, checkedClose: { basis: { work: identity } } };
    const plan = { ...old, id: digest(jsonText(old)) } as import('./work.types.js').WorkPlan;
    assert.throws(() => applyWorkPlan(plan), /Obsolete TASK/);
    const journal = jsonText({ schemaVersion: 1, plan });
    f.write(plan.runtimeDirectory + '/journal.json', journal);
    f.write(
      '.stavel/runtime/writer.lock',
      jsonText({
        schemaVersion: 1,
        planId: plan.id,
        journalSha256: digest(journal),
        pid: process.pid,
      }),
    );
    const source = f.row(itemId).sourceFile;
    const before = f.read(source);
    f.write(source, before + ' ');
    assert.throws(() => recoverWork(f.work), /stale/);
    f.write(source, before);
    assert.equal(recoverWork(f.work, { dryRun: true }).retiredTaskClose, true);
    assert.equal(recoverWork(f.work).changed, 0);
    assert.equal(f.read(source), before);
    assert.equal(applyWorkPlan(planWorkUpdate(f.work, input)).changed, 1);
  });
}
