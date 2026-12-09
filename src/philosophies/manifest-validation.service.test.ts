import assert from 'node:assert/strict';
import test from 'node:test';
import {
  philosophyMarkdownPath,
  validatePhilosophyPackManifest,
} from './manifest-validation.service.js';
import type { PhilosophyPackManifest } from './philosophy-packs.types.js';

function manifest(): PhilosophyPackManifest {
  return {
    schemaVersion: 1,
    id: 'engineering',
    version: '0.0.0',
    ownership: { notice: 'Fixture notice', license: 'LicenseRef-Internal' },
    documents: [
      {
        id: 'code.structure',
        path: 'docs/code-structure.md',
        subjects: ['structure'],
        applicability: [],
        supportingDocuments: [],
      },
    ],
  };
}

test('manifest validation preserves accepted field values without mutating inputs', () => {
  const input = manifest();
  const snapshot = structuredClone(input);
  const output = validatePhilosophyPackManifest(input);
  assert.deepEqual(output, snapshot);
  output.documents[0].subjects.push('local modification');
  assert.deepEqual(input, snapshot);
});

test('strict semver supports release, prerelease and build identities', () => {
  for (const version of ['0.0.0', '10.200.300', '1.2.3-alpha.0', '1.2.3-01a', '1.2.3+001.test']) {
    const input = manifest();
    input.version = version;
    assert.equal(validatePhilosophyPackManifest(input).version, version);
  }
});

test('declared support may reuse a canonical document path but not a conflicting casing', () => {
  const input = manifest();
  input.documents.push({
    ...input.documents[0],
    id: 'testing',
    path: 'docs/testing.md',
    supportingDocuments: ['docs/code-structure.md'],
  });
  assert.equal(validatePhilosophyPackManifest(input).documents.length, 2);
  input.documents[1].supportingDocuments = ['docs/Code-Structure.md'];
  assert.throws(() => validatePhilosophyPackManifest(input), /collision/);
});

test('portable path validation rejects ambiguous normalization and reserved Windows paths', () => {
  assert.equal(philosophyMarkdownPath('docs/a file.md', 'fixture'), 'docs/a file.md');
  for (const name of ['docs/a\u0301.md', 'docs./x.md', 'docs/NUL/example.md', 'docs/a|b.md']) {
    assert.throws(() => philosophyMarkdownPath(name, 'fixture'), /portable/);
  }
});

test('manifest count and path depth limits are explicit refusals', () => {
  const input = manifest();
  input.documents = Array.from({ length: 257 }, () => input.documents[0]);
  assert.throws(() => validatePhilosophyPackManifest(input), /bounded documents array/);
  assert.throws(() => philosophyMarkdownPath('x/'.repeat(32) + 'file.md', 'fixture'), /portable/);
});
