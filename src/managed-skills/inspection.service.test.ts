import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { distributionIdentity } from '../distribution/identity.service.js';
import { exportSkill } from '../export/export.service.js';
import { inspectManagedSkills } from './inspection.service.js';
import { fixture, write, plan, snapshot } from './managed-skills.fixture.js';
import { applyManagedSkills } from './managed-skills.service.js';
import type { ManagedSkillSession } from './managed-skills.types.js';
import { recoverManagedSkills } from './recovery.service.js';

for (const scope of ['user', 'project'] as const) {
  test(
    scope + ' integrity, selected content and host session are independent after refresh',
    (t) => {
      const f = fixture(t);
      const selected = {
        ...f,
        hosts: ['codex' as const],
        scope,
        projectRoot: path.join(path.dirname(f.sourceRoot), 'project'),
      };
      const oldSource = path.join(path.dirname(f.sourceRoot), 'prior');
      const paths = ['plan', 'review', 'strict', 'design', 'execute', 'close'].map(
        (id) => 'guidance/' + id + '.md',
      );
      for (const file of paths) write(f.sourceRoot, 'skills/stavel/' + file, '# previous\n');
      exportSkill({ sourceRoot: f.sourceRoot, output: oldSource });
      applyManagedSkills(plan(selected));
      const original = inspectManagedSkills(selected);
      const item = original.installations[0];
      const old = original.reference;
      assert.equal(item.integrity, 'intact');
      assert.equal(item.freshness, 'current');
      assert.equal(item.active, 'unknown');
      assert.equal(item.installedFingerprint, old.fingerprint);
      assert.equal(distributionIdentity(oldSource).fingerprint, old.fingerprint);
      const absoluteDestination = item.absoluteDestination;
      write(absoluteDestination, 'local.md', 'preserve');
      for (const file of paths)
        write(f.sourceRoot, 'skills/stavel/' + file, '# require evidence\n');
      write(f.sourceRoot, 'skills/stavel/SKILL.md', '# Updated\n');
      const report = inspectManagedSkills(selected);
      const stale = report.installations[0];
      assert.equal(report.reference.version, old.version);
      assert.equal(stale.integrity, 'intact');
      assert.equal(stale.freshness, 'different-content');
      assert.deepEqual(
        stale.differences.modified,
        ['SKILL.md', 'assets/manifest.json', ...paths].sort(),
      );
      assert.deepEqual(stale.additions, ['local.md']);
      assert.notEqual(stale.installedFingerprint, report.sourceFingerprint);
      assert.equal(stale.active, 'unknown');
      const session = (bundle: typeof old): ManagedSkillSession => ({
        id: 'run-2',
        observe: (host) => ({
          host,
          scope,
          absoluteDestination,
          sessionId: 'run-2',
          entrypointSha256: bundle.entrypointSha256,
          fingerprint: bundle.fingerprint,
        }),
      });
      const refresh = plan(selected, 'update');
      assert.throws(
        () => applyManagedSkills(refresh, { failAfterOperations: 1 }),
        /earlier writes/,
      );
      recoverManagedSkills(refresh, { mode: 'rollback' });
      assert.equal(
        inspectManagedSkills(selected).installations[0].installedFingerprint,
        old.fingerprint,
      );
      assert.equal(fs.readFileSync(path.join(absoluteDestination, 'local.md'), 'utf8'), 'preserve');
      applyManagedSkills(plan(selected, 'update'));
      assert.equal(plan(selected, 'update').plan.operations.length, 0);
      const current = inspectManagedSkills(selected).installations[0];
      assert.equal(current.freshness, 'current');
      assert.equal(current.active, 'unknown');
      assert.equal(inspectManagedSkills(selected, session(old)).installations[0].active, 'stale');
      const loaded = session(report.reference);
      assert.equal(inspectManagedSkills(selected, loaded).installations[0].active, 'current');
      assert.equal(
        inspectManagedSkills(selected, { ...loaded, id: 'run-3' }).installations[0].active,
        'unknown',
      );
      assert.equal(
        inspectManagedSkills(selected, {
          ...loaded,
          observe: () => {
            throw Error('no host');
          },
        }).installations[0].active,
        'unknown',
      );
      assert.equal(
        inspectManagedSkills(selected, {
          ...loaded,
          observe: (host) => ({ ...loaded.observe(host)!, absoluteDestination: oldSource }),
        }).installations[0].active,
        'unknown',
      );
      assert.equal(
        inspectManagedSkills(selected, {
          ...loaded,
          observe: (host) => ({ ...loaded.observe(host)!, entrypointSha256: old.entrypointSha256 }),
        }).installations[0].active,
        'stale',
      );
      const moved = path.join(path.dirname(f.sourceRoot), 'moved');
      fs.renameSync(f.sourceRoot, moved);
      const relocated = { ...selected, sourceRoot: moved };
      assert.equal(inspectManagedSkills(relocated).installations[0].active, 'unknown');
      assert.equal(plan(relocated, 'update').plan.operations.length, 0);
      write(moved, 'dist/stavel.runtime.cjs', 'changed executable');
      const drift = inspectManagedSkills(relocated);
      assert.equal(drift.reference.version, old.version);
      assert.notEqual(drift.reference.runtimeSha256, old.runtimeSha256);
      assert.equal(drift.installations[0].freshness, 'different-content');
      assert.equal(drift.installations[0].integrity, 'intact');
      write(absoluteDestination, 'scripts/stavel.runtime.cjs', 'local edit');
      fs.unlinkSync(path.join(absoluteDestination, 'scripts/mdcomposer.cli.cjs'));
      const before = snapshot(absoluteDestination);
      const conflicted = inspectManagedSkills(relocated).installations[0];
      assert.equal(conflicted.integrity, 'changed');
      assert.deepEqual(conflicted.differences.missing, ['scripts/mdcomposer.cli.cjs']);
      assert.ok(conflicted.differences.modified.includes('scripts/stavel.runtime.cjs'));
      assert.throws(() => plan(relocated, 'update'), /conflict/);
      assert.deepEqual(snapshot(absoluteDestination), before);
    },
  );
}
