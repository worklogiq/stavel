import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import test from 'node:test';
import { discoveryFixture } from '../work/query.fixture.js';
import { captureTask } from '../task/capture.service.js';
import { queryWork } from '../work/query.service.js';

for (const backend of ['legacy-json', 'markdown'] as const) {
  test(backend + ' direct completion is explicit, offline and repeatable', (t) => {
    const f = discoveryFixture(t, backend);
    const id = captureTask({
      root: f.root,
      ownerId: 'cli',
      requestId: 'direct',
      text: 'Build offline',
      outcome: 'Portable package',
      acceptance: ['Can install offline'],
    }).id!;
    const row = () => queryWork(f.work, { itemId: id }).items[0]!;
    f.update(id, {
      verification: {
        result: 'passed',
        results: [{ name: 'offline install', result: 'failed', required: true }, 'skipped'],
      },
    });
    const call = (...args: string[]) =>
      spawnSync(
        process.execPath,
        [path.resolve('dist/stavel.cli.cjs'), 'work', 'complete', '--id', id, ...args],
        {
          cwd: f.root,
          encoding: 'utf8',
          env: { ...process.env, STAVEL_REVIEW_AUTHORITY: path.join(f.root, 'absent.json') },
        },
      );
    const before = f.read(row().sourceFile);
    assert.notEqual(call('--id', id).status, 0);
    assert.notEqual(call('--apply').status, 0);
    for (const flag of ['--preview', '--dry-run']) {
      const preview = call(flag, '--json');
      assert.equal(preview.status, 0, preview.stderr);
      assert.equal(JSON.parse(preview.stdout).dryRun, true);
    }
    assert.equal(f.read(row().sourceFile), before);
    const direct = call();
    assert.equal(direct.status, 0, direct.stderr);
    assert.match(direct.stdout, /offline install failed/);
    const after = f.read(row().sourceFile);
    const again = call('--capability', 'cli', '--json');
    assert.equal(again.status, 0, again.stderr);
    const result = JSON.parse(again.stdout);
    assert.equal(result.changed, 0);
    assert.equal(result.completion, 'user-directed');
    assert.equal(result.verification.results[1], 'skipped');
    assert.match(result.gaps.join(' '), /offline install failed/);
    assert.equal(result.assessment.residual.length, 1);
    assert.equal(f.read(row().sourceFile), after);
  });
}
