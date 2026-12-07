import assert from 'node:assert/strict';
import test from 'node:test';
import { planWorkArchive } from './archive.service.js';
import { fixture, snapshot, archiveOptions } from './archive.fixture.js';

test('archive planner refuses mismatched target/configuration and binds actual config/source bytes', (t) => {
  const f = fixture(t);
  const selected = archiveOptions(f);
  const before = snapshot(f.root);
  const preview = planWorkArchive(selected);
  assert.equal(preview.inputs['stavel.config.json']?.length, 64);
  assert.equal(preview.inputs[f.captured.recordPath]?.length, 64);
  assert(preview.operations.some((operation) => operation.kind === 'delete'));
  assert.deepEqual(snapshot(f.root), before);
  assert.throws(
    () => planWorkArchive({ ...selected, root: f.root + '-other' }),
    /different repository/,
  );
});
