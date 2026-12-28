import {
  digest,
  fileHash,
  jsonText,
  Refused,
  relativeName,
} from '../filesystem/filesystem.service.js';
import { plain, text } from './work.schema.js';
import type { WorkItem, TaskReview, WorkUpdateInput } from './work.types.js';

// Packet fields and dependency projections differ between a stored table and its read model.
// Bind the underlying event stream, including reopen, rather than a display projection.
export function workRevision(owner: string, item: WorkItem) {
  const {
    id,
    title,
    history,
    acceptance,
    acceptanceRevision,
    outcome,
    capture,
    dependencies,
    verification,
    criteria,
    blockers = [],
    packetFile,
  } = item;
  const status = packetFile ? item.coordinationStatus : item.status;
  return digest(
    jsonText({
      owner,
      id,
      title,
      status,
      history,
      acceptance,
      acceptanceRevision,
      outcome,
      capture,
      dependencies,
      verification,
      criteria,
      blockers,
      packetFile,
    }),
  );
}

export function completionEvent(item: WorkItem) {
  if (item.workType !== 'task' || (item.status ?? item.coordinationStatus) !== 'completed') return;
  for (let i = (item.history?.length ?? 0) - 1; i >= 0; i--) {
    const event = item.history![i];
    if (plain(event) && plain(event.changes) && event.changes.status === 'completed') return event;
  }
}

export function completionBasis(item: WorkItem) {
  const basis = completionEvent(item)?.completion;
  return basis === 'user-directed' || basis === 'reviewed' ? basis : 'unknown';
}

export function taskCompletion(before: WorkItem, input: WorkUpdateInput) {
  if (
    before.workType !== 'task' ||
    input.changes.status !== 'completed' ||
    input.add ||
    input.closureEvidence !== undefined ||
    (input.completion !== 'reviewed' && input.completion !== 'user-directed') ||
    (input.review !== undefined) !== (input.completion === 'reviewed') ||
    Object.keys(input.changes).some((k) => k !== 'status' && k !== 'phase') ||
    (input.changes.phase !== undefined && input.changes.phase !== 'closed')
  )
    throw new Refused(
      'TASK completion requires explicit reviewed or user-directed completion with status only',
    );
  text(input.source, 'completion source');
  if (input.reason !== undefined) text(input.reason, 'completion reason');
  if (
    before.status !== 'completed' &&
    input.expectedRevision !== workRevision(input.capabilityId, before)
  )
    throw new Refused('missing or stale TASK revision');
  return {
    completion: input.completion,
    expectedRevision: input.expectedRevision,
    source: input.source,
    ...(input.reason ? { reason: input.reason } : {}),
    ...(input.review ? { review: input.review } : {}),
  };
}

export function checkReview(
  root: string,
  review: unknown,
  criteria: { id: string; revision: string; state: string }[],
  inputs: Record<string, string | null>,
): asserts review is TaskReview {
  if (
    !plain(review) ||
    !Array.isArray(review.criteria) ||
    review.criteria.length !== criteria.length ||
    !plain(review.candidate) ||
    !Object.keys(review.candidate).length ||
    Object.keys(review).some((k) => !['criteria', 'philosophies', 'candidate'].includes(k))
  )
    throw new Refused('review requires complete criterion coverage and candidate hashes');
  text(review.philosophies, 'philosophy assessment');

  const remaining = new Map(criteria.map((c) => [c.id, c]));
  for (const entry of review.criteria) {
    const row = plain(entry) && remaining.get(String(entry.id));
    if (
      !row ||
      row.id !== entry.id ||
      row.revision !== entry.revision ||
      row.state === 'blocked' ||
      (entry.result !== undefined && entry.result !== 'passed') ||
      Object.keys(entry).some((k) => !['id', 'revision', 'observation', 'result'].includes(k))
    )
      throw new Refused('missing, stale, blocked or conflicting criterion review');
    text(entry.observation, 'criterion observation');
    remaining.delete(row.id);
  }
  for (const [name, hash] of Object.entries(review.candidate)) {
    if (typeof hash !== 'string' || relativeName(name) !== name || fileHash(root, name) !== hash)
      throw new Refused('stale reviewed output: ' + name);
    inputs[name] = hash;
  }
}
