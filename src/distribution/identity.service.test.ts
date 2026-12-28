import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { exportSkill } from '../export/export.service.js';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import { fixture, write } from '../managed-skills/managed-skills.fixture.js';
import { distributionIdentity } from './identity.service.js';

test('catalog, executable and portable export identities survive offline relocation', (t) => {
  const f = fixture(t);
  const original = distributionIdentity(f.sourceRoot);
  assert.equal(original.kind, 'checkout');
  assert.equal(original.provenance, 'unknown');
  const output = path.join(path.dirname(f.userHome), 'relocated');
  exportSkill({ sourceRoot: f.sourceRoot, output });
  const standalone = distributionIdentity(output);
  assert.equal(standalone.kind, 'standalone');
  assert.equal(standalone.fingerprint, original.fingerprint);
  const manifest = fs.readFileSync(path.join(output, 'assets/manifest.json'));
  const inventory = JSON.parse(manifest.toString()).files;
  assert.equal(
    standalone.fingerprint,
    digest(jsonText({ files: { ...inventory, 'assets/manifest.json': digest(manifest) } })),
  );
  assert.equal(
    distributionIdentity(path.join(output, 'assets/framework')).fingerprint,
    original.fingerprint,
  );
  write(
    f.sourceRoot,
    'package.json',
    JSON.stringify({ name: '@worklogiq/stavel', version: '1.0.0' }),
  );
  const packaged = distributionIdentity(f.sourceRoot);
  assert.equal(packaged.kind, 'package');
  assert.equal(packaged.fingerprint, original.fingerprint);
  write(f.sourceRoot, 'package.json', JSON.stringify({ name: 'other', version: '1.0.0' }));
  assert.throws(() => distributionIdentity(f.sourceRoot), /unsupported distribution package/);
  write(output, 'assets/manifest.json', manifest.toString().replace('{', '{"product":"stavel",'));
  assert.throws(() => distributionIdentity(output), /duplicate/);
  write(output, 'assets/manifest.json', manifest.toString());
  write(output, 'scripts/stavel.runtime.cjs', 'unexpected');
  assert.throws(() => distributionIdentity(output), /integrity mismatch/);
});

test('missing, malformed or shadowed delivery cannot produce a supported identity', (t) => {
  const f = fixture(t);
  const name = 'config/assets.catalog.json';
  const original = fs.readFileSync(path.join(f.sourceRoot, name), 'utf8');
  const catalog = JSON.parse(original);
  catalog.schemaVersion = 2;
  catalog.assets.forEach((asset: any, index: number) => {
    asset.id = 'id-' + index;
    asset.deliveries = [
      {
        destination: 'skill',
        ownership: 'distribution',
        selection: 'core',
        purpose: 'Install all',
        path: asset.source,
      },
    ];
  });
  write(f.sourceRoot, name, JSON.stringify(catalog));
  assert.equal(distributionIdentity(f.sourceRoot).version, '1.0.0');
  catalog.assets[0].deliveries[0].selection = 'legacy';
  write(f.sourceRoot, name, JSON.stringify(catalog));
  assert.throws(() => distributionIdentity(f.sourceRoot), /delivery/);
  write(f.sourceRoot, name, original);
  write(f.sourceRoot, 'skills/stavel/scripts/stavel.runtime.cjs', 'duplicate');
  assert.throws(() => distributionIdentity(f.sourceRoot), /duplicate export path/);
  fs.unlinkSync(path.join(f.sourceRoot, 'skills/stavel/scripts/stavel.runtime.cjs'));
  fs.unlinkSync(path.join(f.sourceRoot, 'dist/stavel.runtime.cjs'));
  assert.throws(() => distributionIdentity(f.sourceRoot), /runtime is missing/);
});

test('launchers fail on mismatched runtime pins without executing the selected source', (t) => {
  const f = fixture(t);
  const runtime = 'throw Error("must not execute selected source")';
  write(f.sourceRoot, 'dist/stavel.runtime.cjs', runtime);
  const helper = '// helper';
  write(f.sourceRoot, 'dist/mdcomposer.cli.cjs', helper);
  const marker = '#!/usr/bin/env node\r\n// stavel-runtime-v1\r\n';
  write(
    f.sourceRoot,
    'dist/stavel.cli.cjs',
    marker +
      "const runtimeSha256 = '" +
      digest(runtime) +
      "';\r\n// mdcomposer-sha256 " +
      digest(helper) +
      '\r\n',
  );
  assert.equal(distributionIdentity(f.sourceRoot).runtimeSha256, digest(runtime));
  write(f.sourceRoot, 'dist/mdcomposer.cli.cjs', helper + '!');
  assert.throws(() => distributionIdentity(f.sourceRoot), /mismatched/);
  write(f.sourceRoot, 'dist/mdcomposer.cli.cjs', helper);
  write(f.sourceRoot, 'dist/stavel.runtime.cjs', runtime + ' ');
  assert.throws(() => distributionIdentity(f.sourceRoot), /mismatched/);
});
