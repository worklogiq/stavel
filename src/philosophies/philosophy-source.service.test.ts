import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { capturePhilosophySource } from './philosophy-source.service.js';
import { philosophyPlanningFixture, writePhilosophyFile } from './philosophy-planning.fixture.js';

test('source capture compares exact selected closure with immutable external Git blobs', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const options = fixture.options();
  const result = capturePhilosophySource(fixture.packRoot, options.source, ['design']);
  assert.deepEqual([...result.files.keys()].sort(), [
    'design.md',
    'philosophy-pack.json',
    'support.md',
  ]);
  assert.match(result.files.get('design.md')!.toString('utf8'), /\r\n/);
});

test('source capture refuses uncommitted content despite plausible repository/ref/revision strings', (t) => {
  const fixture = philosophyPlanningFixture(t);
  writePhilosophyFile(fixture.packRoot, 'design.md', '# Uncommitted source substitution\n');
  assert.throws(
    () => capturePhilosophySource(fixture.packRoot, fixture.options().source, ['design']),
    /integrity mismatch/,
  );
});

test('source capture refuses mismatched selected refs and immutable revision', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const previous = fixture.options().source;
  fixture.advance('1.1.0', '# New source\n');
  assert.throws(
    () => capturePhilosophySource(fixture.packRoot, previous, ['design']),
    /ref does not match/,
  );
});

test('source capture refuses a nested pack root borrowing its parent Git object namespace', (t) => {
  const fixture = philosophyPlanningFixture(t);
  const nested = path.join(fixture.packRoot, 'nested');
  for (const name of ['philosophy-pack.json', 'design.md', 'support.md', 'testing.md'])
    writePhilosophyFile(nested, name, fs.readFileSync(path.join(fixture.packRoot, name)));
  assert.throws(
    () => capturePhilosophySource(nested, fixture.options().source, ['design']),
    /repository root/,
  );
});
