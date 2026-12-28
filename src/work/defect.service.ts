import { placeholder } from '../artifact/role-observation.service.js';
import { digest, Refused, jsonText, relativeName } from '../filesystem/filesystem.service.js';
import { plain, text } from './work.schema.js';
import type { WorkItem, WorkUpdateInput } from './work.types.js';

const concrete = (s: unknown) =>
  typeof s === 'string' &&
  !placeholder(s) &&
  !/^(?:unknown|none|n\/a|todo|tbd|pending|bug|defect|issue|\?+)$/i.test(s.trim());
function requireFact(value: unknown, field: string) {
  if (!concrete(value)) throw new Refused('defect needs concrete ' + field);
}

export function validateReport(summary: unknown, source: unknown, details: unknown) {
  text(summary, 'defect summary');
  requireFact(source, 'source');
  if (!plain(details) || details.version !== 1)
    throw new Refused('unsupported defect details version; upgrade writers before mutation');
  for (const field of ['observed', 'expected']) {
    if (details[field] !== null) text(details[field], 'defect ' + field + ' (or explicit null)');
  }
  if (!concrete(summary) && !concrete(details.observed))
    throw new Refused('defect needs a concrete mismatch');
  if (typeof details.observed === 'string' && details.observed === details.expected)
    throw new Refused('identical observed and expected outcomes do not establish a mismatch');
  for (const field of [
    'reproduction',
    'impact',
    'severity',
    'component',
    'workaround',
    'classification',
  ]) {
    if (details[field] !== undefined && details[field] !== null) text(details[field], field);
  }
  for (const field of ['affectedVersions', 'evidence']) {
    const raw = details[field];
    if (raw === undefined || raw === null) continue;
    if (!Array.isArray(raw) || raw.some((v) => !concrete(v)))
      throw new Refused('invalid defect ' + field);
    if (field === 'evidence') for (const name of raw) relativeName(name);
  }
}

const closed = (value: unknown) => value === 'completed' || value === 'cancelled';
const state = (item: WorkItem) => ({ status: item.status, phase: item.phase });
const revision = (item: WorkItem) =>
  digest(
    jsonText({
      id: item.id,
      title: item.title,
      capture: item.capture,
      details: item.details,
      observation: item.observation,
      history: (item.history ?? []).filter(
        (e) =>
          plain(e) &&
          e.operation === 'update' &&
          !(plain(e.changes) && e.changes.associationReview) &&
          !closed((e.resulting as Record<string, unknown>)?.status),
      ),
    }),
  );

export function defectRevision(item: WorkItem) {
  return revision(item);
}

export function assertStandalone(item: WorkItem) {
  if (
    !plain(item.capture) ||
    item.mode !== 'EXPLORE' ||
    item.sourceIdea !== undefined ||
    item.packetFile !== undefined ||
    item.packetSelection !== undefined ||
    item.tracker !== undefined ||
    item.recordType === 'initiative' ||
    item.criteria !== undefined ||
    item.integration !== undefined ||
    item.activation !== undefined
  )
    throw new Refused(
      'defect requires standalone EXPLORE capture; attach remediation to a separate TASK',
    );
  validateReport(item.title, item.capture.source, item.details);
}

function transition(item: WorkItem, input: WorkUpdateInput) {
  const c = input.changes;
  const next = { ...item, ...c } as WorkItem;
  requireFact(input.source, 'actor/source');
  requireFact(input.reason, 'reason');
  assertStandalone(next);
  if (
    plain(c.details) &&
    plain(item.details) &&
    Object.keys(item.details).some((key) => !Object.hasOwn(c.details as object, key))
  )
    throw new Refused('preserve unmodified defect details');
  if (next.implementationStatus !== 'not-started')
    throw new Refused('remediation progress belongs to linked tasks');
  if (item.archive || item.historicalReadOnly)
    throw new Refused('restore frozen defect before changing it');
  if (
    'record' in c ||
    'title' in c ||
    'capture' in c ||
    'closureReferences' in c ||
    'previousClosureReferences' in c
  )
    throw new Refused('defect identity, capture and closure history are immutable');
  if (!['planned', 'active', 'blocked', 'paused', 'cancelled', 'completed'].includes(next.status))
    throw new Refused('missing status mapping for defect');
  if (
    c.associationReview &&
    Object.keys(c).every((k) => k === 'associations' || k === 'associationReview')
  )
    return next;
  const reopen = closed(item.status);
  if (reopen) {
    if (next.status !== 'active' || next.phase !== 'exploration' || !concrete(c.observation))
      throw new Refused(
        'reopen with a new observation in active exploration before changing a resolved defect',
      );
    if ('verification' in c || 'duplicateOf' in c || 'details' in c)
      throw new Refused('reopen before amending a previous disposition');
    delete next.verification;
    delete next.duplicateOf;
    delete next.attempts;
    delete next.conditions;
  } else if (item.status !== 'planned' && next.status === 'planned')
    throw new Refused('reported status cannot be restored');
  if (
    ['paused', 'blocked'].includes(item.status) &&
    ![item.status, 'active', 'cancelled'].includes(next.status)
  )
    throw new Refused('resume paused or blocked work first');
  if (next.status === 'completed') {
    if (
      item.status !== 'active' ||
      item.phase !== 'verification' ||
      next.phase !== 'closed' ||
      !plain(c.verification) ||
      next.blockers.length ||
      !plain(item.details) ||
      !concrete(item.details.expected) ||
      Object.keys(c).some((key) => !['status', 'phase', 'verification', 'nextAction'].includes(key))
    )
      throw new Refused(
        'defect resolution requires active verification, expected outcome, no blockers and a fresh retest',
      );
  } else if ('verification' in c) throw new Refused('only resolution can add defect verification');
  if (next.status === 'cancelled') {
    if (!next.duplicateOf && (!concrete(c.attempts) || !concrete(c.conditions)))
      throw new Refused('cancellation requires duplicateOf or attempts and conditions');
    if (!['exploration', 'closed'].includes(next.phase))
      throw new Refused('cancel defect in exploration or closed phase');
  } else if (next.duplicateOf !== undefined || 'attempts' in c || 'conditions' in c)
    throw new Refused('disposition fields require cancellation');
  if (!closed(next.status)) {
    if (
      !['exploration', 'verification'].includes(next.phase) ||
      (next.phase === 'verification' &&
        (next.status !== 'active' ||
          item.status !== 'active' ||
          c.details !== undefined ||
          c.observation !== undefined))
    )
      throw new Refused(
        'activate in exploration first; changed facts require renewed verification readiness',
      );
  }
  return next;
}

export function defectEvent(item: WorkItem, input: WorkUpdateInput, next: Record<string, unknown>) {
  if (item.workType !== 'defect') return {};
  const after = transition(item, input);
  if (closed(item.status) && !input.changes.associationReview) {
    delete next.verification;
    delete next.duplicateOf;
    delete next.attempts;
    delete next.conditions;
  }
  return {
    source: input.source,
    reason: input.reason,
    prior: state(item),
    resulting: state(after),
  };
}

/** Replay the authoritative report and actual changes. Archive changes placement only. */
export function verifyDefectHistory(item: WorkItem, payload: Record<string, unknown>) {
  if (item.workType !== 'defect') return;
  assertStandalone(item);
  let actual = {
    id: item.id,
    title: payload.title,
    capture: item.capture,
    details: payload.details,
    status: 'planned',
    mode: 'EXPLORE',
    phase: 'exploration',
    implementationStatus: 'not-started',
    blockers: [],
    history: [],
  } as unknown as WorkItem;
  assertStandalone(actual);
  for (const event of item.history ?? []) {
    if (!plain(event)) throw new Refused('invalid defect event');
    if (['archive', 'archive-reference-rebase', 'create'].includes(String(event.operation)))
      continue;
    if (
      event.operation !== 'update' ||
      !plain(event.changes) ||
      typeof event.at !== 'string' ||
      !Number.isFinite(Date.parse(event.at)) ||
      jsonText(state(actual)) !== jsonText(event.prior)
    )
      throw new Refused('inconsistent defect transition history');
    actual = transition(actual, {
      capabilityId: String(payload.capabilityId),
      itemId: item.id,
      source: String(event.source ?? ''),
      reason: String(event.reason ?? ''),
      changes: event.changes,
    });
    if (jsonText(state(actual)) !== jsonText(event.resulting))
      throw new Refused('inconsistent resulting defect disposition');
  }
  for (const field of [
    'title',
    'details',
    'status',
    'phase',
    'implementationStatus',
    'verification',
    'observation',
    'duplicateOf',
    'attempts',
    'conditions',
    'blockers',
  ]) {
    if (jsonText(item[field]) !== jsonText(actual[field]))
      throw new Refused('defect ' + field + ' differs from original report and transition history');
  }
}
