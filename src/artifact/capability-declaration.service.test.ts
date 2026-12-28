import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fixture, write, snapshot, sha } from '../configuration/configuration.fixture.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { ownerMap } from './artifact-ownership.service.js';
import { validateCapabilityOwners } from './capability-declaration.service.js';

const product = { id: 'reports', role: 'product', path: 'docs/reports' };
const declaration = {
  schemaVersion: 1,
  id: 'exports',
  maturity: 'active',
  parent: 'reports',
  aliases: ['downloads'],
};
const owner = {
  id: 'exports',
  role: 'capability',
  parent: 'reports',
  path: 'docs/reports/capabilities/exports',
};
const feature = { id: 'csv', parent: 'exports', home: 'docs/reports/features/csv' };
const manifest = owner.path + '/capability.manifest.json';

function setup(t: test.TestContext) {
  const { directory, root } = fixture();
  t.after(() => fs.rmSync(directory, { recursive: true, force: true }));
  fs.mkdirSync(root);
  const resolve = (...others: unknown[]) =>
    resolveRepositoryConfiguration({
      root,
      packagedBaseline: { schemaVersion: 1 },
      explicitConfig: {
        schemaVersion: 1,
        documentation: { roots: ['docs'], owners: [product, ...others] },
      },
    });
  return { directory, root, resolve };
}

test('selected manifests are exact inputs and stale inspection cannot mix versions', (t) => {
  const { root, resolve } = setup(t);
  const bytes = JSON.stringify(declaration);
  write(root, manifest, bytes);
  const previous = snapshot(root);
  const result = resolve({ ...owner, manifest });
  assert.equal(result.inputs[manifest], sha(bytes));
  assert.deepEqual(snapshot(root), previous);
  write(root, manifest, bytes + '\n');
  assert.throws(
    () => validateCapabilityOwners(root, result.owners, result.config, result.inputs),
    /changed capability/,
  );
  for (const invalid of [bytes.replace('{', '{"id":"fake",'), '{', Buffer.from([0xff]), 'null']) {
    write(root, manifest, invalid);
    assert.throws(() => resolve({ ...owner, manifest }), /invalid|duplicate|object/);
  }
  write(root, manifest, bytes);
  assert.throws(() => resolve({ ...owner, manifest, declaration }), /competing/);
  assert.throws(
    () => resolve({ ...owner, manifest: 'elsewhere/capability.manifest.json' }),
    /outside approved/,
  );
  assert.throws(() => resolve({ ...owner, manifest: owner.path + '/none.json' }), /missing/);
});

test('only versioned bindings can be selected and derived readiness never becomes authority', (t) => {
  const { resolve } = setup(t);
  for (const delta of [
    { ready: true },
    { complete: true },
    { status: { review: 'passed' } },
    { schemaVersion: 2 },
    { id: 'sibling' },
    { parent: 'exports' },
    { maturity: 'complete' },
    { surfaces: ['debug', 'debug'] },
    { aliases: ['reports'] },
    { aliases: ['Exports'] },
    { roles: { design: { ref: 'docs/r.md', accepted: true } } },
    { roles: { design: { ref: 'docs/r.md#a#b' } } },
    { roles: { design: { ref: 'docs/r.md', owner: 'missing' } } },
    { roles: { test: { ref: 'tracker:1', authority: 'issues', revision: 'current' } } },
    { roles: { design: { ref: '../r.md' } } },
    { roles: { design: { ref: 'C:/data/r.md' } } },
    { roles: { design: { ref: 'docs/r.md' }, security: { ref: 'docs/R.md' } } },
    { roles: { design: { ref: 'docs/\u00e9.md' }, security: { ref: 'docs/e\u0301.md' } } },
    { features: [{ ...feature, parent: 'reports' }] },
    { features: [feature, feature] },
    { features: [{ ...feature, home: 'docs/../other' }] },
    { applicability: { ui: { state: 'inapplicable', reason: 'none' } } },
  ])
    assert.throws(
      () => resolve({ ...owner, declaration: { ...declaration, ...delta } }),
      /./,
      JSON.stringify(delta),
    );
  assert.throws(
    () =>
      resolve(
        { ...owner, parent: 'team' },
        { id: 'team', role: 'grouping', path: 'docs/team', parent: 'exports' },
      ),
    /cyclic/,
  );
  const shared = (id: string, parent: string) => ({
    id,
    role: 'contract-topic',
    path: 'docs/' + id,
    declaration: {
      schemaVersion: 1,
      id,
      maturity: 'active',
      roles: { security: { owner: parent, ref: 'docs/security.md' } },
    },
  });
  assert.throws(() => resolve(shared('a', 'b'), shared('b', 'a')), /cyclic/);
});

test('alternate homes require an approved same-product capability parent and collision-free mapping', (t) => {
  const { root, directory, resolve } = setup(t);
  const mapped = {
    ...owner,
    alternateRoots: ['docs/reports/features'],
    declaration: { ...declaration, features: [feature] },
  };
  const child = { ...feature, home: owner.path + '/csv' };
  const nested = (...features: unknown[]) =>
    resolve({ ...owner, declaration: { ...declaration, features } });
  assert.throws(() => nested({ ...child, home: owner.path }), /collision/);
  assert.throws(() => nested(child, { ...child, id: 'different' }), /collision/);
  assert.doesNotThrow(() =>
    nested({
      ...child,
      home: owner.path,
      roles: { design: { ref: owner.path + '/manual.md#csv' } },
    }),
  );
  const result = resolve(mapped);
  const bindings = validateCapabilityOwners(root, result.owners, result.config);
  assert.equal(bindings.find((o) => o.id === 'csv')?.parent, 'exports');
  assert.equal(bindings.find((o) => o.id === 'csv')?.path, feature.home);
  assert.throws(() => resolve({ ...mapped, alternateRoots: [] }), /outside/);
  assert.throws(() => resolve({ ...mapped, alternateRoots: ['docs/another'] }), /outside/);
  assert.throws(
    () => resolve(mapped, { id: 'duplicate', role: 'grouping', path: feature.home }),
    /collision/,
  );
  assert.throws(
    () => resolve(mapped, { id: 'dup', role: 'product', path: 'docs/reports/features' }),
    /outside/,
  );
  assert.throws(
    () => resolve(mapped, { id: 'dup', role: 'grouping', path: 'docs/reports/Features/pdf' }),
    /collision/,
  );
  assert.throws(
    () =>
      resolve({
        ...mapped,
        id: 'csv',
        role: 'feature',
        declaration: undefined,
        alternateRoots: undefined,
      }),
    /capability parent/,
  );
  assert.throws(
    () =>
      ownerMap([
        { id: 'reports', role: 'product', path: 'docs/reports' },
        { id: 'csv', role: 'feature', parent: 'reports', path: feature.home },
      ]),
    /capability parent/,
  );
  const outside = path.join(directory, 'outside');
  fs.mkdirSync(outside);
  fs.mkdirSync(path.join(root, 'docs/reports'), { recursive: true });
  const link = path.join(root, 'docs/reports/features');
  fs.symlinkSync(outside, link, process.platform === 'win32' ? 'junction' : 'dir');
  try {
    assert.throws(() => resolve(mapped), /symlink|junction/);
  } finally {
    fs.unlinkSync(link);
  }
  assert.deepEqual(fs.readdirSync(outside), []);
});
