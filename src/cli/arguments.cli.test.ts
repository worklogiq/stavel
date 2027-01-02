import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dispatcher } from './dispatcher.fixture.js';
import { applyChangeReview } from '../configuration/change-review.service.js';
import test from 'node:test';
import { parse, readOnlyRefusal } from './arguments.cli.js';
import { reviewFixture } from '../configuration/change-review.fixture.js';
import { snapshot } from '../configuration/configuration.fixture.js';

test('read-only dispatch admits reviewed routes only and retains distinct flag meanings', () => {
  for (const flag of ['--preview', '--dry-run']) {
    for (const route of [
      'future',
      'work future',
      'migrate future',
      'tracking prepare --operation id',
      'tracking apply',
      'tracking reserve',
      'packet future',
    ]) {
      const request = parse([...route.split(' '), flag]);
      assert.deepEqual(readOnlyRefusal(request)?.flags, [flag], route);
    }
    for (const route of [
      'init',
      'update',
      'skills resume',
      'skills rollback',
      'skills ensure',
      'hooks disable',
      'config activate',
      'config explain',
      'philosophies list',
      'philosophies resolve',
      'context',
      'work recover',
      'work apply',
      'work complete',
      'work create',
      'work migrate',
      'packet archive',
      'packet update',
      'packet plan',
      'doctor --repair',
      'lint baseline --tighten',
      'tracking prepare',
      'tracking reconcile',
      'task promote',
      'task',
      'idea',
      'defect',
      'artifacts plan',
      'migrate navigation',
    ]) {
      const request = parse([...route.split(' '), flag, flag]);
      assert.equal(readOnlyRefusal(request), undefined, route);
      assert(request.flags.has(flag.slice(2)));
    }
  }
  for (const route of [
    'config edit',
    'tracking import',
    'tracking recover',
    'tracking export',
    'review close',
    'work legacy-interpret',
  ]) {
    assert.equal(readOnlyRefusal(parse([...route.split(' '), '--preview'])), undefined);
    assert(readOnlyRefusal(parse([...route.split(' '), '--dry-run'])));
  }
  assert.throws(() => parse(['init', '--name=--preview']), /missing value/);
  assert.throws(() => parse(['init', '--name', '--preview']), /missing value/);
  assert.throws(() => parse(['migrate', '--preview', 'resume']), /unexpected argument/);
  assert.equal(parse(['init', '--name=example--preview']).flags.size, 0);
});

test('existing query validators retain selection errors', () => {
  for (const args of [
    ['changes', '--preview'],
    ['changes', 'review', '--dry-run'],
    ['capabilities', 'list', '--preview'],
  ]) {
    const result = spawnSync(process.execPath, ['dist/stavel.cli.cjs', ...args], {
      encoding: 'utf8',
    });
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, /Refused:/);
  }
});

test('unsupported requests refuse before any scope, input or approval lookup', () => {
  for (const args of [
    ['tracking', 'prepare', '--operation', 'id', '--preview'],
    ['tracking', 'prepare', '--apply', '--dry-run'],
    ['config', 'edit', '--dry-run'],
    ['work', 'complete', '--apply', '--dry-run'],
    ['future', '--preview'],
  ]) {
    const result = spawnSync(
      process.execPath,
      ['dist/stavel.cli.cjs', ...args, '--answers', 'missing.json', '--json'],
      { encoding: 'utf8' },
    );
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.equal(JSON.parse(result.stderr).code, 'unsupported-read-only-mode');
  }
});

test('valid change review approval cannot turn read-only recovery into consent', async (t) => {
  const { root, preview, approve, read } = reviewFixture(t);
  const p = preview();
  approve(p);
  // Recover in the caller that observed the interruption. A short-lived child
  // PID can be reassigned before the positive control on busy Windows hosts.
  assert.throws(
    () => applyChangeReview({ root, preview: p }, { failAfterOperations: 1 }),
    /injected/,
  );
  const { journal } = JSON.parse(read('.stavel/runtime/writer.lock').toString());
  const runCli = dispatcher();
  const run = async (action: string, ...flags: string[]) => {
    let stdout = '',
      stderr = '';
    const status = await runCli(
      [
        'migrate',
        action,
        '--target',
        root,
        '--journal',
        journal,
        '--approve',
        p.approval!,
        ...flags,
        '--json',
      ],
      {
        out: (text) => {
          stdout += text;
        },
        error: (text) => {
          stderr += text;
        },
      },
    );
    return { status, stdout, stderr };
  };
  const before = snapshot(root);
  for (const action of ['resume', 'rollback']) {
    for (const flags of [
      ['--preview'],
      ['--dry-run'],
      ['--apply', '--dry-run'],
      ['--preview', '--dry-run'],
      ['--dry-run', '--preview'],
    ]) {
      const refused = await run(action, ...flags);
      assert.equal(refused.status, 1, refused.stderr);
      assert.equal(refused.stdout, '');
      const response = JSON.parse(refused.stderr);
      assert.equal(response.command, 'migrate ' + action);
      assert.equal(response.code, 'unsupported-read-only-mode');
      assert.match(response.message, /retain the journal/);
      assert.deepEqual(snapshot(root), before);
    }
  }
  const resumed = await run('resume');
  assert.equal(resumed.status, 0, resumed.stderr);
  assert.notDeepEqual(snapshot(root), before);
});
