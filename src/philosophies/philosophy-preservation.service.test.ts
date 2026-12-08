import assert from 'node:assert/strict';
import test from 'node:test';
import { mutationPlan } from '../effects/effects.service.js';
import { applyPlan } from '../migration/migration.service.js';
import {
  philosophyPlanningFixture,
  requiredPhilosophyPlan,
} from './philosophy-planning.fixture.js';
import { planPhilosophyPack } from './philosophy-planning.service.js';
import { assertPhilosophyPlanPreservation } from './philosophy-preservation.service.js';

test('augmentation retains every sealed new pack operation while allowing unrelated initialization', (t) => {
  const f = philosophyPlanningFixture(t);
  const before = requiredPhilosophyPlan(planPhilosophyPack(f.options()));
  const after = structuredClone(before);
  after.operations.push(
    ...mutationPlan({
      root: f.root,
      alignment: before.alignment,
      changes: [{ path: 'host.txt', content: 'Host-owned initialization\n', reason: 'host' }],
    }).operations,
  );
  assert.doesNotThrow(() => assertPhilosophyPlanPreservation(before, after));
  const target = after.operations.find((operation) => operation.path === f.target)!;
  target.content = Buffer.from('# Overwritten by unrelated generation\n').toString('base64');
  assert.throws(() => assertPhilosophyPlanPreservation(before, after), /pack-owned/);
  const missing = structuredClone(before);
  missing.operations = missing.operations.filter((operation) => operation.path !== f.target);
  assert.throws(() => assertPhilosophyPlanPreservation(before, missing), /pack-owned/);
});

test('augmentation protects existing locked destinations, portable case aliases and move sources', (t) => {
  const f = philosophyPlanningFixture(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(f.options())));
  const alignment = f.options().alignment;
  const before = mutationPlan({ root: f.root, alignment, changes: [] });
  const replacement = mutationPlan({
    root: f.root,
    alignment,
    changes: [{ path: f.target, content: '# Generic replacement\n', reason: 'generic' }],
  });
  assert.throws(() => assertPhilosophyPlanPreservation(before, replacement), /pack-owned/);
  const alias = structuredClone(replacement);
  alias.operations[0].path = f.target.toUpperCase();
  assert.throws(() => assertPhilosophyPlanPreservation(before, alias), /pack-owned/);
  const move = structuredClone(replacement);
  move.operations[0] = {
    ...move.operations[0],
    kind: 'move',
    from: f.target,
    path: 'elsewhere.md',
  };
  assert.throws(() => assertPhilosophyPlanPreservation(before, move), /pack-owned/);
});
