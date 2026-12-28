import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  philosophyPlanningFixture,
  writePhilosophyFile,
} from '../philosophies/philosophy-planning.fixture.js';

const run = (args: string[]) =>
  spawnSync(
    process.execPath,
    [
      process.env.STAVEL_CLI_TEST_RUNTIME ?? path.resolve('dist/stavel.cli.cjs'),
      'philosophies',
      ...args,
    ],
    {
      encoding: 'utf8',
      timeout: 30000,
    },
  );

test('nested pack selection and explicit upstream comparison keep unrelated local sources intact', (t) => {
  const f = philosophyPlanningFixture(t);
  const directory = 'standards/checks';
  const sibling = { ...f.manifest, id: 'team.checks', documents: [f.manifest.documents[1]] };
  const save = (version: string) => {
    writePhilosophyFile(
      f.packRoot,
      directory + '/testing.md',
      '# Tests\n\nRun independent verification ' + version + '.\n',
    );
    writePhilosophyFile(
      f.packRoot,
      directory + '/philosophy-pack.json',
      JSON.stringify({ ...sibling, version }),
    );
    f.advance(version);
  };
  save('1.1.0');
  const read = (...args: string[]) => {
    const r = run(args);
    assert.equal(r.status, 0, r.stderr || r.stdout);
    return JSON.parse(r.stdout);
  };
  const inspect = ['inspect', '--source-root', f.packRoot, '--pack-dir'];
  assert.equal(read(...inspect, directory).manifest.id, 'team.checks');
  assert.equal(run([...inspect, '../unsafe']).status, 1);
  const template = path.join(path.dirname(f.root), 'template.md');
  fs.writeFileSync(template, f.options().selections[0].template!);
  const args = () => [
    '--target',
    f.root,
    '--source-root',
    f.packRoot,
    '--pack-dir',
    directory,
    '--repository',
    'fixture/pack',
    '--ref',
    'HEAD',
    '--revision',
    f.options().source.revision,
    '--instruction',
    'user:fixture',
  ];
  read('adopt', ...args(), '--select', 'testing=checks.md', '--template', template, '--apply');
  const lock = path.join(f.root, '.stavel-config/philosophies.lock.json');
  const before = fs.readFileSync(lock);
  save('1.2.0');
  const upstream = path.join(path.dirname(f.root), 'upstream.json');
  fs.writeFileSync(
    upstream,
    JSON.stringify({ packRoot: f.packRoot, source: { ...f.options().source, directory } }),
  );
  const status = ['status', '--target', f.root];
  assert.equal(read(...status).upstream.state, 'unknown');
  assert.equal(run([...status, '--upstream']).status, 1);
  assert.equal(read(...status, '--upstream', '--input', upstream).upstream.state, 'compared');
  assert.ok(read('update', ...args(), '--only', 'testing', '--preview').operations.length > 0);
  assert.deepEqual(fs.readFileSync(lock), before);
  fs.renameSync(f.packRoot, f.packRoot + '-offline');
  const offline = run([...status, '--upstream', '--input', upstream]);
  assert.equal(offline.status, 1);
  assert.equal(JSON.parse(offline.stdout).upstream.state, 'unavailable');
  assert.equal(read(...status).state, 'intact');
  assert.deepEqual(fs.readFileSync(lock), before);
});

test('actual direct profile adoption previews and applies without a manually authored request file', (t) => {
  const f = philosophyPlanningFixture(t);
  f.manifest.profiles = [
    { id: 'library', configuration: { schemaVersion: 1, rules: { encoding: { enabled: false } } } },
  ];
  f.advance('1.1.0');
  const args = [
    'adopt',
    '--target',
    f.root,
    '--source-root',
    f.packRoot,
    '--repository',
    'fixture/pack',
    '--ref',
    'HEAD',
    '--revision',
    f.options().source.revision,
    '--profiles',
    'library',
    '--instruction',
    'user:fixture:direct-profile',
  ];
  const preview = run([...args, '--preview']);
  assert.equal(preview.status, 0, preview.stderr);
  assert.ok(
    JSON.parse(preview.stdout).operations.some(
      (operation: { path: string }) => operation.path === '.stavel-config/philosophies.config.json',
    ),
  );
  assert.deepEqual(fs.readdirSync(f.root), []);
  const applied = run([...args, '--apply']);
  assert.equal(applied.status, 0, applied.stderr);
  const status = run(['status', '--target', f.root]);
  assert.equal(status.status, 0, status.stderr);
  assert.equal(JSON.parse(status.stdout).packs[0].profiles[0].id, 'library');
});

test('actual acquisition is explicit, returns an immutable local cache and keeps offline inspection read-only', (t) => {
  const f = philosophyPlanningFixture(t);
  const cache = path.join(path.dirname(f.root), 'cli-source-cache');
  const result = run([
    'inspect',
    '--acquire',
    '--repository',
    'fixture/pack',
    '--ref',
    'test/pack-fixture',
    '--remote',
    f.packRoot,
    '--cache-root',
    cache,
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /network and external cache writes are explicit/);
  const acquired = JSON.parse(result.stdout).acquired;
  assert.equal(acquired.source.revision, f.options().source.revision);
  assert.deepEqual(fs.readdirSync(f.root), []);
  fs.renameSync(f.packRoot, `${f.packRoot}-offline`);
  const offline = run(['inspect', '--source-root', acquired.packRoot]);
  assert.equal(offline.status, 0, offline.stderr);
  assert.equal(offline.stderr, '');
  const refusedCache = path.join(path.dirname(f.root), 'dryrun-cache');
  const refused = run([
    'adopt',
    '--target',
    f.root,
    '--acquire',
    '--repository',
    'fixture/pack',
    '--ref',
    'HEAD',
    '--remote',
    acquired.packRoot,
    '--cache-root',
    refusedCache,
    '--instruction',
    'fixture:preview',
    '--apply',
    '--dry-run',
  ]);
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /conflicts with --dry-run/);
  assert.equal(fs.existsSync(refusedCache), false);
});

test('philosophies CLI inspects an explicit local pack without target effects', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-pack-cli-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const manifest = {
    schemaVersion: 1,
    id: 'example',
    version: '1.0.0',
    ownership: { notice: 'Private test fixture' },
    documents: [
      {
        id: 'testing',
        path: 'testing.md',
        subjects: ['testing'],
        applicability: ['typescript'],
        supportingDocuments: [],
      },
    ],
  };
  fs.writeFileSync(path.join(root, 'philosophy-pack.json'), JSON.stringify(manifest));
  fs.writeFileSync(path.join(root, 'testing.md'), '# Testing\n\nPreserve observable behavior.\n');
  const before = fs.readdirSync(root);
  const result = run(['inspect', '--source-root', root, '--id', 'testing', '--json']);
  assert.equal(result.status, 0, result.stderr);
  const inspected = JSON.parse(result.stdout);
  assert.deepEqual(inspected.selectedIds, ['testing']);
  assert.deepEqual(Object.keys(inspected.contentHashes), ['testing.md']);
  assert.match(inspected.manifestSha256, /^[a-f0-9]{64}$/);
  assert.deepEqual(fs.readdirSync(root), before);
  assert.equal(
    fs.readFileSync(path.join(root, 'philosophy-pack.json'), 'utf8'),
    JSON.stringify(manifest),
  );
});

test('philosophies CLI explains local planning and refuses ambiguous mutations', () => {
  const help = run(['--help']);
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /offline with no writes/);
  assert.match(help.stdout, /intact is not upstream freshness/);
  assert.match(help.stdout, /Review-required output exits 2/);
  for (const args of [['adopt'], ['inspect'], ['inspect', '--source-root', '.', '--apply']]) {
    const result = run(args);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Refused:/);
  }
});

test('philosophies CLI previews, applies, verifies and recovers an exact local adoption', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const { root, packRoot, mode, ...request } = fixture.options();
  const input = path.join(packRoot, 'request.json');
  fs.writeFileSync(input, JSON.stringify({ packRoot, ...request }));
  const args = ['adopt', '--target', root, '--input', input];
  const preview = run(args);
  assert.equal(preview.status, 0, preview.stderr);
  const plan = JSON.parse(preview.stdout);
  assert.ok(plan.operations.length > 0);
  assert.deepEqual(fs.readdirSync(root), []);
  const dryRun = run([...args, '--apply', '--dry-run']);
  assert.equal(dryRun.status, 0, dryRun.stderr);
  assert.equal(JSON.parse(dryRun.stdout).changed, plan.operations.length);
  assert.deepEqual(fs.readdirSync(root), []);
  const applied = run([...args, '--apply']);
  assert.equal(applied.status, 0, applied.stderr);
  const journal = JSON.parse(applied.stdout).journal;
  assert.ok(journal);
  const intact = run(['status', '--target', root]);
  assert.equal(intact.status, 0, intact.stderr);
  assert.equal(JSON.parse(intact.stdout).state, 'intact');
  assert.equal(JSON.parse(run([...args, '--apply']).stdout).changed, 0);
  const original = fs.readFileSync(path.join(root, fixture.target), 'utf8');
  writePhilosophyFile(root, fixture.target, original + '\nAuthored addition.\n');
  assert.equal(JSON.parse(run(['status', '--target', root]).stdout).state, 'intact');
  const refused = run(['rollback', '--target', root, '--journal', journal]);
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /Refused:/);
  assert.match(fs.readFileSync(path.join(root, fixture.target), 'utf8'), /Authored addition/);
  writePhilosophyFile(root, fixture.target, original);
  assert.equal(run(['resume', '--target', root, '--journal', journal]).status, 0);
  const rollback = run(['rollback', '--target', root, '--journal', journal]);
  assert.equal(rollback.status, 0, rollback.stderr);
  assert.equal(JSON.parse(run(['status', '--target', root]).stdout).state, 'not-adopted');
  assert.equal(fs.existsSync(path.join(root, fixture.target)), false);
});

test('philosophies CLI keeps semantic review explicit and reports damaged managed bytes', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const { root, mode, ...request } = fixture.options();
  writePhilosophyFile(root, fixture.target, '# Existing local authority\n');
  const input = path.join(fixture.packRoot, 'request.json');
  fs.writeFileSync(input, JSON.stringify(request));
  const args = ['adopt', '--target', root, '--input', input, '--apply'];
  const reviewed = run(args);
  assert.equal(reviewed.status, 2, reviewed.stderr);
  const proposal = JSON.parse(reviewed.stdout).proposals[0];
  assert.equal(
    fs.readFileSync(path.join(root, fixture.target), 'utf8'),
    '# Existing local authority\n',
  );
  assert.equal(fs.existsSync(path.join(root, '.stavel')), false);
  fs.writeFileSync(
    input,
    JSON.stringify({
      ...request,
      semanticReviews: [
        {
          id: proposal.id,
          target: proposal.target,
          sha256: proposal.reviewSha256,
          source: 'test:independent-exact-proposal-review',
        },
      ],
    }),
  );
  const applied = run(args);
  assert.equal(applied.status, 0, applied.stderr);
  assert.match(applied.stderr, /Warning:.*AI|Warning:.*agent/i);
  const text = fs.readFileSync(path.join(root, fixture.target), 'utf8');
  writePhilosophyFile(root, fixture.target, text.replace('# Design', '# Tampered design'));
  const status = run(['status', '--target', root, '--json']);
  assert.equal(status.status, 1);
  assert.equal(JSON.parse(status.stdout).state, 'modified');
});

test('philosophies CLI refuses duplicate selectors, conflicting modes and recovery dry runs', (t) => {
  const fixture = philosophyPlanningFixture(t);
  for (const args of [
    ['status', '--target', fixture.root, '--target', fixture.packRoot],
    ['adopt', '--target', fixture.root, '--input', 'unused', '--apply', '--preview'],
    ['adopt', '--target', fixture.root, '--input', 'unused', '--dry-run'],
    ['rollback', '--target', fixture.root, '--journal', 'unused', '--dry-run'],
  ]) {
    const result = run(args);
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Refused:/);
    assert.deepEqual(fs.readdirSync(fixture.root), []);
  }
});
