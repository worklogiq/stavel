import { planWorkUpdate } from './update.service.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { captureDefect } from '../idea/defect.service.js';
import { evidenceFixture } from './evidence.fixture.js';
import { readWork } from './reader.service.js';
import { reviewWork } from './review.service.js';
import { queryWork } from './query.service.js';
import { summarizeWork } from './summary.service.js';
import { applyWorkPlan, recoverWork } from './application.service.js';
import { planWorkArchive } from './archive.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';

for (const backend of ['legacy-json', 'markdown'] as const) {
  test(
    backend +
      ': preserve unknowns and origin, triage duplicates, complete two fixes, retest independently, reopen, archive',
    (t) => {
      const { root, work, issue, plan, amend, task, row, read, grants, install, write } =
        evidenceFixture(t, backend);
      const reported = {
        root,
        summary: 'CSV header lost',
        observed: null,
        expected: null,
        ownerId: 'cli',
        source: 'user:test',
        requestId: 'issue',
      };
      assert.equal(queryWork(work, { workType: 'defect' }).total, 0);
      assert.throws(() => captureDefect({ ...reported, summary: 'unknown' }), /mismatch/);
      const first = captureDefect(reported);
      const id = first.id!;
      assert.match(first.recordPath!, /^docs\/dev\/defects\//);
      const original = read(first.recordPath!).match(/<!-- stavel:defect[\s\S]*?-->/)![0];
      const second = captureDefect({ ...reported, requestId: 'second' }).id!;
      assert.equal(summarizeWork(readWork(work)).counts.initiatives, 0);
      assert.equal(summarizeWork(readWork(work)).counts.defects, 2);
      assert.throws(() => plan(id, { status: 'cancelled' }), /attempts and conditions/);
      assert.throws(() => plan(id, { status: 'cancelled', duplicateOf: id }), /cyclic/);
      amend(second, { status: 'cancelled', duplicateOf: id });
      assert.deepEqual(row(id).edges.duplicates, [second]);
      amend(second, { status: 'active', phase: 'exploration', observation: 'New account fails' });
      assert.equal(row(second).item.duplicateOf, undefined);
      amend(second, { status: 'cancelled', attempts: 'Five tries', conditions: 'Fresh profile' });
      assert.throws(() => plan(id, { details: { version: 2 } }), /version/);
      assert.throws(() => plan(id, { packetFile: 'packet.json' }), /standalone/);
      const facts = {
        version: 1,
        observed: 'Empty bytes',
        expected: 'CSV header',
        severity: 'major',
        impact: 'Invalid data',
      };
      amend(id, { status: 'active', details: facts });
      amend(id, { status: 'blocked', blockers: ['No access'] });
      amend(id, { status: 'active', blockers: [] });
      for (const suffix of ['writer', 'reader']) {
        const fix = task(suffix, ['Fixture passes for ' + suffix]);
        amend(fix, { status: 'active', remediates: [id] });
        applyWorkPlan(
          planWorkUpdate(work, {
            capabilityId: 'cli',
            itemId: fix,
            source: 'user:fixture',
            completion: 'user-directed',
            expectedRevision: row(fix).assessment.workRevision,
            changes: { status: 'completed' },
          }),
        );
      }
      assert.equal(row(id).edges.remediations.length, 2);
      assert.equal(row(id).item.status, 'active');
      const close = { status: 'completed', phase: 'closed' };
      assert.throws(() => plan(id, close), /verification|retest/);
      amend(id, { phase: 'verification' });
      const rev = row(id).assessment.revision;
      const bad = issue(id, 'defect', rev, { implementers: ['qa'] });
      assert.throws(
        () => plan(id, { ...close, verification: bad }, bad.source),
        /independent retest/,
      );
      grants.pop();
      install();
      for (const extra of [
        { implementers: [] },
        { conditional: 'true' },
        { kind: undefined },
        { reproduction: '<!-- pending -->' },
      ]) {
        const invalid = issue(id, 'defect', rev, extra);
        assert.throws(
          () => plan(id, { ...close, verification: invalid }, invalid.source),
          /retest|mismatched|unsupported/,
        );
        grants.pop();
      }
      const proof = issue(id, 'defect', rev);
      for (const until of ['2095', '2095-02-31T00:00:00Z']) {
        grants.at(-1)!.until = until;
        install();
        assert.throws(() => plan(id, { ...close, verification: proof }, proof.source), /grant/);
      }
      grants.at(-1)!.until = '2099-01-01T00:00:00Z';
      install();
      const prepared = plan(id, { ...close, verification: proof }, proof.source);
      grants.at(-1)!.revoked = true;
      install();
      assert.throws(() => applyWorkPlan(prepared), /revoked/);
      grants.at(-1)!.revoked = false;
      install();
      const originalRename = fs.renameSync;
      let calls = 0;
      t.mock.method(fs, 'renameSync', (...args: Parameters<typeof fs.renameSync>) => {
        if (++calls === 2) throw new Error('test interruption');
        originalRename(...args);
      });
      try {
        assert.throws(() => applyWorkPlan(prepared), /test interruption/);
      } finally {
        t.mock.restoreAll();
      }
      assert.equal(recoverWork(work).recovered, true);
      assert.equal(row(id).assessment.verification!.verifier, 'qa');
      assert.equal(reviewWork(work, { itemId: id }).ok, true);
      assert.throws(() => plan(id, { details: { ...facts, severity: 'low' } }), /reopen/);
      write('src/output.ts', 'regression');
      assert.equal(row(id).assessment.disposition, 'unverified');
      assert.equal(reviewWork(work, { itemId: id }).ok, false);
      amend(id, { status: 'active', phase: 'exploration', observation: 'Regression with Unicode' });
      assert.equal(row(id).item.verification, undefined);
      assert(
        row(id).item.history!.some((e: any) => e.closureReferences?.[0]?.sha256 === proof.sha256),
      );
      amend(id, { phase: 'verification' });
      assert.notEqual(row(id).assessment.revision, rev);
      write('src/output.ts', 'merged');
      assert.throws(() => plan(id, { ...close, verification: proof }, proof.source), /stale/);
      const fresh = issue(id, 'defect', row(id).assessment.revision);
      amend(id, { ...close, verification: fresh }, fresh.source);
      const distribution = locateDistribution();
      const resolution = resolveRepositoryConfiguration({
        root,
        packagedBaseline: distribution.config,
        packagedDefinitions: packagedConfigurationDefinitions(distribution),
      });
      applyPlan(
        planWorkArchive({
          root,
          resolution,
          input: { id, instruction: 'user:archive fixture', documentState: 'deprecated' },
        }),
      );
      const retry = captureDefect(reported);
      assert.equal(retry.id, id);
      assert.equal(retry.state, 'existing');
      assert(read(retry.recordPath!).includes(original));
      assert.equal(queryWork(work, { archive: 'archived', workType: 'defect' }).total, 1);
      assert.throws(
        () => plan(id, { status: 'active', phase: 'exploration', observation: 'Resurfaced' }),
        /restore/,
      );
    },
  );
}
