import assert from 'node:assert/strict';
import test from 'node:test';
import type { FrameworkConfig } from '../framework.types.js';
import { validateDocumentFilename } from '../rules/document-naming.rule.js';
import { mergeConfigurationOverrides } from './configuration-values.service.js';

const baseline: FrameworkConfig = {
  schemaVersion: 1,
  documentation: {
    kinds: ['guide'],
    naming: {
      shape: 'typed',
      identifierCase: 'kebab',
      identifierPattern: '^[a-z0-9-]+$',
    },
  },
};

test('explicit identifier case selection replaces inherited default grammar without changing baseline bytes', () => {
  const before = JSON.stringify(baseline);
  for (const [identifierCase, identifier] of [
    ['camel', 'someTopic'],
    ['snake', 'some_topic'],
    ['pascal', 'SomeTopic'],
    ['any', 'Some_Mixed-topic'],
  ] as const) {
    const resolved = mergeConfigurationOverrides(baseline, {
      documentation: {
        naming: {
          shape: 'typed',
          identifierCase,
        },
      },
    });
    assert.equal(resolved.documentation!.naming!.identifierPattern, undefined);
    assert.deepEqual(
      validateDocumentFilename(`${identifier}.guide.md`, resolved.documentation!.naming, ['guide']),
      [],
    );
  }
  assert.equal(JSON.stringify(baseline), before);
});

test('explicit local grammar and pinned legacy kind selections survive merge unchanged', () => {
  const explicit = mergeConfigurationOverrides(baseline, {
    documentation: {
      naming: {
        shape: 'typed',
        identifierCase: 'pascal',
        identifierPattern: '^Local[A-Z][a-z]+$',
      },
    },
  });
  assert.equal(explicit.documentation!.naming!.identifierPattern, '^Local[A-Z][a-z]+$');
  const pinned: FrameworkConfig = {
    schemaVersion: 1,
    version: 1,
    documentation: {
      kinds: ['story', 'verification'],
      naming: { shape: 'typed', identifierCase: 'camel' },
    },
  };
  assert.deepEqual(mergeConfigurationOverrides(pinned), pinned);
  assert.deepEqual(
    validateDocumentFilename(
      'someTopic.story.md',
      pinned.documentation!.naming,
      pinned.documentation!.kinds,
    ),
    [],
  );
});
