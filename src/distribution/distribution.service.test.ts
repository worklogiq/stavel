import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { exportSkill } from '../export/export.service.js';
import { locateDistribution } from './distribution.service.js';

const fixture = (): string =>
  fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-distribution-contract-'));
function write(root: string, name: string, value: unknown): void {
  const destination = path.join(root, name);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, typeof value === 'string' ? value : JSON.stringify(value));
}
function seed(root: string): void {
  write(root, 'config/assets.catalog.json', {
    product: 'stavel',
    schemaVersion: 1,
    assets: [
      { source: 'docs/example.guide.md', target: 'docs/example.guide.md', role: 'documentation' },
    ],
  });
  write(root, 'config/default.profile.json', { schemaVersion: 1, id: 'fixture', version: 3 });
  write(root, 'config/decisions.catalog.json', {
    schemaVersion: 1,
    questions: [{ id: 'fixture.choice', prompt: 'Fixture choice?' }],
  });
  write(root, 'docs/example.guide.md', '# Fixture\n');
  write(root, 'VERSION', '  3.2.1\n');
}

test('distribution resolution loads an explicit valid source and prefers its trimmed VERSION', () => {
  const root = fixture();
  seed(root);
  write(root, 'package.json', { version: '9.9.9' });
  const loaded = locateDistribution(root);
  assert.equal(loaded.root, fs.realpathSync.native(root));
  assert.equal(loaded.version, '3.2.1');
  assert.deepEqual(loaded.config, { schemaVersion: 1, id: 'fixture', version: 3 });
  assert.deepEqual(loaded.questions, [{ id: 'fixture.choice', prompt: 'Fixture choice?' }]);
  assert.equal(loaded.catalog.assets[0].target, 'docs/example.guide.md');
});

test('an explicit missing or incomplete source refuses instead of falling back to the checkout', () => {
  const root = fixture();
  assert.throws(
    () => locateDistribution(path.join(root, 'missing')),
    /framework assets are missing/,
  );
  assert.equal(fs.existsSync(path.join(root, 'missing')), false);
  write(root, 'config/assets.catalog.json', { product: 'stavel', schemaVersion: 1, assets: [] });
  assert.throws(() => locateDistribution(root), /cannot read JSON.*default\.profile\.json/);
  assert.deepEqual(fs.readdirSync(path.join(root, 'config')), ['assets.catalog.json']);
});

test('unsupported catalog identity/schema and unsafe asset references are refused', () => {
  for (const override of [
    { product: 'other-product' },
    { schemaVersion: 2 },
    { assets: {} },
    { assets: [{ source: '../escape.md', target: 'docs/safe.md' }] },
    { assets: [{ source: 'docs/safe.md', target: 'C:\\outside.md' }] },
  ]) {
    const root = fixture();
    seed(root);
    const catalog = JSON.parse(
      fs.readFileSync(path.join(root, 'config/assets.catalog.json'), 'utf8'),
    );
    write(root, 'config/assets.catalog.json', { ...catalog, ...override });
    assert.throws(() => locateDistribution(root), /unsupported|contained relative path/);
  }
});

test('profile/question schemas and malformed JSON fail at the actual metadata boundary', () => {
  for (const name of ['config/default.profile.json', 'config/decisions.catalog.json']) {
    const root = fixture();
    seed(root);
    write(root, name, { schemaVersion: 2 });
    assert.throws(() => locateDistribution(root), /unsupported profile or question catalog schema/);
    write(root, name, '{');
    assert.throws(() => locateDistribution(root), /cannot read JSON/);
  }
});

test('package version and legacy question collection remain supported without VERSION', () => {
  const root = fixture();
  seed(root);
  fs.unlinkSync(path.join(root, 'VERSION'));
  write(root, 'package.json', { version: '2.4.6' });
  write(root, 'config/decisions.catalog.json', {
    schemaVersion: 1,
    decisions: [{ id: 'legacy.collection', prompt: 'Accepted collection shape' }],
  });
  const loaded = locateDistribution(root);
  assert.equal(loaded.version, '2.4.6');
  assert.deepEqual(loaded.questions, [
    { id: 'legacy.collection', prompt: 'Accepted collection shape' },
  ]);
});

function runtimeFixture(root: string): void {
  seed(root);
  write(root, 'package.json', { name: '@worklogiq/stavel', type: 'module', version: '3.2.1' });
  write(root, 'LICENSE', 'Fixture license\n');
  write(
    root,
    'skills/stavel/SKILL.md',
    '---\nname: stavel\ndescription: Source ownership fixture\n---\n# Stavel\n',
  );
  write(
    root,
    'dist/mdcomposer.cli.cjs',
    '// Controlled source-selection fixture, not a runtime invocation.\n',
  );
  write(root, 'dist/THIRD-PARTY-NOTICES.txt', 'Fixture notices\n');
  for (const name of ['stavel.cli.cjs', 'index.cjs', 'index.js'])
    fs.copyFileSync(path.resolve('dist', name), path.join(root, 'dist', name));
}
function snapshot(root: string): unknown {
  const walk = (directory: string): unknown[] =>
    fs
      .readdirSync(directory, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((entry) => {
        const filename = path.join(directory, entry.name),
          stat = fs.statSync(filename);
        return {
          name: path.relative(root, filename),
          mtime: stat.mtimeMs,
          value: entry.isDirectory()
            ? walk(filename)
            : createHash('sha256').update(fs.readFileSync(filename)).digest('hex'),
        };
      });
  return { mtime: fs.statSync(root).mtimeMs, files: walk(root) };
}
function invokeRuntime(
  root: string,
  kind: 'cli' | 'cjs' | 'esm',
  userHome: string,
  sourceRoot?: string,
) {
  const filename = path.join(
    root,
    'dist',
    kind === 'cli' ? 'stavel.cli.cjs' : kind === 'cjs' ? 'index.cjs' : 'index.js',
  );
  const args =
    kind === 'cli'
      ? [
          filename,
          'skills',
          'inspect',
          '--agent',
          'codex',
          '--user-home',
          userHome,
          '--json',
          ...(sourceRoot ? ['--source-root', sourceRoot] : []),
        ]
      : kind === 'cjs'
        ? [
            '-e',
            'try { console.log(JSON.stringify(require(process.argv[1]).locateDistribution(process.argv[2]))); } catch (error) { console.error(error.message); process.exitCode = 1; }',
            filename,
            ...(sourceRoot ? [sourceRoot] : []),
          ]
        : [
            '-e',
            'import(process.argv[1]).then(library => console.log(JSON.stringify(library.locateDistribution(process.argv[2])))).catch(error => { console.error(error.message); process.exitCode = 1; });',
            pathToFileURL(filename).href,
            ...(sourceRoot ? [sourceRoot] : []),
          ];
  return spawnSync(process.execPath, args, {
    cwd: process.cwd(),
    encoding: 'utf8',
    timeout: 30000,
  });
}

test('selected package CLI and both API formats refuse damaged ownership instead of borrowing caller or embedded assets', (t) => {
  const directory = fixture();
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  for (const condition of [
    'missing-catalog',
    'missing-package',
    'malformed-package',
    'foreign-package',
    'misleading-embedded-assets',
  ]) {
    const root = path.join(directory, condition, 'consumer/node_modules/@worklogiq/stavel');
    runtimeFixture(root);
    fs.unlinkSync(path.join(root, 'config/assets.catalog.json'));
    if (condition === 'missing-package') fs.unlinkSync(path.join(root, 'package.json'));
    if (condition === 'malformed-package') write(root, 'package.json', '{');
    if (condition === 'foreign-package')
      write(root, 'package.json', { name: 'other-product', type: 'module', version: '9.9.9' });
    if (condition === 'misleading-embedded-assets') seed(path.join(root, 'assets/framework'));
    const userHome = path.join(directory, condition, 'absent user home'),
      before = snapshot(root);
    for (const kind of ['cli', 'cjs', 'esm'] as const) {
      const result = invokeRuntime(root, kind, userHome);
      assert.notEqual(result.status, 0, `${condition}/${kind}: ${result.stdout}\n${result.stderr}`);
      assert.match(result.stderr, /framework assets are missing|Invalid package config/);
      assert.equal(fs.existsSync(userHome), false);
      assert.deepEqual(snapshot(root), before);
    }
  }
});

test('relocated package CLI and both APIs keep their own source and explicit override remains available', (t) => {
  const directory = fixture();
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'local package with spaces');
  runtimeFixture(root);
  const userHome = path.join(directory, 'absent user home'),
    before = snapshot(root);
  for (const kind of ['cli', 'cjs', 'esm'] as const) {
    const result = invokeRuntime(root, kind, userHome);
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(kind === 'cli' ? report.sourceRoot : report.root, fs.realpathSync.native(root));
    assert.equal(kind === 'cli' ? report.frameworkVersion : report.version, '3.2.1');
  }
  assert.deepEqual(snapshot(root), before);
  const other = path.join(directory, 'explicit other complete source');
  runtimeFixture(other);
  const otherBefore = snapshot(other);
  fs.unlinkSync(path.join(root, 'config/assets.catalog.json'));
  const damagedBefore = snapshot(root);
  for (const kind of ['cli', 'cjs', 'esm'] as const) {
    const result = invokeRuntime(root, kind, userHome, other);
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(kind === 'cli' ? report.sourceRoot : report.root, fs.realpathSync.native(other));
  }
  assert.equal(fs.existsSync(userHome), false);
  assert.deepEqual(snapshot(other), otherBefore);
  assert.deepEqual(snapshot(root), damagedBefore);
});

test('complete standalone runtime uses its own embedded source and broken ownership never falls back to caller', (t) => {
  const directory = fixture();
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  const root = path.join(directory, 'package');
  runtimeFixture(root);
  const output = path.join(directory, 'standalone with spaces'),
    userHome = path.join(directory, 'absent user home');
  exportSkill({ sourceRoot: root, output });
  const cli = path.join(output, 'scripts/stavel.cli.cjs');
  const invoke = () =>
    spawnSync(
      process.execPath,
      [cli, 'skills', 'inspect', '--agent', 'codex', '--user-home', userHome, '--json'],
      { cwd: process.cwd(), encoding: 'utf8', timeout: 30000 },
    );
  const ready = invoke();
  assert.equal(ready.status, 0, ready.stderr);
  assert.equal(JSON.parse(ready.stdout).sourceRoot, fs.realpathSync.native(output));
  fs.unlinkSync(path.join(output, 'assets/framework/config/assets.catalog.json'));
  const before = snapshot(output),
    refused = invoke();
  assert.notEqual(refused.status, 0);
  assert.match(refused.stderr, /framework assets are missing|standalone export integrity mismatch/);
  assert.deepEqual(snapshot(output), before);
  assert.equal(fs.existsSync(userHome), false);
});
