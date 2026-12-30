import test from 'node:test';
import assert from 'node:assert/strict';
import { validateConceptPolicy } from './concept-policy.service.js';
import { fixture } from './concept.fixture.js';
import { resolvePhilosophies } from './concept-resolution.service.js';

test('versioned catalog rejects shadowing and mandatory cycles while dense reading stays optional', (t) => {
  const { root, configure } = fixture(t);
  const names = Array.from({ length: 50 }, (_, i) => 'custom.team.rule-' + i);
  const extensions = names.map((id) => ({
    id,
    owner: 'team',
    version: 1 as const,
    question: 'What does this protect?',
    related: names,
  }));
  const policy = { schemaVersion: 1 as const, extensions, baseline: [names[0], 'api.backend'] };
  configure(policy);
  const result = resolvePhilosophies({ root, list: true, enabled: true });
  assert.deepEqual(result.obligations, ['architecture', 'backend.api', names[0], 'testing']);
  assert.deepEqual(result.recommendations, ['observability']);
  assert.equal(result.catalog?.length, 4);
  assert.match(result.diagnostics.join(' '), /Deprecated concept/);
  for (const override of [
    { version: 2 },
    { owner: '' },
    { aliases: ['testing'] },
    { aliases: [names[0]] },
    { requires: ['unknown'] },
    { requires: [names[0]] },
    { id: 'architecture' },
    { unrecognized: true },
  ]) {
    assert.throws(() =>
      validateConceptPolicy({
        ...policy,
        extensions: [{ ...extensions[0], ...override }, ...extensions.slice(1)],
      }),
    );
  }
  assert.throws(
    () =>
      validateConceptPolicy({
        ...policy,
        extensions: extensions.map((d, i) => ({ ...d, requires: [names[(i + 1) % names.length]] })),
      }),
    /cycle/,
  );
  assert.throws(
    () => validateConceptPolicy({ ...policy, bindings: [{ schemaVersion: 2 }] }),
    /version/,
  );
});
