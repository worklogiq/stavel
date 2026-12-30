import { deliveryFixture } from '../lifecycle/delivery-review.fixture.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import { spawnSync } from 'node:child_process';
import { fixture, snapshot, write, sha } from '../configuration/configuration.fixture.js';
import { resolveEngineeringContext } from '../inspection/engineering-context.service.js';

function target(t: TestContext) {
  const { root, directory } = fixture();
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  fs.mkdirSync(root);
  const cli = path.resolve('dist/stavel.cli.cjs');
  const run = (...args: string[]) =>
    spawnSync(process.execPath, [cli, ...args, '--target', root], {
      cwd: root,
      encoding: 'utf8',
      timeout: 30000,
      maxBuffer: 4 * 1024 * 1024,
    });
  const read = (...args: string[]) => {
    const r = run('context', ...args, '--json');
    assert.equal(r.status, 0, r.stderr || r.stdout);
    return JSON.parse(r.stdout);
  };
  return { root, run, read };
}

test('empty target can author and inspect without granting execution or writing setup', (t) => {
  const { root, run, read } = target(t);
  const view = read('--stage', 'design');
  assert.equal(view.governing.state, 'unconfigured');
  assert.equal(view.readiness.authoring, true);
  assert.equal(view.readiness.execute, false);
  assert.equal(view.authorized, false);
  const api = resolveEngineeringContext({ root, stage: 'design' });
  assert.equal(api.inputsDigest, view.inputsDigest);
  const human = run('context', '--stage', 'design');
  assert.equal(human.status, 0, human.stderr);
  for (const expected of [view.inputsDigest, view.nextAction, view.gate.result, ...view.blockers])
    assert(human.stdout.includes(expected));
  for (const args of [
    ['--stage', '5'],
    ['--stage', 'design', '--stage', 'execute'],
    ['--unknown'],
    ['--mode', 'vibe'],
    ['--stage', 'plan', '--mode', 'design'],
    ['--apply'],
    ['--intent', 'file', '--intent-ref', 'x'],
  ])
    assert.equal(run('context', ...args, '--json').status, 2);
  assert.deepEqual(snapshot(root), {});
});

test('context carries governing text even on filtered pages and refuses stale reads', (t) => {
  const { root, run, read } = target(t);
  const content = '# Principles\n\nProtect user data. Make operational failures observable.\n';
  const pin = { ref: 'principles.md', sha256: sha(content) };
  write(root, pin.ref, content);
  const main = {
    id: 'team.intent',
    scope: 'repository',
    role: 'governing',
    relation: 'bind',
    source: { kind: 'local', ...pin },
    decision: pin,
  };
  write(root, 'stavel.config.json', {
    schemaVersion: 1,
    workflow: { context: { schemaVersion: 1, mode: 'enforce' } },
    philosophies: {
      packs: [],
      concepts: {
        schemaVersion: 1,
        baseline: ['testing'],
        bindings: [main, { ...main, id: 'team.tests', role: 'subject', concept: 'testing' }],
      },
    },
  });
  const before = snapshot(root);
  const args = ['--stage', 'execute'];
  const page = read(...args, '--limit', '1');
  assert.equal(page.governing.head, main.id);
  assert.equal(page.gate.result, 'blocked');
  assert.equal(page.readiness.execute, false);
  assert.equal(page.rows.length, 1);
  assert.ok(page.nextCursor);
  const next = read(...args, '--limit', '1', '--cursor', page.nextCursor);
  assert.equal(next.inputsDigest, page.inputsDigest);
  assert.deepEqual(next.blockers, page.blockers);
  assert.equal(next.governing.revision, page.governing.revision);
  const exact = [...args, '--text', main.id, '--at', page.inputsDigest];
  assert.match(read(...exact).text, /Protect user data/);
  const check = run('check', '--context', ...args, '--json');
  assert.equal(check.status, 1, check.stderr);
  assert.equal(JSON.parse(check.stdout).context.inputsDigest, page.inputsDigest);
  assert.deepEqual(snapshot(root), before);
  write(root, pin.ref, content + 'Minimize disclosure.\n');
  for (const stale of [exact, [...args, '--limit', '1', '--cursor', page.nextCursor]]) {
    const result = run('context', ...stale, '--json');
    assert.equal(result.status, 1, result.stderr);
    assert(!result.stdout.includes('Minimize disclosure'));
  }
});

test('CLOSE context reports the live verdict on the same base and refuses reuse after evidence changes', (t) => {
  const { root, status, verdict, write } = deliveryFixture(t);
  const cli = path.resolve('dist/stavel.cli.cjs');
  const read = () => {
    const child = spawnSync(
      process.execPath,
      [
        cli,
        'context',
        '--stage',
        'close',
        '--changed',
        '--base',
        'main',
        '--target',
        root,
        '--json',
      ],
      { encoding: 'utf8', timeout: 60000, maxBuffer: 4 * 1024 * 1024 },
    );
    assert.equal(child.status, 0, child.stderr);
    return JSON.parse(child.stdout);
  };
  const initial = status();
  assert.equal(initial.state, 'missing');
  assert.equal(read().verdict.subject, initial.subject);
  verdict(initial.basis);
  const approved = read();
  assert.equal(approved.verdict.state, 'passed', JSON.stringify(approved.verdict));
  assert.equal(approved.authorized, false);
  write('trace.txt', 'Withdrawn verification');
  const stale = read();
  assert.notEqual(stale.verdict.state, 'passed');
  assert.equal(stale.gate.result, 'blocked');
});
