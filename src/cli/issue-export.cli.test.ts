import assert from 'node:assert/strict';
import test from 'node:test';
import path from 'node:path';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { snapshot } from '../configuration/configuration.fixture.js';
import { exportFixture } from '../issue-tracking/issue-export.fixture.js';
import { parse } from './arguments.cli.js';
import { runIssueExport } from './issue-export.cli.js';
import { discoverScope } from '../guided/scope.service.js';
import { dispatcher } from './dispatcher.fixture.js';

test('unsupported read-only modes never ask for scope in a nested project', async (t) => {
  const { root, write } = exportFixture(t);
  const runCli = dispatcher();
  write('package.json', '{}');
  write('nested/package.json', '{}');
  const cwd = process.cwd();
  try {
    process.chdir(path.join(root, 'nested'));
    assert.equal(discoverScope().state, 'ambiguous');
    let questions = 0;
    for (const args of [
      ['tracking', 'prepare', '--operation', 'op', '--preview'],
      ['tracking', 'prepare', '--operation', 'op', '--dry-run'],
      ['work', 'complete', '--apply', '--dry-run'],
      ['config', 'edit', '--dry-run'],
    ]) {
      let error = '';
      assert.equal(
        await runCli(args, {
          ask: async () => {
            questions++;
            return '1';
          },
          error: (text) => {
            error += text;
          },
        }),
        1,
      );
      assert.match(error, /refuses/);
    }
    assert.equal(questions, 0);
  } finally {
    process.chdir(cwd);
  }
});

test('tracking requires an independent writer and separate approvals for reservation, send and recovery', async (t) => {
  const { root, input, write, host, calls, ledger, denied } = exportFixture(t);
  const { root: _root, ...request } = input;
  write('proposal.json', JSON.stringify(request));
  const before = snapshot(root);
  const cli = path.resolve('dist/stavel.cli.cjs');
  const offline = spawnSync(
    process.execPath,
    [cli, 'tracking', 'export', '--target', root, '--input', 'proposal.json', '--preview'],
    { cwd: root, encoding: 'utf8' },
  );
  assert.equal(offline.status, 1, offline.stderr);
  assert.equal(JSON.parse(offline.stdout).state, 'unavailable');
  assert(!offline.stdout.includes(input.body));
  assert.deepEqual(snapshot(root), before);
  async function run(data: unknown, code: number, ...args: string[]) {
    const parsed = parse([
      'tracking',
      ...args,
      '--json',
      ...(data === undefined ? [] : ['--input', 'proposal.json']),
    ]);
    let output = '';
    const result = await runIssueExport(
      {
        parsed,
        values: parsed.values,
        flags: parsed.flags,
        input: <T>() => data as T,
        out: (text) => {
          output += text;
        },
        issueExportHost: host,
        sourceRoot: undefined,
      },
      root,
    );
    assert.equal(result, code, output);
    return JSON.parse(output);
  }
  const preview = await run(request, 0, 'export', '--preview');
  assert.equal(preview.state, 'preview');
  await assert.rejects(run({ ...request, root }, 0, 'export'), /selection/);
  await assert.rejects(run(request, 0, 'export', '--apply'), /preview/);
  await assert.rejects(run(request, 0, 'reserve', '--apply'), /approve/);
  assert.equal(ledger().operations.length, 0);
  const { operation } = await run(request, 0, 'reserve', '--apply', '--approve', preview.digest);
  const prepared = await run(undefined, 0, 'prepare', '--operation', operation, '--apply');
  const batch = { operations: [operation] };
  await assert.rejects(run(batch, 0, 'apply', '--apply', '--approve', preview.digest), /approve/);
  assert.equal(calls().sends, 0);
  denied.add('link');
  const send = ['apply', '--apply', '--approve', prepared.digest];
  const runCli = dispatcher();
  write('batch.json', JSON.stringify(batch));
  const preparedState = ledger();
  const preparedFiles = snapshot(root);
  for (const flag of ['--preview', '--dry-run']) {
    let error = '';
    const status = await runCli(
      ['tracking', ...send, '--target', root, '--input', path.join(root, 'batch.json'), flag],
      {
        issueExportHost: host,
        error: (text) => {
          error += text;
        },
      },
    );
    assert.equal(status, 1, error);
    assert.match(error, /refuses/);
    assert.deepEqual(ledger(), preparedState);
    assert.deepEqual(snapshot(root), preparedFiles);
    assert.equal(calls().sends, 0);
  }
  await run(batch, 1, ...send);
  assert.equal(ledger().operations[0].state, 'confirmed');
  denied.clear();
  const recovery = ['recover', '--operation', operation];
  const local = await run(undefined, 0, ...recovery, '--preview');
  assert.equal(local.state, 'preview');
  const fixed = await run(undefined, 0, ...recovery, '--apply', '--approve', local.digest);
  assert.equal(fixed.state, 'linked');
  await run(batch, 0, ...send);
  assert.deepEqual(calls(), { sends: 1, verifies: 1 });
});
