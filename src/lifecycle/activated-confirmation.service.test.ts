import assert from 'node:assert/strict';
import test from 'node:test';
import { activationFixture } from '../configuration/activation.fixture.js';
import { snapshot } from '../configuration/configuration.fixture.js';
import { digest, jsonText } from '../filesystem/filesystem.service.js';
import { applyPlan, resumeMigration } from '../migration/migration.service.js';
import { confirmationAt } from './confirmation.fixture.js';
import { planExecutionPacket } from './packet-planning.service.js';
import { readExecutionPacket } from './packet-reading.service.js';
import { resolvePlanConfirmation } from './plan-confirmation.service.js';
import { planSliceTransition } from './slice-transition.service.js';
import { planVibeCheckpoint } from './vibe-checkpoint.service.js';

function activatedProposal(t: test.TestContext) {
  const host = activationFixture(t);
  const { root, read, local } = host;
  const ops = '.stavel-config/ops.json';
  const config = JSON.parse(read(ops));
  config.workflow.review = { design: host.policy.design, allowTaskException: false };
  local(ops, jsonText(config));
  host.authorize();
  applyPlan(host.plan());
  assert.equal(host.status().effective, true);

  const prior = process.env.STAVEL_REVIEW_REQUESTER;
  process.env.STAVEL_REVIEW_REQUESTER = 'owner';
  t.after(() => {
    if (prior === undefined) delete process.env.STAVEL_REVIEW_REQUESTER;
    else process.env.STAVEL_REVIEW_REQUESTER = prior;
  });
  const consent = confirmationAt(t, root, local);
  const input = consent.revision(1);
  const { alignment, proposal } = input;
  const review = { kind: 'accepted-design' as const, source: 'docs/approval.md' };
  local(review.source, 'Reviewed streaming headers and empty output.\n');
  const preview = () =>
    planExecutionPacket({
      root,
      alignment,
      packetId: 'csv',
      proposalRef: proposal.proposal,
      ownerPath: 'docs/exports',
      owner: proposal.owner,
      title: 'Retain headers',
      designs: [proposal.design],
      review,
      slices: [
        {
          id: 'header',
          title: 'Schema',
          objective: 'Implement header',
          endpoint: 'Headers emitted',
          checks: ['Empty file'],
        },
      ],
    }).plan!;
  assert.throws(preview, (error: Error) => {
    const subject = /subject ([a-f0-9]{64})/.exec(error.message)?.[1];
    if (!subject) return false;
    host.grants.push({
      ...review,
      subject,
      id: 'design1',
      rule: 'design-review',
      stage: 'DESIGN',
      requester: 'owner',
      grantor: 'external',
      sha256: digest(read(review.source)),
      policy: digest(jsonText(host.policy)),
      from: '2025-01-01T00:00:00Z',
      until: '2099-01-01T00:00:00Z',
      revoked: false,
    });
    return true;
  });
  host.save();
  const packet = preview();
  const manifestFile = packet.operations.find((o) => o.path.endsWith('packet.manifest.json'))!.path;
  proposal.packetManifest = manifestFile;
  applyPlan(planVibeCheckpoint(input));
  applyPlan(packet);
  consent.register(proposal);
  const start = () =>
    planSliceTransition({
      root,
      alignment,
      manifestFile,
      sliceId: 'header',
      status: 'in-progress',
    });
  return { root, host, consent, manifestFile, start };
}

test('activated VIBE packet requires live confirmation and execution consent on direct and resumed work', (t) => {
  const { root, host, consent, manifestFile, start } = activatedProposal(t);
  const current = () =>
    resolvePlanConfirmation({
      ...consent.select,
      paths: ['src/exports/download.ts'],
      surfaces: ['service-api'],
    });
  assert.equal(current().state, 'required');
  const valid = { expiresAt: '2099-01-01T00:00:00.000Z' };
  const approval = consent.grant('plan-confirmation', valid);
  assert.equal(current().execution, 'unverified');
  assert.throws(start, /execution paused/);
  consent.grant('execution', valid);
  const direct = current();
  assert.equal(direct.state, 'confirmed');
  assert.equal(direct.execution, 'verified');
  assert.equal(resolvePlanConfirmation({ root }).subject, direct.subject);

  const transition = start();
  assert.throws(() => applyPlan(transition, { failAfterOperations: 1 }), /injected/);
  const recovery = { root, journal: '.stavel/journals/' + transition.id + '.json' };
  approval.revoked = true;
  consent.save();
  const before = snapshot(root);
  assert.equal(host.status().effective, true);
  const resumed = resolvePlanConfirmation({ root });
  assert.equal(resumed.state, 'required');
  assert.equal(resumed.execution, 'unverified');
  assert.match(resumed.reason ?? '', /Revoked/);
  assert.throws(() => resumeMigration(recovery), /execution paused/);
  assert.deepEqual(snapshot(root), before);
  consent.grant('plan-confirmation', valid);
  resumeMigration(recovery);
  assert.equal(readExecutionPacket(root, manifestFile).states[0].status, 'in-progress');
});
