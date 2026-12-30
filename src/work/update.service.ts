import { legacyProof } from './legacy-proof.service.js';
import { workEvent } from './transition.service.js';
import { guardReviewEffects } from '../lifecycle/review-effects.service.js';
import { guardAssociationInput, guardOrdinaryMutation } from './selection-guards.service.js';
import { Refused, fileHash, jsonText } from '../filesystem/filesystem.service.js';
import { change, plan, timestamp } from './plan-envelope.service.js';
import {
  guardIdentity,
  requireNewType,
  validateWorkDependencies,
} from './markdown-dependencies.service.js';
import { readable } from './reader.service.js';
import { verifyProjectedEntry } from './inventory.service.js';
import { ownerReference } from './references.service.js';
import { capability, identity, plain, validateItem } from './work.schema.js';
import type {
  ProjectedWorkFiles,
  WorkItem,
  WorkOptions,
  WorkPlan,
  WorkUpdateInput,
} from './work.types.js';
import { updateMarkdownWork } from './markdown-mutation.service.js';

export function planWorkUpdate(options: WorkOptions, input: WorkUpdateInput): WorkPlan {
  guardAssociationInput(options, input.changes);
  const value = updateWorkPlan(options, input);
  guardReviewEffects(value.target, value.changes);
  guardOrdinaryMutation(value.target, value.changes, value.registryFile);
  return value;
}

export function updateWorkPlan(
  options: WorkOptions,
  input: WorkUpdateInput,
  projected?: ProjectedWorkFiles,
  promotion = false,
): WorkPlan {
  if (options.backend === 'markdown')
    return updateMarkdownWork(options, input, projected, promotion);
  const report = readable(options);
  identity(input.itemId, 'itemId');
  const cap = report.capabilities.find((entry) => entry.record.capabilityId === input.capabilityId);
  if (!cap) throw new Refused(`unregistered capability: ${input.capabilityId}`);
  if (!plain(input.changes)) throw new Refused('work changes must be an object');
  for (const key of ['schemaVersion', 'capabilityId', 'history', 'archive'])
    if (key in input.changes) throw new Refused(`work update cannot replace ${key}`);
  if ('id' in input.changes && input.changes.id !== input.itemId)
    throw new Refused('work update cannot change stable item identity');
  const record = structuredClone(cap.record);
  const existing = record.items.find((item) => item.id === input.itemId);
  if (existing?.archive && 'record' in input.changes && input.changes.record !== existing.record)
    throw new Refused(
      'archived work cannot be relocated through work update; a preserving restore/rehome workflow is required',
    );
  if (
    !existing &&
    record.items.some((item) => item.id.toLowerCase() === input.itemId.toLowerCase())
  )
    throw new Refused(`duplicate case-insensitive work item identity: ${input.itemId}`);
  if (!existing && (input.completion !== undefined || input.review !== undefined))
    throw new Refused('completion requires existing TASK');
  if (!existing && !input.add) throw new Refused(`unknown work item: ${input.itemId}`);
  const next = {
    ...(existing ?? { id: input.itemId, history: [] }),
    ...structuredClone(input.changes),
  } as WorkItem;
  const event = existing ? workEvent(existing, input, next, report, cap.sourceFile) : {};
  validateItem(next, cap.sourceFile, options, 2);
  if (existing) guardIdentity(existing, input.changes, promotion);
  else requireNewType(next, report);
  if (jsonText(next) === jsonText(existing)) return plan(options, 'update', report.sources, []);
  if (next.workType !== 'task' && next.status === 'completed' && existing?.status !== 'completed') {
    if (!input.closureEvidence?.length)
      throw new Refused(
        'work completion requires explicit verified closure evidence; setting status is not verification',
      );
    for (const reference of input.closureEvidence)
      if (
        fileHash(report.target, ownerReference(report.target, cap.sourceFile, reference)) === null
      )
        throw new Refused(`closure evidence is unavailable: ${reference}`);
    for (const reference of input.closureEvidence) {
      const name = ownerReference(report.target, cap.sourceFile, reference);
      if (!report.sources.some((source) => source.path === name))
        report.sources.push({ path: name, sha256: fileHash(report.target, name) });
    }
  }
  const retained = legacyProof(report, next);
  const at = timestamp(options);
  next.history = [
    ...(existing?.history ?? []),
    {
      at,
      operation: existing ? 'update' : 'create',
      ...(next.workType === 'defect' && next.closureReferences
        ? { closureReferences: next.closureReferences }
        : {}),
      changes: {
        ...structuredClone(input.changes),
        ...(input.completion ? { phase: 'closed' } : {}),
      },
      ...event,
      ...(input.closureEvidence
        ? { closureEvidence: [...input.closureEvidence], semanticAcceptance: 'caller-reviewed' }
        : {}),
    },
  ];
  validateWorkDependencies({
    ...report,
    items: [
      ...report.items.filter(
        (e) => e.capabilityId !== input.capabilityId || e.item.id !== input.itemId,
      ),
      { capabilityId: input.capabilityId, sourceFile: cap.sourceFile, item: { ...next } },
    ],
  });
  verifyProjectedEntry(
    report,
    { capabilityId: input.capabilityId, sourceFile: cap.sourceFile, item: next },
    projected,
  );
  record.items = existing
    ? record.items.map((item) => (item.id === input.itemId ? next : item))
    : [...record.items, next];
  record.updated = at;
  capability(record, cap.sourceFile, input.capabilityId, options);
  return plan(options, 'update', report.sources, [
    ...retained,
    change(report.target, cap.sourceFile, record),
  ]);
}
