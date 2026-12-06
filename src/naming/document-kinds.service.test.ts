import assert from 'node:assert/strict';
import test from 'node:test';
import {
  matchesDocumentKind,
  splitDocumentStem,
  validateDocumentNaming,
} from './document-kinds.service.js';

test('document parsing keeps the first identifier and entire remaining type without flattening', () => {
  assert.deepEqual(splitDocumentStem('payment.integration.contract'), {
    identifier: 'payment',
    kind: 'integration.contract',
  });
  assert.deepEqual(splitDocumentStem('payment'), { identifier: 'payment', kind: '' });
  assert.equal(matchesDocumentKind('integration.contract', ['integration.contract']), true);
  assert.equal(matchesDocumentKind('integration.contract', ['contract']), false);
  assert.equal(
    matchesDocumentKind(
      'slice-02-jobs.execution-prompt',
      [],
      ['slice-\\d{2}-[a-z0-9-]+\\.execution-prompt'],
    ),
    true,
  );
  assert.equal(
    matchesDocumentKind(
      'prefix.slice-02-jobs.execution-prompt',
      [],
      ['slice-\\d{2}-[a-z0-9-]+\\.execution-prompt'],
    ),
    false,
  );
  assert.equal(matchesDocumentKind('../escape', ['../escape']), false);
});

test('naming configuration rejects duplicate, unsafe or malformed kinds and patterns', () => {
  validateDocumentNaming(
    { archiveKinds: ['execution-macro.prompt'], typePatterns: ['^slice-\\d+\\.prompt$'] },
    ['guide', 'integration.contract'],
    'fixture',
  );
  for (const kinds of [[], ['guide', 'guide'], ['../guide'], ['UpperCase']])
    assert.throws(() => validateDocumentNaming(undefined, kinds, 'fixture'), /document kinds/);
  for (const value of [
    { typePatterns: ['['] },
    { typePatterns: ['guide', 'guide'] },
    { archiveKinds: ['../escape'] },
    { archiveTypePatterns: '.*' },
    { identifierPattern: '[' },
  ])
    assert.throws(() => validateDocumentNaming(value, ['guide'], 'fixture'), /document/);
});
