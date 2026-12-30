import test from 'node:test';
import assert from 'node:assert/strict';
import { snapshot } from '../configuration/configuration.fixture.js';
import { confirmationFixture } from './confirmation.fixture.js';
import { planExecutionPacket } from './packet-planning.service.js';
import { planSliceTransition } from './slice-transition.service.js';
import { readExecutionPacket } from './packet-reading.service.js';
import { planVibeCheckpoint } from './vibe-checkpoint.service.js';
import { applyPlan, resumeMigration, rollbackMigration } from '../migration/migration.service.js';

test('linked packets recheck both decisions at start, saved apply and recovery', (t) => {
  const { root, revision, register, grant, inspect, save, store } = confirmationFixture(t);
  const input = revision(1);
  const { proposal, design } = input.proposal;
  const { alignment } = input;
  const packet = planExecutionPacket({
    root,
    alignment,
    packetId: 'csv',
    proposalRef: proposal,
    ownerPath: 'docs/exports',
    owner: 'exports',
    title: 'Retain headers',
    designs: [design],
    config: { schemaVersion: 1 },
    slices: [
      {
        id: 'header',
        title: 'Schema',
        objective: 'Implement header',
        endpoint: 'Headers emitted',
        checks: ['Empty file'],
      },
    ],
  });
  const manifestFile = packet.plan!.operations.find((o) =>
    o.path.endsWith('packet.manifest.json'),
  )!.path;
  input.proposal.packetManifest = manifestFile;
  applyPlan(planVibeCheckpoint(input));
  applyPlan(packet.plan!);
  register(input.proposal);
  assert.equal(inspect().state, 'required');
  const start = () =>
    planSliceTransition({
      root,
      alignment,
      manifestFile,
      sliceId: 'header',
      status: 'in-progress',
    });
  const before = snapshot(root);
  assert.throws(start, /execution paused/);
  const approval = grant();
  assert.throws(start, /execution paused/);
  grant('execution');
  const preview = start();
  approval.revoked = true;
  save();
  assert.throws(() => applyPlan(preview), /execution paused/);
  assert.deepEqual(snapshot(root), before);
  approval.revoked = false;
  save();
  assert.throws(() => applyPlan(preview, { failAfterOperations: 1 }), /injected/);
  const options = { root, journal: '.stavel/journals/' + preview.id + '.json' };
  delete process.env.STAVEL_CONFIRMATION_AUTHORITY;
  assert.throws(() => resumeMigration(options), /execution paused/);
  assert.equal(readExecutionPacket(root, manifestFile).manifest.proposalRef, proposal);
  rollbackMigration(options);
  assert.equal(readExecutionPacket(root, manifestFile).states[0].status, 'planned');
  process.env.STAVEL_CONFIRMATION_AUTHORITY = store;
  assert.equal(inspect().state, 'confirmed');
});
