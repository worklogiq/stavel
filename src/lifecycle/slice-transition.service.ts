import { requireDesignReview } from './review-policy.service.js';
import { guardPacketConsent } from './packet-consent.service.js';
import { guardOrdinaryMutation } from '../work/selection-guards.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import { Refused, fileBytes } from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import type { MutationChange } from '../effects/effects.types.js';
import type { SliceTransitionOptions } from './lifecycle.types.js';

import { executionSources, executionSourceInputs } from './execution-evidence.service.js';
import { evidenceLocator, prepareSourceReference } from './source-reference.service.js';
import { validateExecution } from './execution-validation.service.js';
import type { SliceExecution } from './lifecycle.types.js';
import { readExecutionPacket } from './packet-reading.service.js';
import { executionBlock, refreshTracker } from './packet-rendering.service.js';

export function planSliceTransition(options: SliceTransitionOptions): MigrationPlan {
  const packet = readExecutionPacket(options.root, options.manifestFile),
    slice = packet.manifest.slices.find((item) => item.id === options.sliceId),
    before = packet.states.find((item) => item.sliceId === options.sliceId);
  requireDesignReview(packet.designReview);
  if (!slice || !before) throw new Refused('unknown slice');
  if (options.status === 'in-progress' || options.status === 'complete')
    guardPacketConsent(
      packet.root,
      options.manifestFile,
      packet.manifest,
      undefined,
      options.sourceRoot,
    );
  guardOrdinaryMutation(packet.root, [{ path: slice.path }]);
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
  if (
    Object.keys(sourceHashes).some((source) => {
      if (next.schemaVersion === 1) return generated.has(source);
      const location = evidenceLocator(source);
      return generated.has(location.path) && !location.section;
    })
  )
    throw new Refused(
      'execution evidence must be a durable result record, not mutable ' +
        'generated execution state',
    );
  const retained: MutationChange[] = [];
  if (next.status === 'complete') {
    next.sourceHashes = sourceHashes;
    if (next.schemaVersion === 2) {
      const references = { ...next.sourceReferences };
      for (const source of Object.keys(sourceHashes)) {
        if (references[source]) continue;
        const prepared = prepareSourceReference(packet.root, source);
        references[source] = prepared.reference;
        Object.assign(packet.inputs, prepared.inputs);
        retained.push(...prepared.changes);
      }
      next.sourceReferences = references;
    }
  }
  if (next.schemaVersion === 1) Object.assign(packet.inputs, sourceHashes);
  else if (next.status !== 'complete')
    Object.assign(packet.inputs, executionSourceInputs(packet.root, next));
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
    ...(packet.sourceReferences.length || next.sourceReferences
      ? {
          sourceReferences: [
            ...packet.sourceReferences,
            ...Object.values(next.sourceReferences ?? {}),
          ],
        }
      : {}),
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
      ...new Map(retained.map((change) => [change.path, change])).values(),
    ],
  });
}
