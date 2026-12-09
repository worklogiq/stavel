import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { digest } from '../filesystem/filesystem.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { readAcceptedPhilosophyCache } from './philosophy-cache.service.js';
import { philosophyLockPath, readPhilosophyLock } from './philosophy-lock.service.js';
import { planPhilosophyPack } from './philosophy-planning.service.js';
import {
  philosophyPlanningFixture,
  requiredPhilosophyPlan,
  writePhilosophyFile,
} from './philosophy-planning.fixture.js';
import { inspectPhilosophyStatus } from './philosophy-status.service.js';

function snapshot(root: string): Record<string, { sha256: string; modified: number }> {
  const files: Record<string, { sha256: string; modified: number }> = {};
  const visit = (directory: string) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) visit(file);
      else
        files[path.relative(root, file)] = {
          sha256: digest(fs.readFileSync(file)),
          modified: fs.statSync(file).mtimeMs,
        };
    }
  };
  visit(root);
  return files;
}

test('absent and valid-empty locks report not-adopted without creating configuration or journals', (t) => {
  const fixture = philosophyPlanningFixture(t);
  assert.deepEqual(inspectPhilosophyStatus({ root: fixture.root }), {
    root: fixture.root,
    state: 'not-adopted',
    packs: [],
    diagnostics: [],
  });
  assert.deepEqual(fs.readdirSync(fixture.root), []);
  writePhilosophyFile(fixture.root, philosophyLockPath, '{"schemaVersion":1,"packs":[]}\n');
  const before = snapshot(fixture.root);
  assert.equal(inspectPhilosophyStatus({ root: fixture.root }).state, 'not-adopted');
  assert.deepEqual(snapshot(fixture.root), before);
});

test('adopted pinned content is intact and authored-only additions or metadata edits remain allowed', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const first = inspectPhilosophyStatus({ root: fixture.root });
  assert.equal(first.state, 'intact');
  assert.deepEqual(first.diagnostics, []);
  assert.deepEqual(first.packs[0].targets, [
    { id: 'design', target: fixture.target, intact: true },
  ]);
  const target = path.join(fixture.root, fixture.target);
  fs.writeFileSync(
    target,
    fs.readFileSync(target, 'utf8').replace('owner: fixture', 'owner: local-owner') +
      '\nAccepted local addition and scoped exception remain authored.\n',
  );
  const before = snapshot(fixture.root);
  const report = inspectPhilosophyStatus({ root: fixture.root });
  assert.equal(report.state, 'intact');
  assert.equal(report.packs[0].targets[0].intact, true);
  assert.deepEqual(snapshot(fixture.root), before);
});

test('generated-body and source-pointer edits report modified target paths without repairing them', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const target = path.join(fixture.root, fixture.target);
  const original = fs.readFileSync(target, 'utf8');
  for (const altered of [
    original.replace('# Design', '# Manual generated edit'),
    original.replace('<!-- @include(', '<!-- @embed('),
  ]) {
    fs.writeFileSync(target, altered);
    const report = inspectPhilosophyStatus({ root: fixture.root });
    assert.equal(report.state, 'modified');
    assert.equal(report.packs[0].targets[0].intact, false);
    assert.ok(report.diagnostics.some((diagnostic) => diagnostic.path === fixture.target));
    assert.equal(fs.readFileSync(target, 'utf8'), altered);
  }
});

test('corrupt or missing selected cache content reports the actual source path', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const pack = readPhilosophyLock(fixture.root).packs[0];
  const name = `${pack.cachePath}/support.md`;
  const file = path.join(fixture.root, name);
  const original = fs.readFileSync(file);
  for (const missing of [false, true]) {
    if (missing) fs.unlinkSync(file);
    else fs.writeFileSync(file, '# Corrupted pinned support\n');
    const report = inspectPhilosophyStatus({ root: fixture.root });
    assert.equal(report.state, 'modified');
    assert.equal(report.packs[0].targets[0].intact, false);
    assert.ok(report.diagnostics.some((diagnostic) => diagnostic.path === name));
    if (!missing) fs.writeFileSync(file, original);
  }
});

test('missing cache manifest and target produce structured path diagnostics', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const pack = readPhilosophyLock(fixture.root).packs[0];
  const manifest = `${pack.cachePath}/philosophy-pack.json`;
  fs.unlinkSync(path.join(fixture.root, manifest));
  fs.unlinkSync(path.join(fixture.root, fixture.target));
  const report = inspectPhilosophyStatus({ root: fixture.root });
  assert.equal(report.state, 'modified');
  assert.ok(report.diagnostics.some((diagnostic) => diagnostic.path === manifest));
  assert.ok(report.diagnostics.some((diagnostic) => diagnostic.path === fixture.target));
});

test('malformed or unsupported lock data reports invalid without throwing or writing repairs', (t) => {
  const fixture = philosophyPlanningFixture(t);
  for (const content of [
    '{',
    '{"schemaVersion":2,"packs":[]}',
    '{"schemaVersion":1,"packs":[],"script":"never"}',
  ]) {
    writePhilosophyFile(fixture.root, philosophyLockPath, content);
    const before = snapshot(fixture.root);
    const report = inspectPhilosophyStatus({ root: fixture.root });
    assert.equal(report.state, 'invalid');
    assert.deepEqual(report.packs, []);
    assert.equal(report.diagnostics[0].path, philosophyLockPath);
    assert.deepEqual(snapshot(fixture.root), before);
  }
});

test('cache helper validates the selected closure once for both planning and status', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const lock = readPhilosophyLock(fixture.root);
  const verified = readAcceptedPhilosophyCache(fixture.root, lock.packs[0]);
  assert.equal(verified.manifest.id, 'fixture.pack');
  assert.equal(Object.keys(verified.inputs).length, 3);
  delete lock.packs[0].contentHashes['support.md'];
  writePhilosophyFile(fixture.root, philosophyLockPath, JSON.stringify(lock));
  assert.throws(() => readAcceptedPhilosophyCache(fixture.root, lock.packs[0]), /closure/);
  const report = inspectPhilosophyStatus({ root: fixture.root });
  assert.equal(report.state, 'modified');
  assert.equal(report.diagnostics[0].path, `${lock.packs[0].cachePath}/philosophy-pack.json`);
});

test('offline status verifies pinned identity without upstream queries or maintained effects', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const pinnedRevision = fixture.options().source.revision;
  fixture.advance('2.0.0', '# Changed upstream source\n');
  fs.renameSync(fixture.packRoot, path.join(path.dirname(fixture.packRoot), 'unavailable-source'));
  const before = snapshot(fixture.root);
  const originalPath = process.env.PATH;
  const fetch = t.mock.method(globalThis, 'fetch', () => {
    throw new Error('Status must not fetch upstream');
  });
  try {
    process.env.PATH = '';
    const report = inspectPhilosophyStatus({ root: fixture.root });
    assert.equal(report.state, 'intact');
    assert.equal(report.packs[0].version, '1.0.0');
    assert.equal(report.packs[0].source.revision, pinnedRevision);
    assert.equal(fetch.mock.callCount(), 0);
  } finally {
    process.env.PATH = originalPath;
  }
  assert.deepEqual(snapshot(fixture.root), before);
});

test('cache verification retains the bounded total source-closure contract', (t) => {
  const fixture = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const lock = readPhilosophyLock(fixture.root);
  const pack = lock.packs[0];
  const support = Array.from({ length: 12 }, (_, index) => `support-${index}.md`);
  const manifest = {
    ...fixture.manifest,
    documents: [{ ...fixture.manifest.documents[0], supportingDocuments: support }],
  };
  const manifestBytes = Buffer.from(JSON.stringify(manifest));
  pack.manifestSha256 = digest(manifestBytes);
  pack.cachePath = `tools/vendor/philosophies/${pack.id}/${pack.manifestSha256}`;
  writePhilosophyFile(fixture.root, `${pack.cachePath}/philosophy-pack.json`, manifestBytes);
  const document = '# Design\n';
  writePhilosophyFile(fixture.root, `${pack.cachePath}/design.md`, document);
  pack.contentHashes = { 'design.md': digest(document) };
  const content = '# Support\n' + 'x'.repeat(950000);
  for (const name of support) {
    writePhilosophyFile(fixture.root, `${pack.cachePath}/${name}`, content);
    pack.contentHashes[name] = digest(content);
  }
  writePhilosophyFile(fixture.root, philosophyLockPath, JSON.stringify(lock));
  assert.throws(
    () => readAcceptedPhilosophyCache(fixture.root, pack),
    /closure exceeds byte limit/,
  );
  const report = inspectPhilosophyStatus({ root: fixture.root });
  assert.equal(report.state, 'modified');
  assert.match(report.diagnostics[0].message, /closure exceeds byte limit/);
});
