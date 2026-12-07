import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { directoryConfigurationFiles } from '../configuration/configuration-serialization.service.js';
import { fixture, read, put, snapshot, document, json } from './archive.fixture.js';

test('archive checks saved bytes, configuration and added native discovery inputs before writes', (t) => {
  for (const change of [
    'source',
    'configuration',
    'inventory',
    'root-reference',
    'collision',
  ] as const) {
    const f = fixture(t, 'markdown');
    const plan = f.success([...f.archiveArgs, '--preview']);
    put(f.root, 'plan.json', plan);
    if (change === 'source')
      put(f.root, f.captured.recordPath, read(f.root, f.captured.recordPath) + '\nChanged\n');
    if (change === 'configuration')
      put(f.root, 'stavel.config.json', { ...f.config, project: { name: 'changed' } });
    if (change === 'inventory')
      put(f.root, 'docs/internal/new.recon.md', document('Added after preview'));
    if (change === 'root-reference') put(f.root, 'new.md', `[Current](${f.captured.recordPath})\n`);
    if (change === 'collision') put(f.root, f.destination(f.captured.recordPath), 'occupied');
    const before = snapshot(f.root);
    const result = f.invoke(['apply', '--plan', path.join(f.root, 'plan.json')]);
    assert.equal(result.status, 1, result.stdout);
    assert.match(result.stderr, /stale|changed|precondition|destination|collision/i);
    assert.deepEqual(snapshot(f.root), before, change);
  }
});

test('archive refuses unsafe paths, unsupported companions, naming conflicts and completion claims', (t) => {
  const f = fixture(t);
  const other = f.success(f.captureArgs('other'));
  const drafts = 'docs/internal/ideas/drafts.recon.md';
  put(f.root, drafts, document('Related draft'));
  for (const [selection, pattern] of [
    [{ companions: ['../outside.md'] }, /contained relative path/],
    [{ companions: ['docs/internal/ideas'] }, /individual Markdown|parent of another/],
    [{ companions: [other.recordPath] }, /own work\/capture identity/],
    [{ companions: [drafts, drafts] }, /duplicate planned file/],
    [{ companions: ['docs/internal/ideas/missing.recon.md'] }, /unavailable/],
    [{ replacement: { id: f.captured.id } }, /distinct/],
    [{ replacement: { id: 'missing' } }, /unknown work/],
    [{ documentState: 'complete' }, /historical states|completion/],
    [{ companions: ['docs/internal/ideas/Bad_Name.recon.md'] }, /naming/],
  ] as const) {
    put(f.root, 'docs/internal/ideas/Bad_Name.recon.md', document('Bad naming'));
    put(f.root, 'input.json', {
      id: f.captured.id,
      instruction: 'user:unsafe-fixture',
      ...selection,
    });
    const before = snapshot(f.root);
    const result = f.invoke([
      'work',
      'archive',
      '--input',
      path.join(f.root, 'input.json'),
      '--apply',
    ]);
    assert.equal(result.status, 1);
    assert.match(result.stderr, pattern);
    assert.deepEqual(snapshot(f.root), before);
  }
  const repeated = f.invoke([...f.archiveArgs, '--companion', drafts, '--companion', drafts]);
  assert.equal(repeated.status, 1);
  assert.match(repeated.stderr, /duplicate --companion/);
  const contradictory = f.invoke([...f.archiveArgs, '--preview', '--apply']);
  assert.equal(contradictory.status, 1);
});

test('archive refuses collisions, preserved-replacement changes and active owner authority', (t) => {
  const f = fixture(t, 'markdown');
  put(f.root, f.destination(f.captured.recordPath), 'existing');
  let result = f.invoke([...f.archiveArgs, '--apply']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /collision/);
  fs.unlinkSync(path.join(f.root, f.destination(f.captured.recordPath)));
  const replacement = f.success(f.captureArgs('replacement-links'));
  put(
    f.root,
    replacement.recordPath,
    read(f.root, replacement.recordPath) +
      `\n[Duplicate](${path.posix.basename(f.captured.recordPath)})\n`,
  );
  const before = snapshot(f.root);
  result = f.invoke([...f.archiveArgs, '--replacement', replacement.id, '--apply']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /preserved replacement/);
  assert.deepEqual(snapshot(f.root), before);
  f.config.documentation!.owners![1].canonical = {
    'artifact.capability-overview': f.captured.recordPath,
  };
  put(f.root, 'stavel.config.json', f.config);
  result = f.invoke([...f.archiveArgs, '--apply']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /owner authority/);
});

test('archive refuses symlink source and destination ancestors', (t) => {
  const f = fixture(t);
  const external = path.join(f.root, 'elsewhere');
  fs.mkdirSync(external);
  const ancestor = path.join(f.root, 'docs/internal/_archive');
  try {
    fs.symlinkSync(external, ancestor, 'junction');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EPERM')
      return t.skip('Windows junction creation unavailable');
    throw error;
  }
  const result = f.invoke([...f.archiveArgs, '--apply']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /symlink|junction/);
  fs.unlinkSync(ancestor);
  const original = path.join(f.root, f.captured.recordPath);
  fs.renameSync(original, path.join(external, 'original.md'));
  fs.symlinkSync(path.join(external, 'original.md'), original, 'file');
  const linked = f.invoke([...f.archiveArgs, '--apply']);
  assert.equal(linked.status, 1);
  assert.match(linked.stderr, /symlink|junction/);
});

test('legacy archive refuses ambiguous identity until the actual owner is selected', (t) => {
  const f = fixture(t);
  const cap = json(f.root, '.stavel-config/work/research.status.json');
  const registry = json(f.root, '.stavel-config/work/index.json');
  put(f.root, '.stavel-config/work/other.status.json', { ...cap, capabilityId: 'other' });
  registry.capabilities.push({ id: 'other', statusFile: 'other.status.json' });
  put(f.root, '.stavel-config/work/index.json', registry);
  const result = f.invoke(f.archiveArgs);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /ambiguous work identity/);
  // Shared physical authority is itself ambiguous even if the ID is qualified.
  const qualified = f.invoke([...f.archiveArgs, '--capability', 'research']);
  assert.equal(qualified.status, 1);
  assert.match(qualified.stderr, /shared|another work/);
});

test('configured-directory legacy archive preserves the pinned baseline and unrelated governance', (t) => {
  const f = fixture(t);
  const files = directoryConfigurationFiles({ config: f.config, baseline: f.config });
  for (const [name, bytes] of Object.entries(files)) put(f.root, name, bytes);
  fs.unlinkSync(path.join(f.root, 'stavel.config.json'));
  const before = Object.fromEntries(Object.keys(files).map((name) => [name, read(f.root, name)]));
  const plan = f.success([...f.archiveArgs, '--preview']);
  assert(plan.inputs['.stavel-config/baseline.profile.json']);
  f.success([...f.archiveArgs, '--apply']);
  assert.equal(f.success(f.captureArgs()).state, 'existing');
  for (const [name, value] of Object.entries(before)) assert.equal(read(f.root, name), value, name);
});

test('Git-ignored archive roots refuse and later ignore-policy changes invalidate a saved preview', (t) => {
  const f = fixture(t, 'markdown', true);
  const git = spawnSync('git', ['-C', f.root, 'init', '--quiet'], {
    encoding: 'utf8',
    timeout: 10000,
  });
  assert.equal(git.status, 0, git.stderr);
  const plan = f.success([...f.archiveArgs, '--preview']);
  put(f.root, 'plan.json', plan);
  put(f.root, '.gitignore', 'history/\n');
  const before = snapshot(f.root);
  const fresh = f.invoke([...f.archiveArgs, '--apply']);
  assert.equal(fresh.status, 1);
  assert.match(fresh.stderr, /Git-ignored/);
  const saved = f.invoke(['apply', '--plan', path.join(f.root, 'plan.json')]);
  assert.equal(saved.status, 1);
  assert.match(saved.stderr, /stale|changed/);
  assert.deepEqual(snapshot(f.root), before);
});

test('archive refuses a new reference appearing during the actual CLI scan', (t) => {
  const f = fixture(t);
  const sentinel = 'docs/internal/sentinel.recon.md';
  const late = 'late-current.md';
  const latePath = JSON.stringify(path.join(f.root, late));
  const lateBody = JSON.stringify(`[Current](${f.captured.recordPath})\n`);
  put(f.root, sentinel, document('Concurrent scan sentinel'));
  put(
    f.root,
    'scan-race.cjs',
    `const fs = require('node:fs');
const read = fs.readFileSync;
let injected = false;
fs.readFileSync = function(name) {
  const result = read.apply(this, arguments);
  if (!injected && name === ${JSON.stringify(path.join(f.root, sentinel))}) {
    injected = true;
    fs.writeFileSync(${latePath}, ${lateBody});
  }
  return result;
};`,
  );
  const before = snapshot(f.root);
  const result = f.invoke(
    [...f.archiveArgs, '--apply'],
    ['--require', path.join(f.root, 'scan-race.cjs')],
  );
  assert.equal(result.status, 1);
  assert.match(result.stderr, /stale source inventory/);
  const after = snapshot(f.root);
  assert(after[late]);
  delete after[late];
  assert.deepEqual(after, before, 'concurrent actor addition survives; archive writes nothing');
});

test('archive refuses portable case-alias collisions even on a case-sensitive filesystem', (t) => {
  const f = fixture(t);
  put(f.root, f.destination(f.captured.recordPath).toUpperCase(), document('Occupied alias'));
  const before = snapshot(f.root);
  const result = f.invoke([...f.archiveArgs, '--apply']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /collision/);
  assert.deepEqual(snapshot(f.root), before);
});
