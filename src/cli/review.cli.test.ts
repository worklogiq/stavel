import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fixture } from '../philosophies/concept.fixture.js';
import assert from 'node:assert/strict';
import { deliveryFixture } from '../lifecycle/delivery-review.fixture.js';
import { parse } from './arguments.cli.js';
import type { CliCommandContext } from './cli.types.js';
import { runReview } from './review.cli.js';

test('review CLI withholds mandatory PR, replays checked completion preview outside evaluated tree', (t) => {
  const f = deliveryFixture(t);
  const command = (words: string[], data?: unknown) => {
    const parsed = parse(['review', ...words, '--json', '--base', 'main']);
    let output = '';
    const code = runReview({
      parsed,
      root: f.root,
      flags: parsed.flags,
      values: parsed.values,
      input: () => data,
      required: (name: string) => parsed.values[name],
      out: (s: string) => (output += s),
    } as unknown as CliCommandContext);
    return { code, report: JSON.parse(output) };
  };
  f.commit('review');
  assert.equal(command(['pr']).code, 1);
  const status = command(['status']);
  assert.equal(status.code, 2);
  f.grant('pr-decline', status.report.basis);
  assert.equal(command(['pr']).code, 1);
  f.verdict(status.report.basis);
  assert.equal(command(['pr']).code, 0);
  const args = ['close', '--input', 'external.json'];
  const pending = command([...args, '--preview'], { update: f.update });
  assert.equal(pending.report.state, 'pending');
  const apply = [...args, '--apply', '--approve', pending.report.digest];
  assert.throws(() => command([...apply, '--preview'], pending.report), /preview/);
  assert.throws(() => command(['pr', '--input', 'wrong']), /review/);
  f.verdict(pending.report.plan.basis);
  f.grant('checked-close', pending.report.plan.basis, { requester: 'owner' });
  f.grant('delivery-receipt', pending.report.plan.basis, { receipt: 'ticket' });
  assert.equal(command(apply, pending.report).report.changed, 1);
});

test('offline PR review replays stdin and external JSON without touching the candidate', (t) => {
  const { root, directory, write } = fixture(t);
  const git = (...args: string[]) =>
    execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trim();
  git('init', '-q', '--initial-branch=main');
  git('config', 'user.name', 'Review fixture');
  git('config', 'user.email', 'fixture@example.invalid');
  const policy = write('intent.md', 'Keep the default label readable.');
  git('add', 'intent.md');
  git('commit', '-qm', 'add intent');
  git('switch', '-qc', 'task/label');
  const label = write('src/label.txt', 'Ready');
  git('add', 'src/label.txt');
  git('commit', '-qm', 'present the label');
  const files = ['.git/config', '.git/index', '.git/HEAD', 'intent.md', 'src/label.txt'];
  const before = () => files.map((f) => fs.readFileSync(path.join(root, f)));
  const original = before();
  const env = { ...process.env };
  delete env.STAVEL_REVIEW_AUTHORITY;
  const run = (args: string[], input?: string) =>
    spawnSync(
      process.execPath,
      [
        path.resolve('dist/stavel.cli.cjs'),
        'review',
        'pr',
        '--target',
        root,
        '--base',
        'main',
        '--json',
        ...args,
      ],
      { cwd: root, env, input, encoding: 'utf8', timeout: 30000 },
    );
  const optional = run([]);
  assert.equal(optional.status, 2, optional.stderr || optional.stdout);
  const offered = JSON.parse(optional.stdout);
  assert.equal(offered.state, 'missing');
  assert.equal(offered.offer, true);
  const missing = run(['--requested']);
  assert.equal(missing.status, 2, missing.stderr || missing.stdout);
  const { subject, basis, offer, state } = JSON.parse(missing.stdout);
  assert.deepEqual(subject, offered.subject);
  assert.equal(offer, false);
  assert.equal(state, 'missing');
  assert.deepEqual(basis.paths, ['src/label.txt']);
  const local = {
    subject,
    verdict: 'passed',
    judgments: Object.fromEntries(
      ['adherence', 'governing', 'rigor', 'burden', 'amendment'].map((k) => [
        k,
        {
          result: 'met',
          reason: 'Checked the plain text label against the unchanged display requirement.',
        },
      ]),
    ),
    findings: basis.rules.map((rule: string) => ({
      rule,
      source: policy.ref,
      revision: policy.sha256,
      section: 'Default label',
      location: label.ref,
      observed: 'Read Ready as plain text',
      evidence: label.ref,
      evidenceSha256: label.sha256,
      impact: 'No markup needed',
      severity: 'low',
      remediation: 'Retain the text output',
      exception: 'None needed',
      result: 'met',
    })),
    impacts: [
      {
        prefixes: ['src/'],
        disposition: 'assessed',
        reason: 'Only the default label changed. Reviewed the entire text output.',
      },
    ],
  };
  const result = run(['--input', '-'], JSON.stringify(local));
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const report = JSON.parse(result.stdout);
  assert.equal(report.authorized, false);
  assert.equal(report.canPrepare, true);
  assert.deepEqual(report.handoff, local);
  const handoff = path.join(directory, 'outside.json');
  fs.writeFileSync(handoff, JSON.stringify(report.handoff));
  const resumed = run(['--input', handoff]);
  assert.equal(resumed.status, 0, resumed.stderr || resumed.stdout);
  assert.equal(JSON.parse(resumed.stdout).subject, subject);
  const conflict = run(
    ['--input', '-'],
    JSON.stringify(local).replace('"verdict":', '"verdict":"failed","verdict":'),
  );
  assert.equal(conflict.status, 1);
  assert.match(conflict.stderr, /unambiguous review/);
  assert.deepEqual(before(), original);
  assert.equal(git('status', '--porcelain', '--untracked-files=all'), '');
  assert.throws(() => parse(['review', 'status', '--requested']), /unknown option/);
});
