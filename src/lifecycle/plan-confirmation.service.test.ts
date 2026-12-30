import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { copiedSource } from '../configuration/configuration.fixture.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { snapshot } from '../configuration/configuration.fixture.js';
import { resolvePlanConfirmation as resolve } from './plan-confirmation.service.js';
import { confirmationFixture } from './confirmation.fixture.js';
import { planVibeCheckpoint } from './vibe-checkpoint.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { resolveEngineeringContext } from '../inspection/engineering-context.service.js';
import { checkRepository } from '../checking/checking.service.js';

test('temporary path aliases never relax the exact repository binding of a confirmation', (t) => {
  const parent = fs.realpathSync.native(os.tmpdir());
  const alias = parent === parent.toUpperCase() ? parent.toLowerCase() : parent.toUpperCase();
  if (fs.existsSync(alias) && fs.realpathSync.native(alias) === parent)
    t.mock.method(os, 'tmpdir', () => alias);
  const { root, append, grant, inspect, select, a, save } = confirmationFixture(t);
  append();
  grant();
  assert.equal(a.repository, fs.realpathSync.native(root));
  assert.equal(inspect().state, 'confirmed');
  const changed = path.join(path.dirname(root), 'TARGET');
  if (fs.existsSync(changed) && fs.realpathSync.native(changed) === root)
    assert.equal(resolve({ ...select, root: changed }).state, 'confirmed');
  a.repository = changed;
  save();
  assert.equal(inspect().state, 'unverifiable');
});

test('p1 corrected to p2 preserves history, checks the owner revision and never promotes prior approval', (t) => {
  const { root, read, append, grant, inspect, revision, write, checkpoint, a, save } =
    confirmationFixture(t);
  append();
  const p1 = read();
  assert.equal(inspect().state, 'required');
  grant();
  assert.equal(inspect().state, 'confirmed');
  const input = revision(2);
  assert.throws(() => planVibeCheckpoint({ ...input, expectedDigest: 'a'.repeat(64) }), /Stale/);
  assert.throws(
    () => planVibeCheckpoint({ ...input, proposal: { ...input.proposal, owner: 'another' } }),
    /origin/,
  );
  const preview = planVibeCheckpoint(input);
  write(checkpoint, p1 + 'Other edit\n');
  assert.throws(() => applyPlan(preview), /changed|stale/);
  write(checkpoint, p1);
  append();
  const p2 = read();
  assert.ok(p2.startsWith(p1));
  assert.equal(inspect().state, 'stale');
  grant();
  assert.equal(inspect().state, 'confirmed');
  for (const edit of [
    p2.replaceAll('Only downloads', 'Also streams'),
    p2.replaceAll('"origin": "vibe",', ''),
  ]) {
    write(checkpoint, edit);
    assert.equal(inspect().state, 'stale');
  }
  write(checkpoint, p2);
  a.records.shift();
  save();
  assert.equal(inspect().state, 'unverifiable');
  assert(!fs.existsSync(root + '/src'));
});

test('decision:42 passes only consent on direct, resumed VIBE and unattended checks', async (t) => {
  const { root, append, inspect, grant, select, store, a, save } = confirmationFixture(t);
  append();
  append();
  const before = snapshot(root);
  const view = (mode: string) => resolveEngineeringContext({ root, stage: 'execute', mode });
  assert.equal(view('VIBE').confirmation.state, 'required');
  assert.throws(() => resolve({ ...select, confirmed: true } as never));
  grant();
  assert.equal(inspect().source, 'decision:42');
  const direct = view('EXECUTE STRICT');
  assert.equal(direct.workState, 'disabled');
  assert.equal(direct.confirmation.state, 'confirmed');
  assert.equal(direct.confirmation.execution, 'unverified');
  assert.equal(direct.gate.result, 'blocked');
  const checked = await checkRepository({
    root,
    context: { stage: 'execute', proposalRef: select.proposalRef },
  });
  assert.deepEqual(checked.context?.confirmation, direct.confirmation);
  assert.equal(checked.ok, false);
  assert.equal(direct.authorized, false);
  assert.deepEqual(view('VIBE').confirmation, direct.confirmation);
  grant('execution');
  assert.equal(view('execute').confirmation.execution, 'verified');
  fs.unlinkSync(store);
  assert.equal(view('execute').confirmation.state, 'unverifiable');
  save();
  a.decisions[0].revoked = true;
  save();
  assert.equal(view('execute').confirmation.state, 'required');
  assert.deepEqual(snapshot(root), before);
});

test('a new unregistered owner revision prevents reuse even if earlier approved section remains unchanged', (t) => {
  const { root, append, grant, revision, inspect, write } = confirmationFixture(t);
  append();
  grant();
  grant('execution');
  const pending = planVibeCheckpoint(revision(2));
  applyPlan(pending);
  assert.equal(inspect().state, 'stale');
  assert.equal(resolveEngineeringContext({ root, stage: 'execute' }).gate.result, 'blocked');
  write('docs/unrelated.md', 'Editorial correction.');
  assert.equal(inspect().execution, 'unverified');
});

test('current issuer, validity, denial and decision type cannot be replaced by exception or editable proof', (t) => {
  const { root, append, grant, inspect, write, a, save } = confirmationFixture(t);
  append();
  const row = grant('plan-confirmation', { issuer: 'delegate' });
  assert.equal(inspect().state, 'required');
  a.delegates = ['delegate'];
  save();
  assert.equal(inspect().state, 'stale');
  grant('plan-confirmation', { issuer: 'delegate' });
  assert.equal(inspect().state, 'confirmed');
  grant('plan-confirmation', { result: 'denied' });
  assert.equal(inspect().state, 'required');
  a.decisions = [];
  const expired = grant();
  expired.expiresAt = new Date(Date.now() - 100).toISOString();
  save();
  assert.equal(inspect().state, 'required');
  a.decisions = [{ ...row, type: 'task-exception' as never }];
  save();
  assert.equal(inspect().state, 'unverifiable');
  a.decisions = [];
  save();
  write('consent.json', JSON.stringify(a));
  process.env.STAVEL_CONFIRMATION_AUTHORITY = root + '/consent.json';
  assert.equal(inspect().state, 'unverifiable');
});

test('p3 worker scope expansion requires p4 including changed design, criteria and requester history', (t) => {
  const { append, grant, select, inspect, write } = confirmationFixture(t);
  append();
  append();
  append();
  grant();
  grant('execution');
  const changes = { ...select, paths: ['src/worker/service.ts'], surfaces: ['persistence'] };
  assert.equal(resolve(changes).state, 'stale');
  assert.equal(resolve({ ...select, scope: 'private' }).state, 'stale');
  write('docs/design.md', 'Enqueue opaque handles and enforce retention.\n');
  write('docs/acceptance.md', 'Exercise isolation, revocation and rollback.\n');
  assert.equal(inspect().state, 'stale');
  append(true);
  assert.equal(resolve(changes).state, 'stale');
  grant();
  assert.equal(resolve(changes).state, 'confirmed');
  assert.equal(resolve(changes).execution, 'unverified');
  grant('execution');
  assert.equal(resolve(changes).execution, 'verified');
});

test('replay checks the selected distribution and invalidates consent on a framework policy edit', (t) => {
  const { root, directory, write, append, grant } = confirmationFixture(t);
  const ref = 'docs/internal/philosophies/architecture.philosophy.md';
  const config = JSON.parse(fs.readFileSync(path.join(root, 'stavel.config.json'), 'utf8'));
  config.philosophies = {
    packs: [],
    concepts: {
      schemaVersion: 1,
      bindings: [
        {
          id: 'answers.architecture',
          concept: 'architecture',
          role: 'subject',
          scope: 'repository',
          relation: 'bind',
          source: { kind: 'framework', ref },
        },
      ],
    },
  };
  write('stavel.config.json', JSON.stringify(config));
  append();
  grant();
  grant('execution');
  const sourceRoot = copiedSource(directory);
  fs.writeFileSync(path.join(sourceRoot, 'VERSION'), locateDistribution().version);
  const before = resolveEngineeringContext({ root, stage: 'execute', sourceRoot });
  assert.equal(before.confirmation.state, 'confirmed');
  fs.appendFileSync(path.join(sourceRoot, ref), '\nRequired change\n');
  const after = resolveEngineeringContext({ root, stage: 'execute', sourceRoot });
  assert.notEqual(after.scopes[0].inputsDigest, before.scopes[0].inputsDigest);
  assert.notEqual(after.confirmation.subject, before.confirmation.subject);
  assert.equal(after.confirmation.execution, 'unverified');
  assert.equal(after.gate.result, 'blocked');
  assert.deepEqual(resolve({ root, sourceRoot }), after.confirmation);
});
test('only protected independent direct lineage dispenses with VIBE confirmation', (t) => {
  const { revision, register, grant, inspect, write } = confirmationFixture(t);
  const p = revision(1).proposal;
  write('docs/plan.md', 'Preserve streaming. Verify regressions.\n');
  register({ ...p, origin: 'direct', confirmationPolicy: 'independent', plan: 'docs/plan.md' });
  assert.equal(inspect().state, 'not-required');
  assert.equal(inspect().execution, 'unverified');
  grant('execution');
  assert.equal(inspect().execution, 'verified');
});

test('reviewed execution alias restores the same protected intent as direct execution', (t) => {
  const { root, append, grant, write } = confirmationFixture(t);
  const stage = 'prompts-v2:5:execution';
  const decision = write('legacy.md', 'Use ' + stage + ' as execute.');
  write(
    'stavel.config.json',
    JSON.stringify({
      schemaVersion: 1,
      workflow: {
        work: { participation: 'disabled' },
        context: {
          schemaVersion: 1,
          mode: 'warn',
          legacyStages: [
            {
              source: 'prompts',
              version: 2,
              phase: 5,
              label: 'execution',
              stage: 'execute',
              decision,
            },
          ],
        },
      },
    }),
  );
  append();
  grant();
  grant('execution');
  const direct = resolveEngineeringContext({ root, stage: 'execute' }).confirmation;
  assert.equal(direct.execution, 'verified');
  assert.deepEqual(resolveEngineeringContext({ root, stage }).confirmation, direct);
  write('legacy.md', 'superseded');
  assert.throws(() => resolveEngineeringContext({ root, stage }));
});

test('review-only storage does not revoke consent, but a substantive decision edit does', (t) => {
  const { root, write, append, grant, inspect } = confirmationFixture(t);
  fs.unlinkSync(path.join(root, 'stavel.config.json'));
  const entry = '.stavel-config/stavel.config.json';
  const topics = { workflow: 'workflow.json' };
  write(entry, JSON.stringify({ schemaVersion: 1, topics }));
  write(
    '.stavel-config/workflow.json',
    JSON.stringify({ schemaVersion: 1, workflow: { work: { participation: 'disabled' } } }),
  );
  append();
  grant();
  grant('execution');
  const prior = inspect();
  assert.equal(prior.execution, 'verified');
  const decisions = { schemaVersion: 2, decisions: [], reviewRef: 'reviews.json' };
  write('.stavel-config/choices.json', JSON.stringify(decisions));
  write(
    entry,
    JSON.stringify({ schemaVersion: 1, topics: { ...topics, decisions: 'choices.json' } }),
  );
  write('.stavel-config/reviews.json', JSON.stringify({ schemaVersion: 1, changeReviews: [] }));
  assert.deepEqual(inspect(), prior);
  write(
    '.stavel-config/choices.json',
    JSON.stringify({
      ...decisions,
      decisions: [
        {
          scope: 'repository',
          id: 'project.intent',
          value: 'Expanded',
          source: 'owner',
          status: 'accepted',
        },
      ],
    }),
  );
  assert.notEqual(inspect().execution, 'verified');
});
