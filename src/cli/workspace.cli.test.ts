import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { sha, snapshot } from '../configuration/configuration.fixture.js';
import { discoveryFixture } from '../work/query.fixture.js';
import { inspectAssociations } from '../issue-tracking/associations.service.js';

for (const backend of ['legacy-json', 'markdown'] as const) {
  test(
    backend +
      ' offline association CLI binds previews, supports reverse lookup and retains retired links',
    (t) => {
      const { root, capture, write } = discoveryFixture(t, backend);
      const workId = capture('offline-association').id!;
      const run = (...args: string[]) =>
        spawnSync(
          process.execPath,
          [path.resolve('dist/stavel.cli.cjs'), 'work', ...args, '--target', root, '--json'],
          { encoding: 'utf8', cwd: root, timeout: 30000 },
        );
      const read = (...args: string[]) => {
        const r = run(...args);
        assert.equal(r.status, 0, r.stderr || r.stdout);
        return JSON.parse(r.stdout);
      };
      const edit = ['associate', '--input', 'edit.json'];
      const query = ['associations', '--input', 'query.json'];
      const reference = 'org/project#7';
      const selection = { owner: 'cli', workId };
      write('query.json', JSON.stringify(selection));
      const first = read(...query);
      assert.deepEqual(
        first,
        JSON.parse(JSON.stringify(inspectAssociations({ root, ...selection }))),
      );
      assert.equal(first.coverage, 'complete');
      assert.deepEqual(first.items, []);
      const change = {
        ...selection,
        at: first.digest,
        operation: 'link',
        reference,
        role: 'tracking',
        source: 'user:local-review',
        reason: 'Keep an offline pointer to the report',
        disclosure: { approved: true, source: 'owner:public-locator' },
      };
      write('edit.json', JSON.stringify(change));
      const before = snapshot(root);
      const preview = read(...edit, '--preview');
      assert.equal(preview.schemaVersion, 3);
      assert.ok(preview.changes.length);
      assert.equal(read(...edit, '--apply', '--dry-run').dryRun, true);
      for (const args of [
        [...query, '--apply'],
        [...edit, '--preview', '--apply'],
        [...edit, '--input', 'query.json'],
        [...edit, '--registry', 'alternate.json'],
      ])
        assert.notEqual(run(...args).status, 0);
      assert.deepEqual(snapshot(root), before);
      write('saved.json', JSON.stringify(preview));
      const replay = ['apply', '--plan', 'saved.json', '--dry-run'];
      assert.equal(read(...replay).dryRun, true);
      const unchanged = snapshot(root);
      assert.equal(read('apply', '--plan', 'saved.json', '--preview').dryRun, true);
      assert.notEqual(run(...replay, '--scope', 'different').status, 0);
      assert.notEqual(run(...replay, '--plan', 'saved.json').status, 0);
      assert.deepEqual(snapshot(root), unchanged);
      const config = path.join(root, 'stavel.config.json');
      const original = fs.readFileSync(config, 'utf8');
      const changed = JSON.parse(original);
      changed.workflow.associations = { enabled: false };
      write('stavel.config.json', JSON.stringify(changed));
      assert.equal(read(...query).coverage, 'disabled');
      const disabled = snapshot(root);
      assert.notEqual(run(...replay).status, 0);
      assert.deepEqual(snapshot(root), disabled);
      write('stavel.config.json', original);
      assert.equal(read(...query).digest, first.digest);
      assert.ok(read(...edit, '--apply').changed);
      assert.notEqual(run(...edit, '--apply').status, 0);
      write(
        'query.json',
        JSON.stringify({ reference: 'https://github.com/ORG/Project/issues/7/#comment' }),
      );
      const linked = read(...query);
      assert.equal(linked.items.length, 1);
      assert.equal(linked.items[0].workId, workId);
      assert.equal(linked.remoteFreshness, 'unknown');
      const current = read('list', '--id', workId).items[0].edges.externallyTrackedBy;
      assert.deepEqual(current.associations, linked.items);
      write('edit.json', JSON.stringify({ ...change, at: linked.digest }));
      assert.equal(read(...edit, '--apply').changed, 0);
      write(
        'edit.json',
        JSON.stringify({ ...change, operation: 'unlink', at: linked.digest, role: undefined }),
      );
      assert.ok(read(...edit, '--apply').changed);
      const retired = read(...query);
      assert.deepEqual(retired.items, []);
      assert.equal(retired.historical[0].workId, workId);
      assert.equal(retired.absenceEstablished, false);
      const reviewed = read('review', '--id', workId).items[0].edges.externallyTrackedBy;
      assert.deepEqual(reviewed.associations, []);
      assert.deepEqual(reviewed.historical, retired.historical);
      for (const malformed of [
        { root: 'elsewhere' },
        { reference, scope: '.' },
        [],
        null,
        { operation: 'link' },
      ]) {
        write('query.json', JSON.stringify(malformed));
        assert.notEqual(run(...query).status, 0);
      }
    },
  );
}

test('external-only association evidence stays available without local capture or provider access', (t) => {
  const { root, write } = discoveryFixture(t, 'markdown');
  write(
    'stavel.config.json',
    JSON.stringify({ schemaVersion: 1, workflow: { work: { participation: 'disabled' } } }),
  );
  const report = {
    reference: 'demo/sample#25',
    revision: 'reviewed-1',
    criteria: ['Retain offline read access'],
  };
  const bytes = JSON.stringify(report);
  write('evidence.json', bytes);
  const external = { ...report, source: 'evidence.json', sha256: sha(bytes) };
  write('query.json', JSON.stringify({ external }));
  const before = snapshot(root);
  const invoke = () =>
    spawnSync(
      process.execPath,
      [
        path.resolve('dist/stavel.cli.cjs'),
        'work',
        'associations',
        '--input',
        'query.json',
        '--target',
        root,
        '--json',
      ],
      { cwd: root, encoding: 'utf8', timeout: 30000 },
    );
  const result = invoke();
  assert.equal(result.status, 0, result.stderr);
  const body = JSON.parse(result.stdout);
  assert.equal(body.coverage, 'disabled');
  assert.equal(body.items, null);
  assert.equal(body.absenceEstablished, false);
  assert.equal(body.remoteFreshness, 'unknown');
  assert.deepEqual(body.external.criteria, report.criteria);
  assert.deepEqual(snapshot(root), before);
  write('evidence.json', bytes + ' ');
  assert.notEqual(invoke().status, 0);
});

test('work CLI exposes pointer-owned status with read-only missing state and explicit creation', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-cli-work-'));
  fs.writeFileSync(
    path.join(root, 'stavel.config.json'),
    JSON.stringify({
      schemaVersion: 1,
      workflow: { work: { backend: 'legacy-json' } },
    }),
  );
  const cli = path.resolve('dist/stavel.cli.cjs');
  const invoke = (args: string[]) =>
    spawnSync(process.execPath, [cli, 'work', ...args, '--target', root, '--json'], {
      cwd: root,
      encoding: 'utf8',
      timeout: 15000,
    });
  const missing = invoke(['list']);
  assert.equal(missing.status, 0, missing.stderr);
  assert.equal(JSON.parse(missing.stdout).state, 'missing');
  assert.deepEqual(fs.readdirSync(root), ['stavel.config.json']);
  const args = [
    'create',
    '--capability',
    'cli',
    '--status-file',
    'product/capabilities/cli/cli.status.json',
    '--title',
    'CLI',
    '--owner',
    'fixture',
  ];
  const preview = invoke([...args, '--dry-run']);
  assert.equal(preview.status, 0, preview.stderr);
  assert.deepEqual(fs.readdirSync(root), ['stavel.config.json']);
  const applied = invoke([...args, '--apply']);
  assert.equal(applied.status, 0, applied.stderr);
  const listed = invoke(['list']);
  assert.equal(listed.status, 0, listed.stderr);
  const report = JSON.parse(listed.stdout);
  assert.equal(report.state, 'empty');
  assert.equal(report.capabilities.length, 1);
  assert.equal(report.items.length, 0);
  const registry = JSON.parse(
    fs.readFileSync(path.join(root, 'docs/internal/work-index.json'), 'utf8'),
  );
  assert.deepEqual(Object.keys(registry).sort(), ['capabilities', 'schemaVersion']);
});
