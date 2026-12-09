import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { digest } from '../filesystem/filesystem.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { workOptionsForConfiguration } from './configuration.service.js';
import { readWork } from './reader.service.js';
import type { FrameworkConfig } from '../framework.types.js';

test('explicit pinned baseline upgrade cannot silently hide existing legacy work', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-native-upgrade-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (name: string, value: string | Buffer) => {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), value);
  };
  const baseline = Buffer.from(
    JSON.stringify({
      schemaVersion: 1,
      id: 'default',
      version: 1,
      documentation: { naming: { shape: 'typed', identifierCase: 'kebab' } },
      workflow: { work: { backend: 'legacy-json', registryFile: 'docs/internal/work-index.json' } },
    }),
  );
  write('.stavel-config/baseline.profile.json', baseline);
  write(
    '.stavel-config/stavel.config.json',
    JSON.stringify({
      schemaVersion: 1,
      baseline: {
        id: 'default',
        version: 1,
        path: 'baseline.profile.json',
        sha256: digest(baseline),
      },
      topics: {},
    }),
  );
  write(
    'docs/internal/work-index.json',
    JSON.stringify({
      schemaVersion: 2,
      capabilities: [{ id: 'cli', statusFile: 'cli/cli.status.json' }],
    }),
  );
  const owner = JSON.stringify({
    schemaVersion: 2,
    capabilityId: 'cli',
    title: 'CLI',
    owner: 'Maintainer',
    updated: '2026-12-06',
    items: [
      {
        id: 'FIX-1',
        title: 'Fix existing behavior',
        status: 'active',
        phase: 'implementation',
        mode: 'VIBE',
        implementationStatus: 'partial',
        record: 'fix.recon.md',
        nextAction: 'Finish.',
        blockers: [],
        history: [{ operation: 'retained' }],
      },
    ],
  });
  write('docs/internal/cli/cli.status.json', owner);
  write('docs/internal/cli/fix.recon.md', '# Existing work\n');
  const packagedBaseline = JSON.parse(
    fs.readFileSync('config/default.profile.json', 'utf8'),
  ) as FrameworkConfig;
  const standing = resolveRepositoryConfiguration({ root, packagedBaseline });
  assert.equal(
    readWork(workOptionsForConfiguration(root, standing.config)).items[0].item.id,
    'FIX-1',
  );
  const upgraded = resolveRepositoryConfiguration({
    root,
    packagedBaseline,
    upgradeBaseline: true,
  });
  const report = readWork(workOptionsForConfiguration(root, upgraded.config));
  assert.equal(report.state, 'migration-needed');
  assert.match(report.issues.join('; '), /explicit work migrate/);
  assert(fs.readFileSync(path.join(root, '.stavel-config/baseline.profile.json')).equals(baseline));
  assert.equal(
    fs.readFileSync(path.join(root, 'docs/internal/cli/cli.status.json'), 'utf8'),
    owner,
  );
});
