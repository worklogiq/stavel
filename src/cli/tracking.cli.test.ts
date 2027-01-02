import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { sha, snapshot } from '../configuration/configuration.fixture.js';
import { discoveryFixture } from '../work/query.fixture.js';

for (const backend of ['legacy-json', 'markdown'] as const) {
  test(
    backend + ' explicit manual comparison and reviewed local import preserve external boundaries',
    (t) => {
      const { root, write, read } = discoveryFixture(t, backend);
      const config = JSON.parse(read('stavel.config.json'));
      const destination = {
        provider: 'github',
        instance: 'github.com',
        project: 'demo/sample',
        bindings: { 'issue.list': 'issues-list' },
      };
      config.workflow.issueTracking = {
        task: { enabled: true, destinations: ['public'] },
        idea: { enabled: false },
        destinations: { public: destination },
      };
      write('stavel.config.json', JSON.stringify(config));
      const run = (...args: string[]) =>
        spawnSync(
          process.execPath,
          [path.resolve('dist/stavel.cli.cjs'), ...args, '--target', root, '--json'],
          { cwd: root, encoding: 'utf8', timeout: 30000 },
        );
      const result = (...args: string[]) => {
        const r = run(...args);
        assert.equal(r.status, 0, r.stderr || r.stdout);
        return JSON.parse(r.stdout);
      };
      const discovery = result('tracking', 'discover', '--local');
      assert.equal(discovery.available, false);
      assert.equal(discovery.dispatch, false);
      assert.deepEqual(result('config', 'explain').issueRoutes.task, discovery);
      for (const flag of ['--preview', '--dry-run'])
        assert.deepEqual(result('config', 'explain', flag).issueRoutes.task, discovery);
      const request = {
        workflow: 'task',
        destination: 'public',
        audience: 'public',
        direction: 'inbound',
        all: true,
      };
      const compare = ['tracking', 'compare', '--input', 'review.json'];
      write('review.json', JSON.stringify(request));
      assert.notEqual(run(...compare).status, 0);
      const item = {
        id: '7',
        type: 'issue',
        state: 'open',
        objectId: 'obj7',
        url: 'https://github.com/demo/sample/issues/7',
        title: 'CSV export',
        body: 'PRIVATE-PROVIDER-TEXT',
        revision: 'r7',
      };
      const data = JSON.stringify({
        schemaVersion: 1,
        repositoryId: 'project-1',
        project: 'demo/sample',
        instance: 'github.com',
        principal: 'reviewer',
        audience: 'public',
        revision: 'rev-1',
        observedAt: '2026-01-01T12:00:00Z',
        complete: true,
        next: null,
        items: [item],
      });
      write('cache.json', data);
      const manual = { ...request, manual: { source: 'cache.json', sha256: sha(data) } };
      write('review.json', JSON.stringify(manual));
      const initial = snapshot(root);
      const report = result(...compare);
      assert.equal(report.coverage, 'complete');
      assert.equal(report.rows[0].state, 'missing');
      assert(!JSON.stringify(report).includes(item.body));
      assert.deepEqual(snapshot(root), initial);
      const decision = {
        id: '7',
        action: 'import',
        ownerId: 'cli',
        kind: 'task',
        reason: 'Explicit product commitment',
        text: 'Export CSV',
        outcome: 'Preserve headings',
        acceptance: ['Export includes heading row'],
      };
      const proposal = {
        ...manual,
        at: report.digest,
        source: 'user:review',
        disclosure: { approved: true, source: 'owner:approved' },
        decisions: [decision],
      };
      const edit = ['tracking', 'import', '--input', 'proposal.json'];
      write('proposal.json', JSON.stringify(proposal));
      const before = snapshot(root);
      const preview = result(...edit, '--preview');
      assert.match(preview.digest, /^[a-f0-9]{64}$/);
      assert(!JSON.stringify(preview).includes(item.body));
      assert.equal(preview.operations, undefined);
      assert.deepEqual(snapshot(root), before);
      write('proposal.json', JSON.stringify({ ...proposal, reviewedAt: preview.reviewedAt }));
      const reviewed = snapshot(root);
      for (const bad of [
        [...compare, '--apply'],
        [...edit, '--apply'],
        [...edit, '--approve', preview.digest],
        [...edit, '--apply', '--approve', '0'.repeat(64)],
      ])
        assert.notEqual(run(...bad).status, 0);
      assert.deepEqual(snapshot(root), reviewed);
      const applied = result(...edit, '--apply', '--approve', preview.digest);
      const list = result('work', 'list', '--work-type', 'task');
      assert.equal(list.total, 1);
      assert.equal(list.items[0].item.status, 'planned');
      assert.deepEqual(list.items[0].item.acceptance, decision.acceptance);
      assert(!JSON.stringify(list).includes(item.body));
      assert.equal(result(...compare).rows[0].state, 'associated');
      const rollback = ['migrate', 'rollback', '--journal', applied.journal];
      const imported = snapshot(root);
      for (const flag of ['--preview', '--dry-run']) {
        const refused = run(...rollback, '--approve', preview.digest, flag);
        assert.equal(refused.status, 1);
        assert.equal(JSON.parse(refused.stderr).code, 'unsupported-read-only-mode');
        assert.deepEqual(snapshot(root), imported);
      }
      assert.notEqual(run(...rollback).status, 0);
      assert.notEqual(run(...rollback, '--approve', '0'.repeat(64)).status, 0);
      assert.deepEqual(snapshot(root), imported);
      result(...rollback, '--approve', preview.digest);
      assert.equal(result('work', 'list', '--work-type', 'task').total, 0);
      assert.equal(result(...compare).rows[0].state, 'missing');
      assert.equal(read('cache.json'), data);
    },
  );
}
