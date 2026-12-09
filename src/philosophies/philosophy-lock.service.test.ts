import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';
import {
  comparePhilosophyVersions,
  philosophyLockPath,
  readPhilosophyLock,
  validatePhilosophySource,
} from './philosophy-lock.service.js';
import { writePhilosophyFile } from './philosophy-planning.fixture.js';

function fixture(t: TestContext) {
  const parent = fs.realpathSync(os.tmpdir());
  const root = fs.realpathSync(fs.mkdtempSync(path.join(parent, 'stavel-philosophy-lock-')));
  assert.equal(path.dirname(root), parent);
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  return root;
}

function lock() {
  return {
    schemaVersion: 1,
    packs: [
      {
        id: 'fixture.pack',
        version: '1.0.0',
        source: { repository: 'fixture/pack', ref: 'HEAD', revision: 'a'.repeat(40) },
        manifestSha256: 'b'.repeat(64),
        cachePath: `tools/vendor/philosophies/fixture.pack/${'b'.repeat(64)}`,
        contentHashes: { 'source.md': 'c'.repeat(64) },
        selections: [
          { id: 'source', target: 'docs/source.philosophy.md', managedSha256: 'd'.repeat(64) },
        ],
      },
    ],
  };
}

test('absent lock is a read-only empty state; a compact valid lock retains exact identities', (t) => {
  const root = fixture(t);
  assert.deepEqual(readPhilosophyLock(root), { schemaVersion: 1, packs: [] });
  assert.deepEqual(fs.readdirSync(root), []);
  const expected = lock();
  writePhilosophyFile(root, philosophyLockPath, JSON.stringify(expected));
  assert.deepEqual(readPhilosophyLock(root), expected);
});

test('lock rejects unknown fields, invalid schema, duplicate IDs/targets and nonidentity cache paths', (t) => {
  const root = fixture(t);
  const base = lock();
  const cases: unknown[] = [
    { ...base, schemaVersion: 2 },
    { ...base, script: 'must not execute' },
    { ...base, packs: [base.packs[0], base.packs[0]] },
    { ...base, packs: [{ ...base.packs[0], cachePath: '../outside' }] },
    {
      ...base,
      packs: [
        {
          ...base.packs[0],
          selections: [
            ...base.packs[0].selections,
            { ...base.packs[0].selections[0], id: 'other' },
          ],
        },
      ],
    },
    { ...base, packs: [{ ...base.packs[0], contentHashes: { '../outside.md': 'c'.repeat(64) } }] },
    { ...base, packs: [{ ...base.packs[0], contentHashes: { 'source.md': 'wrong' } }] },
    {
      ...base,
      packs: [
        { ...base.packs[0], selections: [{ ...base.packs[0].selections[0], managedSha256: null }] },
      ],
    },
  ];
  for (const value of cases) {
    writePhilosophyFile(root, philosophyLockPath, JSON.stringify(value));
    assert.throws(() => readPhilosophyLock(root));
  }
});

test('lock rejects malformed JSON and invalid UTF-8 instead of repairing source silently', (t) => {
  const root = fixture(t);
  writePhilosophyFile(root, philosophyLockPath, '{');
  assert.throws(() => readPhilosophyLock(root), /JSON/);
  writePhilosophyFile(root, philosophyLockPath, Buffer.from([0xc3, 0x28]));
  assert.throws(() => readPhilosophyLock(root), /UTF-8/);
});

test('semantic version precedence handles prerelease, numeric identifiers and ignored build metadata', () => {
  const versions = [
    '1.0.0-alpha',
    '1.0.0-alpha.1',
    '1.0.0-alpha.beta',
    '1.0.0-beta',
    '1.0.0-beta.2',
    '1.0.0-beta.11',
    '1.0.0-rc.1',
    '1.0.0',
    '1.1.0',
    '2.0.0',
  ];
  for (let index = 0; index < versions.length - 1; index++) {
    assert.equal(comparePhilosophyVersions(versions[index], versions[index + 1]), -1);
    assert.equal(comparePhilosophyVersions(versions[index + 1], versions[index]), 1);
  }
  assert.equal(comparePhilosophyVersions('1.0.0+first', '1.0.0+second'), 0);
  assert.equal(comparePhilosophyVersions('9007199254740993.0.0', '9007199254740992.0.0'), 1);
});

test('source identities refuse credential URLs, abbreviated revisions and option-like refs', () => {
  const valid = { repository: 'fixture/pack', ref: 'refs/tags/v1.0.0', revision: 'a'.repeat(40) };
  assert.deepEqual(validatePhilosophySource(valid), valid);
  for (const value of [
    { ...valid, repository: 'https://credential@example.invalid/pack' },
    { ...valid, revision: 'abc123' },
    { ...valid, ref: '--option' },
    { ...valid, execute: true },
  ])
    assert.throws(() => validatePhilosophySource(value));
});

test('case-folded existing ancestors refuse before a new committed lock can be written', (t) => {
  const root = fixture(t);
  fs.mkdirSync(path.join(root, '.Stavel-Config'));
  assert.throws(() => readPhilosophyLock(root), /case-insensitive.*collision/);
});
