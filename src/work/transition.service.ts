import { Refused, jsonText } from '../filesystem/filesystem.service.js';
import { taskCompletion } from './completion.service.js';
import { defectEvent } from './defect.service.js';
import { ownerReference } from './references.service.js';
import { plain } from './work.schema.js';
import type { WorkItem, WorkReport, WorkUpdateInput } from './work.types.js';

export function workEvent(
  before: WorkItem,
  input: WorkUpdateInput,
  next: Record<string, unknown>,
  report: WorkReport,
  sourceFile: string,
) {
  if (
    input.completion !== undefined ||
    input.review !== undefined ||
    (before.workType === 'task' && input.changes.status === 'completed')
  ) {
    const event = taskCompletion(before, input);
    const entry = report.items.find(
      (e) => e.capabilityId === input.capabilityId && e.item.id === input.itemId,
    );
    if (
      input.completion === 'reviewed' &&
      Array.isArray(entry?.item.blockedBy) &&
      entry.item.blockedBy.length
    )
      throw new Refused('review cannot pass with unresolved dependencies');
    if (before.status !== 'completed') next.phase = 'closed';
    return event;
  }
  if (before.workType === 'defect') {
    const event = defectEvent(before, input, next);
    if (
      !input.changes.associationReview &&
      next.status === 'completed' &&
      (!plain(next.verification) ||
        input.closureEvidence?.length !== 1 ||
        ownerReference(report.target, sourceFile, input.closureEvidence[0]!) !==
          next.verification.source)
    )
      throw new Refused('defect closure evidence must identify the independent retest');
    return event;
  }
  if (before.workType !== 'task') return {};
  if ('acceptanceRevision' in input.changes)
    throw new Refused('cannot override acceptance revision');
  if (before.status === 'completed' && next.status === 'active') {
    if (
      ['criteria', 'acceptance', 'integration', 'activation', 'outcome', 'verification'].some(
        (k) => k in input.changes,
      )
    )
      throw new Refused('reopen before changing acceptance');
    if (
      typeof input.reason !== 'string' ||
      !input.reason.trim() ||
      typeof input.source !== 'string' ||
      !input.source.trim()
    )
      throw new Refused('reopening acceptance requires reason and source');
    next.acceptanceRevision = (before.history ?? []).length + 1;
    delete next.criteria;
    delete next.activation;
    delete next.integration;
  } else if (
    before.status === 'completed' &&
    (next.status ?? next.coordinationStatus) !== 'completed' &&
    next.status !== 'active'
  )
    throw new Refused('reopen completed tasks to active first');
  if (
    jsonText(before.acceptance) !== jsonText(next.acceptance) &&
    Array.isArray(before.acceptance) &&
    (!input.source?.trim() || !input.reason?.trim())
  )
    throw new Refused('acceptance amendment requires source and reason');
  return input.source || input.reason
    ? {
        source: input.source,
        reason: input.reason,
        prior: { status: before.status, phase: before.phase },
        resulting: { status: next.status, phase: next.phase },
      }
    : {};
}
