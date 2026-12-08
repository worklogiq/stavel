import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { philosophyPlanningFixture } from '../philosophies/philosophy-planning.fixture.js';

const run = (args: string[]) =>
  spawnSync(process.execPath, [path.resolve('dist/stavel.cli.cjs'), 'init', ...args], {
    encoding: 'utf8',
    timeout: 60000,
    maxBuffer: 32 * 1024 * 1024,
  });

function fixture(t: test.TestContext) {
  const f = philosophyPlanningFixture(t);
  const { root, mode, ...request } = f.options();
  const input = path.join(f.packRoot, 'init-request.json');
  const answers = path.join(f.packRoot, 'init-answers.json');
  fs.writeFileSync(input, JSON.stringify(request));
  fs.writeFileSync(
    answers,
    JSON.stringify({
      useDefaults: true,
      alignment: { confirmed: true, instruction: 'user:fixture:compound-pack-init' },
      answers: {
        'project.name': 'CLI pack adopter',
        'project.owner': 'maintainer',
        'project.intent': 'Use reviewed engineering policy in one local authority.',
        'source.languages': ['typescript'],
        'verification.commands': 'npm test',
        'product.audience': 'Contributors',
        'product.scope': 'One tested library',
        'product.outcomes': 'Checked reusable functionality',
        'data.ownership': 'Only repository configuration',
      },
      configuration: { schemaVersion: 1, workflow: { gitProtection: { enabled: false } } },
    }),
  );
  return {
    ...f,
    input,
    answers,
    request,
    args: [
      '--target',
      root,
      '--answers',
      answers,
      '--with',
      input,
      '--agent',
      'codex',
      '--skill-scope',
      'project',
      '--json',
    ],
  };
}

test('actual init with a pack saves a sealed compound preview, dry runs and applies before offline repeat', (t) => {
  const f = fixture(t);
  const preview = run([...f.args, '--preview']);
  assert.equal(preview.status, 0, preview.stderr);
  const output = JSON.parse(preview.stdout);
  const plan = output.plan;
  assert.equal(plan.kind, 'stavel-init-plan');
  assert.ok(
    plan.repository.operations.some((operation: { path: string }) => operation.path === f.target),
  );
  assert.deepEqual(fs.readdirSync(f.root), []);
  const retained = path.join(f.packRoot, 'compound-preview.json');
  fs.writeFileSync(retained, JSON.stringify(plan));
  const dryRun = run(['--plan', retained, '--dry-run', '--json']);
  assert.equal(dryRun.status, 0, dryRun.stderr);
  assert.deepEqual(fs.readdirSync(f.root), []);
  const applied = run(['--plan', retained, '--json']);
  assert.equal(applied.status, 0, applied.stderr + '\n' + applied.stdout.slice(-1800));
  assert.equal(JSON.parse(applied.stdout).ok, true);
  assert.ok(fs.existsSync(path.join(f.root, '.agents/skills/stavel/SKILL.md')));
  fs.renameSync(f.packRoot, f.packRoot + '-unavailable');
  const repeated = run([
    '--target',
    f.root,
    '--agent',
    'codex',
    '--skill-scope',
    'project',
    '--non-interactive',
    '--json',
  ]);
  assert.equal(repeated.status, 0, repeated.stderr + '\n' + repeated.stdout.slice(-1800));
  assert.equal(JSON.parse(repeated.stdout).state, 'already-initialized');
});

test('actual init preflights pack effects against selected skill writes before either child applies', (t) => {
  const f = fixture(t);
  f.request.selections[0].target = '.agents/skills/stavel/SKILL.md';
  fs.writeFileSync(f.input, JSON.stringify(f.request));
  const result = run([...f.args, '--apply']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /collision/i);
  assert.deepEqual(fs.readdirSync(f.root), []);
});

test('actual init returns concrete semantic proposals before repository or skill writes', (t) => {
  const f = fixture(t);
  const target = path.join(f.root, f.target);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, '# Existing authority\n');
  const result = run([...f.args, '--apply']);
  assert.equal(result.status, 2, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.state, 'review-required');
  assert.equal(report.proposals[0].target, f.target);
  assert.match(report.proposals[0].reviewSha256, /^[a-f0-9]{64}$/);
  assert.equal(fs.readFileSync(target, 'utf8'), '# Existing authority\n');
  assert.equal(fs.existsSync(path.join(f.root, '.agents')), false);
  assert.equal(fs.existsSync(path.join(f.root, '.stavel-config')), false);
});
