import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { performance } from 'node:perf_hooks';
import { fixture } from '../philosophies/concept.fixture.js';
import { locateDistribution } from './distribution.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { releaseHint } from './release-hint.service.js';
import { publicReleaseSummary } from './release.service.js';

test('A24 cold and repeated human hints read two bounded files, independent of tree and history', (t) => {
  const { root, write } = fixture(t);
  const distribution = locateDistribution();
  const resolution = resolveRepositoryConfiguration({
    root,
    packagedBaseline: distribution.config,
  });
  const options = {
    distribution,
    resolution,
    flags: new Set<string>(),
    env: {},
    interactive: true,
  };
  const message = 'Stavel release changes may apply. Run stavel changes.\n';
  assert.equal(releaseHint(root, options), undefined);
  const header = {
    product: 'stavel',
    format: 2,
    files: {},
    entrypoint: 'AGENTS.md',
    framework_version: '0.2.0',
    alignment: { confirmed: true, instruction: 'user:alignment' },
  };
  write('.stavel.json', JSON.stringify(header));
  write('AGENTS.md', 'Keep local choices.');
  const seen = new Set<string>(),
    settled = new Set(['philosophy.governing:1']);
  const session = { seen, settled };
  assert.equal(releaseHint(root, { ...options, session }), message);
  assert.equal(releaseHint(root, { ...options, session }), undefined);
  for (const e of publicReleaseSummary().changes) settled.add(e.id + ':' + e.revision);
  assert.equal(releaseHint(root, { ...options, session: { seen: new Set(), settled } }), undefined);
  for (const extra of [
    { interactive: false },
    { scope: 'other' },
    { env: { CI: 'true' } },
    { env: { STAVEL_AGENT: '1' } },
    { env: { STAVEL_RELEASE_HINTS: 'off' } },
    { session: { seen, quiet: true } },
    { resolution: { ...resolution, config: { workflow: { releaseHints: false } } } },
    ...['quiet', 'json', 'non-interactive', 'preview', 'version', 'help'].map((f) => ({
      flags: new Set([f]),
    })),
  ])
    assert.equal(releaseHint(root, { ...options, ...extra } as typeof options), undefined);
  const measure = (opts: typeof options, label: string) => {
    const open = t.mock.method(fs, 'openSync'),
      read = t.mock.method(fs, 'readSync'),
      walk = t.mock.method(fs, 'readdirSync'),
      writeFile = t.mock.method(fs, 'writeFileSync');
    try {
      const start = performance.now();
      const first = releaseHint(root, opts),
        cold = performance.now() - start;
      const warm = performance.now();
      for (let i = 0; i < 8; i++) assert.equal(releaseHint(root, opts), first);
      const elapsed = performance.now() - warm;
      const bytes = read.mock.calls.reduce((n, c) => n + Number(c.result), 0);
      t.diagnostic(
        JSON.stringify({
          label,
          cold,
          warm: elapsed / 8,
          opens: open.mock.callCount() / 9,
          bytes: bytes / 9,
        }),
      );
      assert.equal(walk.mock.callCount() + writeFile.mock.callCount(), 0);
      assert(bytes <= 9 * 65536);
      assert(open.mock.callCount() <= 9 * 2);
      if (opts.interactive && !opts.resolution.reviewRef) {
        assert.equal(first, message);
        assert.equal(open.mock.callCount(), 18);
      } else {
        assert.equal(first, undefined);
        assert.equal(open.mock.callCount(), 0);
      }
    } finally {
      for (const fn of [open, read, walk, writeFile]) fn.mock.restore();
    }
  };
  for (const size of [1, 512]) {
    if (size > 1) for (let i = 0; i < size; i++) write('many/' + i + '.md', 'file');
    measure({ ...options, interactive: false }, size + ' control');
    measure(options, size + ' legacy');
    for (const n of [0, 2, 4096, 4097]) {
      const reviewRef = '.stavel-config/history.json';
      write(
        reviewRef,
        JSON.stringify({
          schemaVersion: 1,
          changeReviews: Array(n).fill({ items: [{ reason: 'opaque' }] }),
        }),
      );
      measure(
        { ...options, resolution: { ...resolution, reviewRef } } as typeof options,
        size + ' tree, ' + n + ' history',
      );
    }
  }
  write('AGENTS.md', 'x'.repeat(65536));
  assert.equal(releaseHint(root, options), undefined);
  write('.stavel.json', JSON.stringify({ ...header, framework_version: '0.4.0' }));
  assert.equal(releaseHint(root, options), undefined);
});
