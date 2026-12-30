import { verifyPlan } from '../migration/migration.service.js';
import fs from 'node:fs';
import { fileHash, contained, digest } from '../filesystem/filesystem.service.js';
import { verifyReviewAncestry } from '../configuration/change-review-authority.service.js';
import { writerLockName, recoveryLockName } from '../migration/coordination.service.js';
import { readJournal } from '../migration/journal.service.js';
import { releaseBytes, releaseJson, requireData } from './release-data.service.js';
import {
  readReviewHistory,
  type ReviewEvent,
  type ReviewBatch,
} from './release-history.service.js';
import type { ReleaseCatalog } from './release-catalog.service.js';

export function reviewLedger(root: string, file: string | undefined, catalog: ReleaseCatalog) {
  const bytes = file ? releaseBytes(root, file) : null;
  requireData(
    !file || bytes,
    'Missing review history. Restore trusted history before changing it.',
  );
  const events = bytes ? readReviewHistory(bytes, catalog) : [];
  const batches = bytes ? releaseJson<{ changeReviews: ReviewBatch[] }>(bytes).changeReviews : [];
  const ancestry = verifyReviewAncestry(
    root,
    batches.map((b) => b.digest),
  );
  return { events, batches, ancestry, historyDigest: bytes ? digest(bytes) : null };
}

// A pending owner operation may change configuration. It cannot invalidate the
// earlier review itself. A partial review, by contrast, must never settle a tip.
export function pendingWriter(root: string) {
  if (fs.existsSync(contained(root, recoveryLockName))) return 'recovery';
  const bytes = releaseBytes(root, writerLockName, 65536);
  if (!bytes) return;
  const lock = releaseJson<{ planId: string; journal: string; kind: string }>(bytes);
  if (lock.kind !== 'migration' || !/^\.stavel\/journals\/[a-f0-9]{64}\.json$/.test(lock.journal))
    return 'unknown';
  const file = contained(root, lock.journal);
  if (!fs.existsSync(file) || fs.statSync(file).size > 32 * 1024 * 1024) return 'unknown';
  const { journal } = readJournal(root, lock.journal);
  if (journal.plan.id !== lock.planId) return 'unknown';
  return journal.plan.decisions?.changeReview ? 'review' : 'owner';
}
export function observedReviews(
  root: string,
  file: string | undefined,
  catalog: ReleaseCatalog,
  blockers: string[],
) {
  try {
    const pending = pendingWriter(root);
    if (pending)
      blockers.push(
        'Pending ' + pending + ' operation. Recover the original journal before another write.',
      );
    if (!pending || pending === 'owner') return reviewLedger(root, file, catalog);
  } catch {
    blockers.push(
      'Review evidence unavailable or incompatible. Restore trusted history and verify branch ancestry.',
    );
  }
  return { events: [], historyDigest: null, ancestry: 'unknown' };
}

export function ownerReceipt(root: string, name: string) {
  requireData(
    /^\.stavel\/journals\/[a-f0-9]{64}\.json$/.test(name),
    'Expected an owner migration journal',
  );
  const { journal } = readJournal(root, name);
  const { plan, state } = journal;
  requireData(!plan.decisions.changeReview, 'Review history is not an owner receipt');
  const event = plan.decisions.adoptionEvent;
  requireData(typeof event === 'string' && /^[a-f0-9]{64}$/.test(event), 'Missing adoption event');
  const matches =
    state === 'complete'
      ? verifyPlan(plan).ok
      : state === 'rolled-back'
        ? journal.files.every(
            (f) => fileHash(root, f.beforePath ?? f.path) === plan.inputs[f.beforePath ?? f.path],
          )
        : false;
  return { event, journal: name, plan: plan.id, state, matches, verification: 'effect-bytes-only' };
}

/** Only explicit history requests join a selected owner journal. Never expose private rationale. */
export function projectHistory(
  root: string,
  scope: string,
  events: ReviewEvent[],
  rows: { id: string; supersededBy: string | null }[],
  options: { id?: string; decision?: string; journal?: string },
) {
  const successors = new Map(rows.filter((r) => r.supersededBy).map((r) => [r.id, r.supersededBy]));
  const receipt = options.journal ? ownerReceipt(root, options.journal) : undefined;
  const history = events
    .filter(
      (e) =>
        e.scope === scope &&
        (!options.id || e.item.id === options.id) &&
        (!options.decision || e.item.decision === options.decision),
    )
    .map(({ item, event, batch, target, tip, source, scope, catalog }) => ({
      event,
      batch,
      target,
      tip,
      source,
      scope,
      catalog,
      supersededBy: successors.get(item.id),
      id: item.id,
      revision: item.revision,
      reasonRecorded: item.reason !== undefined,
      revisitRecorded: item.revisit !== undefined,
      receipt: event === receipt?.event && item.decision === 'adopt' ? receipt : undefined,
      decision: item.decision,
      option: item.option,
      basis: item.basis,
      parents: item.parents,
      authority: 'unverified',
    }));
  requireData(!receipt || history.some((h) => h.receipt), 'Unrelated adoption receipt');
  return { receipt, history };
}
