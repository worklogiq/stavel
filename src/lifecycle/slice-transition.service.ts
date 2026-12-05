import { mutationPlan } from '../effects/effects.service.js';
import { Refused, fileBytes } from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import type { SliceTransitionOptions } from './lifecycle.types.js';

import { executionSources } from './execution-evidence.service.js';
import { validateExecution } from './execution-validation.service.js';
import type { SliceExecution } from './lifecycle.types.js';
import { readExecutionPacket } from './packet-reading.service.js';
import { executionBlock, refreshTracker } from './packet-rendering.service.js';

export function planSliceTransition(options: SliceTransitionOptions): MigrationPlan {
  const packet = readExecutionPacket(options.root, options.manifestFile),
    slice = packet.manifest.slices.find((item) => item.id === options.sliceId),
    before = packet.states.find((item) => item.sliceId === options.sliceId);
  if (!slice || !before) throw new Refused('unknown slice');
  if (
    before.status === 'planned' &&
    options.status === 'in-progress' &&
    !packet.ready.includes(before.sliceId)
  )
    throw new Refused('slice prerequisites are not complete');
  const transitions: Record<string, string[]> = {
    planned: ['planned', 'in-progress', 'cancelled'],
    'in-progress': ['in-progress', 'complete', 'cancelled'],
    complete: ['complete'],
    cancelled: ['cancelled'],
  };
  if (!transitions[before.status].includes(options.status))
    throw new Refused(
      'invalid execution transition; reopening requires a new explicit packet/amendment',
    );
  const checks = options.checks?.map((check) => ({
    ...check,
    description:
      before.checks.find((existing) => existing.id === check.id)?.description ?? check.description,
  }));
  if (
    checks &&
    before.checks.some(
      (existing) =>
        existing.required && !checks.some((check) => check.id === existing.id && check.required),
    )
  )
    throw new Refused(
      'required verification checks cannot be omitted or downgraded by ' +
        'an execution transition; resolve an explicit design amendment',
    );
  const next: SliceExecution = {
    ...before,
    status: options.status,
    evidence: options.evidence ?? before.evidence,
    checks: checks ?? before.checks,
    ...(options.review ? { review: options.review } : {}),
    ...(options.result ? { result: options.result } : {}),
  };
  validateExecution(next, packet.manifest.id, slice.id);
  const sourceHashes = executionSources(packet.root, next);
  const generated = new Set([
    options.manifestFile,
    packet.manifest.macro,
    ...(packet.manifest.plan ? [packet.manifest.plan] : []),
    ...packet.manifest.slices.map((item) => item.path),
  ]);
  if (Object.keys(sourceHashes).some((source) => generated.has(source)))
    throw new Refused(
      'execution evidence must be a durable result record, not mutable ' +
        'generated execution state',
    );
  Object.assign(packet.inputs, sourceHashes);
  if (next.status === 'complete') next.sourceHashes = sourceHashes;
  const text = fileBytes(packet.root, slice.path)!
    .toString('utf8')
    .replace(/<!-- stavel:execution\s*\n[\s\S]*?\n-->/, executionBlock(next));
  const states = packet.states.map((state) => (state.sliceId === next.sliceId ? next : state));
  const macro = refreshTracker(
    fileBytes(packet.root, packet.manifest.macro)!.toString('utf8'),
    packet.manifest,
    states,
    options.owner ?? 'repository-maintainer',
  );
  return mutationPlan({
    root: packet.root,
    alignment: options.alignment,
    inputs: packet.inputs,
    changes: [
      {
        path: slice.path,
        content: text,
        reason: 'canonical execution transition with actual evidence',
      },
      {
        path: packet.manifest.macro,
        content: macro,
        reason: 'refresh derived tracker while preserving owned surrounding context',
      },
    ],
  });
}
