import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { applyPlan } from '../migration/migration.service.js';
import { philosophyOwnership } from './philosophy-ownership.service.js';
import {
  philosophyPlanningFixture,
  requiredPhilosophyPlan,
} from './philosophy-planning.fixture.js';
import { planPhilosophyPack } from './philosophy-planning.service.js';
import { PhilosophyReviewRequired } from './philosophy-review.service.js';

test('pack ownership excludes exact managed source and target paths, without claiming authored surroundings', (t) => {
  const fixture = philosophyPlanningFixture(t);
  assert.equal(philosophyOwnership(fixture.root).hasPacks, false);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(fixture.options())));
  const owned = philosophyOwnership(fixture.root);
  assert.equal(owned.hasPacks, true);
  assert.deepEqual([...owned.targets], [fixture.target]);
  assert.ok(owned.paths.has('.stavel-config/philosophies.lock.json'));
  assert.ok(owned.paths.has(fixture.target));
  assert.ok([...owned.paths].some((name) => name.endsWith('/support.md')));
  assert.ok([...owned.paths].some((name) => name.endsWith('/philosophy-pack.json')));
  assert.equal(owned.paths.has('docs/internal/philosophies/local.philosophy.md'), false);
  fs.writeFileSync(path.join(fixture.root, '.stavel-config/philosophies.lock.json'), '{}');
  assert.throws(() => philosophyOwnership(fixture.root), /schema|lock/);
});

test('compound review error retains a separate concrete proposal snapshot', () => {
  const proposals = [
    {
      id: 'testing',
      target: 'testing.md',
      beforeHash: null,
      afterHash: 'a'.repeat(64),
      reviewSha256: 'b'.repeat(64),
      content: '# Policy\n',
      reason: 'existing-unmanaged-policy',
    },
  ];
  const error = new PhilosophyReviewRequired(proposals);
  proposals[0].content = 'changed';
  assert.equal(error.proposals[0].content, '# Policy\n');
  assert.match(error.message, /concrete proposals/);
});
