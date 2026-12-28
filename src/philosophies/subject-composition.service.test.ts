import test from 'node:test';
import assert from 'node:assert/strict';
import { applyPlan } from '../migration/migration.service.js';
import { pins } from './subject-pins.fixture.js';
import { planPhilosophyPack } from './philosophy-planning.service.js';
import { requiredPhilosophyPlan } from './philosophy-planning.fixture.js';
import { readPhilosophyLock } from './philosophy-lock.service.js';
import { inspectPhilosophyStatus } from './philosophy-status.service.js';

test('a retained link resolves against the selected target and cannot borrow the upstream heading', (t) => {
  const { root, options, target, other, text, write, read, publish } = pins(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(options())));
  const original = read(other);
  write('names.md', '# Names\n\n## New\nNew organization.\n');
  write('tests.md', text + '\nSee [upstream](names.md#new).\n');
  publish('2.0.0');
  assert.throws(() => planPhilosophyPack(options('update')), /link|heading|fragment/i);
  write('tests.md', text + '\nAdditional cases.\n');
  publish('2.0.1');
  const plan = requiredPhilosophyPlan(planPhilosophyPack(options('update')));
  applyPlan(plan);
  assert.ok(read(target).includes('naming.md#names'));
  assert.equal(read(other), original);
  assert.equal(inspectPhilosophyStatus({ root }).state, 'intact');
});

test('renames require an explicit one-to-one mapping and reviewed bytes at the same target', (t) => {
  const { root, options, manifest, other, publish, read, target } = pins(t);
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(options())));
  const unchanged = read(target);
  manifest.documents[1].id = 'conventions';
  manifest.selectionProfiles![0].include = ['conventions'];
  manifest.guidance!.changes.push({
    id: 'name-change',
    route: 'pack',
    subject: 'conventions',
    renamedFrom: 'names',
    summary: 'Naming is now conventions.',
  });
  publish('2.0.0');
  const request = options('update');
  request.only = 'naming';
  request.selections = [{ id: 'conventions', target: other }];
  assert.throws(() => planPhilosophyPack(request), /rename/);
  request.renames = { names: 'conventions' };
  const first = planPhilosophyPack(request);
  assert.ok(first.state === 'review-required');
  request.semanticReviews = first.proposals.map((p) => ({
    id: p.id,
    target: p.target,
    sha256: p.reviewSha256,
    source: 'user:fixture',
  }));
  applyPlan(requiredPhilosophyPlan(planPhilosophyPack(request)));
  assert.equal(read(target), unchanged);
  assert.equal(
    readPhilosophyLock(root).packs[0].selections.find((s) => s.target === other)?.id,
    'conventions',
  );
  assert.equal(requiredPhilosophyPlan(planPhilosophyPack(request)).operations.length, 0);
  assert.equal(inspectPhilosophyStatus({ root }).state, 'intact');
});
