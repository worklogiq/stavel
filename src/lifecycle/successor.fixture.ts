import fs from 'node:fs';
import path from 'node:path';
import { applyPlan } from '../migration/migration.service.js';
import { planExecutionPacket } from './packet-planning.service.js';
import { planPacketSuccessor } from './successor.service.js';
import type { SuccessorInput } from './successor.types.js';
import { planWorkUpdate } from '../work/update.service.js';
import { applyWorkPlan } from '../work/application.service.js';

export function successorInput(
  root: string,
  extra: SuccessorInput['candidate']['slices'] = [],
): SuccessorInput {
  const dir = 'docs/internal';
  fs.mkdirSync(path.join(root, dir), { recursive: true });
  fs.writeFileSync(path.join(root, 'approved.md'), '# Approved fixture plan\n');
  fs.writeFileSync(
    path.join(root, 'stavel.config.json'),
    JSON.stringify({
      schemaVersion: 1,
      workflow: { work: { backend: 'legacy-json', registryFile: 'docs/internal/work-index.json' } },
    }),
  );
  const candidate = {
    ownerPath: dir + '/z',
    packetId: 'next',
    title: 'Qualified selection',
    owner: 'fixture',
    designs: ['approved.md'],
    review: { kind: 'accepted-design' as const, source: 'approved.md' },
    alignment: { confirmed: true as const, instruction: 'fixture:reviewed-selection' },
    referenceMode: 'versioned' as const,
    retainSources: true,
    stories: false,
    substantial: true,
    slices: [
      {
        id: 'one',
        title: 'First',
        objective: 'Preserve evidence',
        endpoint: 'One active selection',
        checks: ['Prove recovery'],
      },
      ...extra,
    ],
  };
  const old = planExecutionPacket({
    ...candidate,
    packetId: 'old',
    root,
    config: { schemaVersion: 1 },
  });
  applyPlan(old.plan!);
  const write = (name: string, value: unknown) =>
    fs.writeFileSync(path.join(root, dir, name), JSON.stringify(value));
  write('work-index.json', {
    schemaVersion: 2,
    capabilities: [{ id: 'test', statusFile: 'a.status.json' }],
  });
  write('a.status.json', {
    schemaVersion: 2,
    capabilityId: 'test',
    title: 'Selection',
    owner: 'fixture',
    updated: '2026-12-26',
    items: [
      {
        id: 't1',
        title: 'First',
        workType: 'task',
        status: 'active',
        mode: 'EXECUTE',
        phase: 'implementation',
        implementationStatus: 'not-started',
        record: '../../approved.md',
        tracker: path.posix.relative(dir, old.manifest!.macro),
        nextAction: 'Review',
        blockers: [],
        history: [],
      },
    ],
  });
  return {
    candidate,
    itemId: 't1',
    capabilityId: 'test',
    predecessor: dir + '/z/execution/old/packet.manifest.json',
    source: 'approved.md',
    dispositions: [{ id: 'one', replacement: 'one' }],
  };
}
export function successorFixture(root: string) {
  const input = successorInput(root),
    preview = planPacketSuccessor(root, input);
  applyWorkPlan(
    planWorkUpdate(
      { target: root },
      {
        itemId: 't1',
        capabilityId: 'test',
        changes: {
          packetAuthorization: {
            digest: preview.successorSelection!.request,
            source: input.source,
          },
        },
      },
    ),
  );
  return planPacketSuccessor(root, input);
}
