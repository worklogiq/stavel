import assert from 'node:assert/strict';
import test from 'node:test';
import { archiveDiscoveryInputs } from './archive-discovery.service.js';
import { fixture } from './archive.fixture.js';

test('archive discovery binds absent ignore controls and refuses hidden/cache destinations', (t) => {
  const f = fixture(t);
  const inputs = archiveDiscoveryInputs(f.root, ['history/ideas/capture.recon.md']);
  assert.equal(inputs['.gitignore'], null);
  assert.equal(inputs['history/.gitignore'], null);
  assert.equal(inputs['history/ideas/.gitignore'], null);
  for (const name of [
    '.stavel/runtime/work.recon.md',
    '.history/work.recon.md',
    'dist/work.recon.md',
  ])
    assert.throws(
      () => archiveDiscoveryInputs(f.root, [name]),
      /excluded from repository discovery/,
    );
});
