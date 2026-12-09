import assert from 'node:assert/strict';
import test from 'node:test';
import { ownerMap } from './artifact-ownership.service.js';
import type { ArtifactOwner } from './artifact.types.js';

test('explicit sibling feature identities may share a home while case aliases and parent escapes refuse', () => {
  const owners: ArtifactOwner[] = [
    { id: 'product', role: 'product', path: 'docs/product' },
    { id: 'cli', role: 'capability', parent: 'product', path: 'docs/product/cli' },
    { id: 'commands', role: 'feature', parent: 'cli', path: 'docs/product/cli/shared' },
    { id: 'help', role: 'feature', parent: 'cli', path: 'docs/product/cli/shared' },
  ];
  const mapped = ownerMap(owners);
  assert.equal(mapped.get('help')?.path, 'docs/product/cli/shared');
  assert.equal(mapped.get('commands')?.parent, 'cli');
  const colocated = ownerMap([
    ...owners.slice(0, 3),
    {
      ...owners[3],
      path: owners[1].path,
      canonical: { 'artifact.design': 'docs/product/cli/help.design.md' },
    },
  ]);
  assert.equal(colocated.get('help')?.path, owners[1].path);
  assert.throws(
    () => ownerMap([...owners.slice(0, 3), { ...owners[3], path: 'docs/product/cli/Shared' }]),
    /collision/,
  );
  assert.throws(
    () => ownerMap([...owners.slice(0, 3), { ...owners[3], path: 'docs/product' }]),
    /outside/,
  );
});
