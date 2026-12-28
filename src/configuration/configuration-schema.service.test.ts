import assert from 'node:assert/strict';
import test from 'node:test';
import type { AssociationPolicy } from '../issue-tracking/associations.types.js';
import { validateProfile } from './configuration-schema.service.js';

test('offline association settings allow explicit false and distinct custom fields only', () => {
  const read = (associations: unknown) =>
    validateProfile(
      {
        schemaVersion: 1,
        workflow: {
          associations: associations as AssociationPolicy,
        },
      },
      'policy',
      true,
    );
  const disabled = { enabled: false, legacyFields: ['trackingLinks', 'vendor_refs'] };
  assert.deepEqual(read(disabled).workflow?.associations, disabled);
  assert.throws(
    () =>
      validateProfile(
        {
          schemaVersion: 1,
          documentation: { metadata: { acceptedRequires: 'approval.source' } },
          workflow: { associations: { legacyFields: ['approval'] } },
        },
        'policy',
        true,
      ),
    /distinct custom metadata/,
  );
  for (const invalid of [
    false,
    [],
    { enabled: 'true' },
    { legacyFields: 'refs' },
    { legacyFields: ['refs', 'Refs'] },
    { legacyFields: ['externalIssues'] },
    { legacyFields: ['tracker'] },
    { legacyFields: ['associationReview'] },
    { legacyFields: ['tombstones'] },
    { legacyFields: ['__proto__'] },
    { legacyFields: ['bad.key'] },
    { legacyFields: [1] },
    { destinations: ['demo/tools'] },
    { command: 'tool' },
  ])
    assert.throws(() => read(invalid), /associations/);
});
