import assert from 'node:assert/strict';
import test from 'node:test';
import {
  archiveDocumentState,
  archivePolicy,
  validateArchiveInput,
} from './archive-selection.service.js';
import { fixture, document, archiveOptions } from './archive.fixture.js';

test('archive state selection refuses ambiguity and respects an explicit configured historical choice', (t) => {
  const selected = archiveOptions(fixture(t));
  selected.resolution.config.documentation!.states = ['draft', 'obsolete', 'retired'];
  selected.resolution.config.documentation!.archive!.allowedStates = ['obsolete', 'retired'];
  assert.throws(
    () => archiveDocumentState(selected, document('Draft'), 'draft.recon.md'),
    /documentState/,
  );
  assert.equal(
    archiveDocumentState(
      { ...selected, input: { ...selected.input, documentState: 'obsolete' } },
      document('Draft'),
      'draft.recon.md',
    ),
    'obsolete',
  );
});

test('archive rejects malformed input/policy instead of silently applying defaults', () => {
  const input = { id: 'IDEA.12', instruction: 'user:explicit' };
  for (const invalid of [
    { extra: true },
    { companions: 'all' },
    { replacement: {} },
    { replacement: null },
    { ownerId: 7 },
    { documentState: false },
  ])
    assert.throws(
      () => validateArchiveInput({ ...input, ...invalid } as any),
      /archive|replacement/,
    );
  assert.throws(
    () => archivePolicy({ schemaVersion: 1, documentation: { archive: { root: 12 } } }),
    /relative path/,
  );
  assert.throws(
    () =>
      archivePolicy({
        schemaVersion: 1,
        documentation: { archive: { allowedStates: 'deprecated' } },
      }),
    /text array/,
  );
});
