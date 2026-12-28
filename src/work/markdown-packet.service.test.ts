import { digest } from '../filesystem/filesystem.service.js';
import { queryWork } from './query.service.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { planExecutionPacket } from '../lifecycle/packet-planning.service.js';
import { readExecutionPacket } from '../lifecycle/packet-reading.service.js';
import { planSliceTransition } from '../lifecycle/slice-transition.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { applyWorkPlan } from './application.service.js';
import { workOptionsForConfiguration } from './configuration.service.js';
import { planWorkCreate } from './creation.service.js';
import { planWorkUpdate } from './update.service.js';
import { readWork } from './reader.service.js';
import { parseMarkdownWork } from './markdown-record.service.js';
import type { FrameworkConfig } from '../framework.types.js';

test('native initiative derives actual packet2 slice progress and supports explicit coordination', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-native-packet-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const config = JSON.parse(
    fs.readFileSync('config/default.profile.json', 'utf8'),
  ) as FrameworkConfig;
  assert.equal(config.workflow?.stories, undefined);
  config.documentation!.owners = [
    { id: 'architecture', role: 'grouping', path: 'docs/internal/architecture' },
  ];
  fs.writeFileSync(path.join(root, 'stavel.config.json'), JSON.stringify(config));
  fs.writeFileSync(
    path.join(root, 'design.md'),
    '# Design\n\nValidate all values before effects.\n',
  );
  const alignment = { confirmed: true, instruction: 'user:fixture:native-packet' };
  const prepared = planExecutionPacket({
    root,
    packetId: 'batch',
    ownerPath: 'docs/internal/architecture',
    owner: 'Maintainer',
    title: 'Batch validation',
    config,
    designs: ['design.md'],
    alignment,
    slices: [
      {
        id: 'one',
        title: 'Validate first',
        objective: 'Reject invalid batch before writes.',
        endpoint: 'No effects from invalid input.',
        checks: ['Fixture transition evidence is verified.'],
      },
    ],
  });
  assert.equal(prepared.state, 'preview');
  applyPlan(prepared.plan!);
  const plan = prepared.manifest!.plan!,
    manifestFile = `${path.posix.dirname(plan)}/packet.manifest.json`;
  const work = workOptionsForConfiguration(root, config);
  applyWorkPlan(
    planWorkCreate(work, {
      capabilityId: 'architecture',
      recordFile: plan,
      statusFile: 'unused.json',
      title: 'Architecture',
      owner: 'Maintainer',
      item: {
        id: 'BATCH-1',
        workType: 'task',
        title: 'Batch validation',
        status: 'planned',
        phase: 'implementation',
        mode: 'EXECUTE',
        implementationStatus: 'not-started',
        record: path.posix.basename(plan),
        nextAction: 'Run ready slice.',
        blockers: [],
        history: [],
        packetFile: manifestFile,
      },
    }),
  );
  assert.equal(readWork(work).items[0].item.status, 'planned');
  assert.throws(
    () =>
      planWorkUpdate(work, {
        capabilityId: 'architecture',
        itemId: 'BATCH-1',
        changes: { status: 'completed' },
        closureEvidence: [`${path.posix.basename(plan)}#stavel-evidence=close`],
      }),
    /completion|all selected slices|direction|review/i,
  );
  const selection = { capabilityId: 'architecture', itemId: 'BATCH-1' };
  const verification = {
    result: 'passed',
    results: [{ name: 'replay', required: true, result: 'failed' }],
  };
  applyWorkPlan(planWorkUpdate(work, { ...selection, changes: { verification } }));
  const before = queryWork(work, selection).items[0]!;
  const direction = {
    ...selection,
    source: 'user:finish coordination',
    completion: 'user-directed' as const,
    changes: { status: 'completed' },
    expectedRevision: before.assessment.workRevision,
  };
  const frozen = fs.readFileSync(path.join(root, manifestFile));
  assert.throws(
    () =>
      planWorkUpdate(work, {
        ...direction,
        completion: 'reviewed',
        review: { criteria: [], philosophies: 'Inspected output', candidate: {} },
      }),
    /packet closure/,
  );
  const authority = process.env.STAVEL_REVIEW_AUTHORITY;
  try {
    process.env.STAVEL_REVIEW_AUTHORITY = path.join(root, 'no-protected-runner.json');
    assert.equal(readExecutionPacket(root, manifestFile).designReview.disposition, 'blocked');
    applyWorkPlan(planWorkUpdate(work, direction));
  } finally {
    if (authority === undefined) delete process.env.STAVEL_REVIEW_AUTHORITY;
    else process.env.STAVEL_REVIEW_AUTHORITY = authority;
  }
  const closed = queryWork(work, selection).items[0]!;
  assert.equal(closed.assessment.completion, 'user-directed');
  assert.match(closed.assessment.findings.join(' '), /replay failed/);
  assert.equal(closed.item.phase, 'closed');
  assert.equal(closed.item.implementationStatus, 'not-started');
  assert.equal(closed.item.completedSlices, 0);
  assert.deepEqual(fs.readFileSync(path.join(root, manifestFile)), frozen);
  applyWorkPlan(
    planWorkUpdate(work, {
      ...selection,
      changes: { status: 'active' },
      source: 'user:resume',
      reason: 'Resume the incomplete packet',
    }),
  );
  assert.throws(() => planWorkUpdate(work, direction), /stale/);
  applyPlan(
    planSliceTransition({ root, manifestFile, sliceId: 'one', status: 'in-progress', alignment }),
  );
  assert.equal(readWork(work).items[0].item.status, 'active');
  const packet = readExecutionPacket(root, manifestFile),
    slice = packet.manifest.slices[0].path;
  fs.appendFileSync(
    path.join(root, slice),
    '\n<!-- stavel:evidence result -->\nFixture transition assertions passed.\n<!-- /stavel:evidence result -->\n',
  );
  const evidence = `${slice}#stavel-evidence=result`;
  applyPlan(
    planSliceTransition({
      root,
      manifestFile,
      sliceId: 'one',
      status: 'complete',
      alignment,
      checks: packet.states[0].checks.map((check) => ({
        ...check,
        state: 'passed' as const,
        evidence,
      })),
      evidence: [evidence],
      review: { state: 'passed', source: evidence },
      result: 'Bounded fixture transition verified.',
    }),
  );
  let report = readWork(work);
  assert.equal(report.state, 'ready', report.issues.join('; '));
  assert.equal(report.items[0].item.completedSlices, 1);
  assert.equal(report.items[0].item.totalSlices, 1);
  assert.equal(report.items[0].item.phase, 'verification');
  assert.equal(report.items[0].item.status, 'active');
  const value = parseMarkdownWork(fs.readFileSync(path.join(root, plan), 'utf8'), plan)!.value;
  assert.equal(value.status, undefined);
  assert.equal(value.implementationStatus, undefined);
  fs.appendFileSync(
    path.join(root, plan),
    '\n<!-- stavel:evidence close -->\n' +
      'Acceptance and slice review verified in fixture.\n<!-- /stavel:evidence close -->\n',
  );
  assert.throws(
    () =>
      planWorkUpdate(work, {
        ...selection,
        completion: 'reviewed',
        source: 'user:review',
        changes: { status: 'completed' },
        expectedRevision: queryWork(work, selection).items[0].assessment.workRevision,
        review: {
          criteria: [],
          philosophies: 'Checked packet acceptance',
          candidate: { 'design.md': digest(fs.readFileSync(path.join(root, 'design.md'))) },
        },
      }),
    /replay failed/,
  );
  applyWorkPlan(
    planWorkUpdate(work, {
      capabilityId: 'architecture',
      itemId: 'BATCH-1',
      changes: { status: 'completed' },
      completion: 'user-directed',
      source: 'user:fixture',
      expectedRevision: queryWork(work, { itemId: 'BATCH-1' }).items[0].assessment.workRevision,
    }),
  );
  report = readWork(work);
  assert.equal(report.state, 'ready', report.issues.join('; '));
  assert.equal(report.items[0].item.status, 'completed');
  assert.match(queryWork(work, selection).items[0].assessment.findings.join(' '), /replay failed/);
});
