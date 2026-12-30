import assert from 'node:assert/strict';
import test from 'node:test';
import type { PlanOperation } from '../framework.types.js';
import { philosophyLockPath } from '../philosophies/philosophy-lock.service.js';
import { plannedAfter } from './snapshot.service.js';

test('ordinary snapshots retain lexical order and publish pack pins after the managed content', () => {
  const paths = ['tools/vendor/source.md', 'docs/testing.md', '.stavel-config/config.json'];
  const operation = (path: string): PlanOperation => ({
    id: path,
    path,
    kind: 'create',
    content: 'YQ==',
    beforeHash: null,
    afterHash: null,
    reason: 'ordering',
  });
  const sorted = [...paths].sort((a, b) => a.localeCompare(b, 'en'));
  const operations = paths.map(operation);
  assert.deepEqual(
    plannedAfter({ operations }).map((x) => x.path),
    sorted,
  );
  operations.unshift(operation(philosophyLockPath));
  assert.deepEqual(
    plannedAfter({ operations }).map((x) => x.path),
    [...sorted, philosophyLockPath],
  );
});
