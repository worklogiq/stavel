import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveFrameworkEntrypoints } from './framework-entrypoints.service.js';

const defaults = {
  index: 'docs/internal/index.md',
  constitution: 'docs/internal/process/development-constitution.policy.md',
  profile: 'docs/internal/dev/project-profile.overview.md',
};

test('manual plain routing follows effective homes while declared manifest paths stay exact', () => {
  const config = {
    schemaVersion: 1,
    documentation: {
      roots: ['handbook'],
      naming: { shape: 'plain' as const, identifierCase: 'kebab' as const },
      kinds: ['policy', 'overview'],
      ownershipRoots: { process: 'handbook/governance', developerGuides: 'handbook/contributing' },
    },
  };
  assert.deepEqual(resolveFrameworkEntrypoints({ config, defaults }), {
    index: 'handbook/index.md',
    constitution: 'handbook/governance/development-constitution.md',
    profile: 'handbook/contributing/project-profile.md',
  });
  assert.deepEqual(resolveFrameworkEntrypoints({ config, defaults, declared: defaults }), defaults);
});

test('valid explicit instruction routes win manual fallback and unsafe declared paths refuse', () => {
  const config = { schemaVersion: 1 };
  const entries = resolveFrameworkEntrypoints({
    config,
    defaults,
    routes: [
      { target: 'team/charter.md', label: 'Constitution', valid: true },
      { target: 'not-available.md', label: 'Local conventions', valid: false },
    ],
  });
  assert.equal(entries.constitution, 'team/charter.md');
  assert.equal(entries.profile, defaults.profile);
  assert.throws(
    () => resolveFrameworkEntrypoints({ config, defaults, declared: { index: '../outside.md' } }),
    /relative|target/,
  );
});
