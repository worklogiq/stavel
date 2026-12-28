import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type test from 'node:test';
import { planExecutionPacket } from '../lifecycle/packet-planning.service.js';
import { readExecutionPacket } from '../lifecycle/packet-reading.service.js';
import { planSliceTransition } from '../lifecycle/slice-transition.service.js';
import { applyPlan } from '../migration/migration.service.js';
import type { FrameworkConfig } from '../framework.types.js';
import type { WorkItem, WorkOptions } from './work.types.js';

export function reviewFixture(t: test.TestContext, packet = true) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'stavel-work-review-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (name: string, content: string | Buffer) => {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), content);
  };
  const config = JSON.parse(
    fs.readFileSync('config/default.profile.json', 'utf8'),
  ) as FrameworkConfig;
  // Historical JSON trackers explicitly name typed packet documents.
  config.documentation!.naming = { shape: 'typed', identifierCase: 'kebab' };
  assert.equal(config.workflow?.stories, undefined);
  config.documentation!.owners = [
    { id: 'architecture', role: 'grouping', path: 'docs/internal/architecture' },
  ];
  write('stavel.config.json', JSON.stringify(config));
  write('design.md', '# Selected design\n\nValidate before effects.\n');
  const alignment = { confirmed: true, instruction: 'user:fixture:work-review' };
  const options: WorkOptions = {
    target: root,
    backend: 'markdown',
    roots: ['docs/internal'],
    owners: [{ id: 'architecture', role: 'grouping', path: 'docs/internal/architecture' }],
  };
  let planFile = '',
    manifestFile = '';
  if (packet) {
    const prepared = planExecutionPacket({
      root,
      sourceRoot: process.cwd(),
      packetId: 'proof',
      ownerPath: 'docs/internal/architecture',
      owner: 'Maintainer',
      title: 'Validate first',
      config,
      alignment,
      designs: ['design.md'],
      slices: [
        {
          id: 'one',
          title: 'Reject invalid values',
          objective: 'Validate before effects.',
          endpoint: 'Rejected batches cause no writes.',
          checks: ['Fixture integrity assertions pass.'],
        },
      ],
    });
    assert.equal(prepared.state, 'preview');
    applyPlan(prepared.plan!);
    planFile = prepared.manifest!.plan!;
    manifestFile = `${path.posix.dirname(planFile)}/packet.manifest.json`;
  }
  const item: WorkItem = {
    workType: 'task',
    outcome: 'Validate inputs before effects',
    source: 'request:fixture',
    acceptance: ['Invalid inputs cause no writes'],
    id: 'ONE',
    title: 'One initiative',
    status: 'active',
    phase: 'implementation',
    mode: 'EXECUTE',
    implementationStatus: 'not-started',
    record: 'one.recon.md',
    nextAction: 'Execute the planned slice.',
    blockers: [],
    history: [],
  };
  const registry = 'docs/internal/work-index.json',
    status = 'docs/internal/architecture/architecture.status.json';
  const historical = 'docs/internal/architecture/old.recon.md';
  const seedLegacy = (current: WorkItem, closed = true) => {
    write(
      registry,
      JSON.stringify({
        schemaVersion: 2,
        capabilities: [{ id: 'architecture', statusFile: 'architecture/architecture.status.json' }],
      }),
    );
    write(historical, '# Retained historical result\n');
    write(
      status,
      JSON.stringify({
        schemaVersion: 2,
        capabilityId: 'architecture',
        title: 'Architecture',
        owner: 'Maintainer',
        updated: '2026-12-06',
        items: [
          current,
          ...(closed
            ? [
                {
                  ...item,
                  id: 'OLD-1',
                  status: 'completed',
                  phase: 'closed',
                  record: 'old.recon.md',
                  history: [
                    { operation: 'old-closure', failedCheck: 'original failure remains visible' },
                  ],
                },
              ]
            : []),
        ],
      }),
    );
  };
  const finishPacket = (result: 'complete' | 'cancelled') => {
    if (result === 'cancelled') {
      applyPlan(
        planSliceTransition({
          root,
          manifestFile,
          sliceId: 'one',
          status: 'cancelled',
          alignment,
          result: 'Owner cancelled scope.',
        }),
      );
      return;
    }
    applyPlan(
      planSliceTransition({ root, manifestFile, sliceId: 'one', status: 'in-progress', alignment }),
    );
    const current = readExecutionPacket(root, manifestFile),
      slice = current.manifest.slices[0].path;
    fs.appendFileSync(
      path.join(root, slice),
      '\n<!-- stavel:evidence result -->\n' +
        'Fixture integrity assertions passed.\n<!-- /stavel:evidence result -->\n',
    );
    const evidence = `${slice}#stavel-evidence=result`;
    applyPlan(
      planSliceTransition({
        root,
        manifestFile,
        sliceId: 'one',
        status: 'complete',
        alignment,
        evidence: [evidence],
        checks: current.states[0].checks.map((check) => ({
          ...check,
          state: 'passed' as const,
          evidence,
        })),
        review: { state: 'passed', source: evidence },
        result: 'Bounded fixture integrity verified.',
      }),
    );
  };
  return {
    root,
    write,
    config,
    alignment,
    options,
    planFile,
    manifestFile,
    item,
    registry,
    status,
    historical,
    seedLegacy,
    finishPacket,
  };
}
