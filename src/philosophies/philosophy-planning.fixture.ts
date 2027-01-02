import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { TestContext } from 'node:test';
import type { MigrationPlan } from '../framework.types.js';
import type { PhilosophyPackManifest } from './philosophy-packs.types.js';
import type {
  PhilosophyPackPlanningOptions,
  PhilosophyPackPlanningResult,
} from './philosophy-planning.types.js';

export const writePhilosophyFile = (root: string, name: string, content: string | Buffer) => {
  const file = path.join(root, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
};

export const philosophyTemplate =
  '<!-- mdcomposer:meta\n' +
  'title: "Local design"\nkind: philosophy\nstate: draft\naudience: internal\n' +
  'owner: fixture\nupdated: "2026-12-07"\n-->\n\n' +
  '<!-- stavel:philosophy-source -->\n\n## Local additions\n\n## Scoped exceptions\n';

export const philosophyGitEnv = () => ({
  ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key))),
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_ALLOW_PROTOCOL: 'file',
});

export function philosophyPlanningFixture(t: TestContext) {
  const parent = fs.realpathSync.native(os.tmpdir());
  // Leave room for the digest, revision and Git pack filename on Windows.
  const prefix = 'stavel-p-';
  const directory = fs.realpathSync.native(fs.mkdtempSync(path.join(parent, prefix)));
  assert.equal(path.dirname(directory), parent);
  t.after(() => {
    assert.equal(path.dirname(directory), parent);
    assert.ok(path.basename(directory).startsWith(prefix));
    fs.rmSync(directory, { recursive: true, force: true });
  });
  const root = path.join(directory, 'consumer');
  const packRoot = path.join(directory, 'source');
  fs.mkdirSync(root);
  fs.mkdirSync(packRoot);
  const git = (...args: string[]) =>
    execFileSync('git', ['-C', packRoot, ...args], {
      env: philosophyGitEnv(),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  git('init', '-b', 'test/pack-fixture');
  git('config', 'user.name', 'Fixture');
  git('config', 'user.email', 'fixture@example.invalid');
  writePhilosophyFile(packRoot, '.gitattributes', '* -text\n');
  const manifest: PhilosophyPackManifest = {
    schemaVersion: 1,
    id: 'fixture.pack',
    version: '1.0.0',
    ownership: { notice: 'Generic private test fixture.' },
    documents: [
      {
        id: 'design',
        path: 'design.md',
        subjects: ['design'],
        applicability: [],
        supportingDocuments: ['support.md'],
      },
      {
        id: 'testing',
        path: 'testing.md',
        subjects: ['testing'],
        applicability: [],
        supportingDocuments: [],
      },
    ],
  };
  writePhilosophyFile(packRoot, 'design.md', '# Design\r\n\r\n[Support](support.md#support)\r\n');
  writePhilosophyFile(packRoot, 'support.md', '# Support\n\nPreserve required behavior.\n');
  writePhilosophyFile(packRoot, 'testing.md', '# Testing\n');
  const commit = (version = manifest.version) => {
    manifest.version = version;
    writePhilosophyFile(packRoot, 'philosophy-pack.json', JSON.stringify(manifest, null, 2) + '\n');
    git('add', '.');
    git('commit', '-m', `fixture ${version}`);
    return git('rev-parse', 'HEAD');
  };
  let revision = commit();
  const target = 'docs/internal/philosophies/design.philosophy.md';
  const options = (mode: 'adopt' | 'update' = 'adopt'): PhilosophyPackPlanningOptions => ({
    root,
    packRoot,
    mode,
    source: { repository: 'fixture/pack', ref: 'HEAD', revision },
    selections: [{ id: 'design', target, template: philosophyTemplate }],
    alignment: { confirmed: true, instruction: 'user:adopt-reviewed-generic-fixture' },
  });
  const advance = (version: string, text?: string) => {
    if (text !== undefined) writePhilosophyFile(packRoot, 'design.md', text);
    revision = commit(version);
    return revision;
  };
  return { root, packRoot, target, options, advance, manifest, git };
}

export function requiredPhilosophyPlan(result: PhilosophyPackPlanningResult): MigrationPlan {
  assert.equal(result.state, 'preview');
  if (result.state !== 'preview') throw new Error('Expected checked preview');
  return result.plan;
}
