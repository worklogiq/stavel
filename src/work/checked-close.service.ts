import path from 'node:path';
import { ownerReference } from './references.service.js';
import { isDeepStrictEqual } from 'node:util';
import { fileHash, jsonText, Refused } from '../filesystem/filesystem.service.js';
import { inspectRepository } from '../inspection/repository-inspection.service.js';
import { deliveryAuthority, reviewHash } from '../lifecycle/delivery-authority.service.js';
import { resolvePlanConfirmation } from '../lifecycle/plan-confirmation.service.js';
import {
  closureReview,
  reviewSelection,
  reviewTree,
  verdictFor,
  type DeliveryReviewOptions,
  type ReviewBasis,
} from '../lifecycle/delivery-review.service.js';
import { applyWorkPlan } from './application.service.js';
import { workOptionsForConfiguration } from './configuration.service.js';
import { planWorkUpdate } from './update.service.js';
import { queryWork } from './query.service.js';
import { timestamp } from './plan-envelope.service.js';
import { plain } from './work.schema.js';
import type { WorkOptions, WorkPlan, WorkUpdateInput } from './work.types.js';

interface FrozenClose {
  selection: DeliveryReviewOptions;
  update: WorkUpdateInput;
  now: string;
  work: WorkPlan;
  basis: ReviewBasis;
}
export type CloseSeal = Pick<FrozenClose, 'selection' | 'basis'> & { approval: string };

function checkedApproval(basis: ReviewBasis) {
  const host = deliveryAuthority(basis.root);
  if (!host) throw new Refused('Protected delivery authority unavailable');
  const review = verdictFor(basis, host);
  if (review.state !== 'passed')
    throw new Refused(
      'Fresh independent passing REVIEW required: ' +
        review.state +
        ' ' +
        review.blockers.join(', '),
    );
  const approval = host.current('checked-close', review.subject, 'CLOSE');
  if (
    !approval ||
    !approval.requester ||
    approval.requester !== process.env.STAVEL_REVIEW_REQUESTER
  )
    throw new Refused('Current requester needs explicit CLOSE authority on this preview');
  const receipts = (host.policy.receipts ?? []).map((name) => {
    const grant = host.current('delivery-receipt', review.subject, 'CLOSE', name);
    if (!grant) throw new Refused('Missing required external receipt: ' + name);
    return grant;
  });
  return reviewHash({
    approval,
    receipts,
    review: host.current('delivery-review', review.subject, 'REVIEW'),
  });
}

function currentWork(
  selected: DeliveryReviewOptions,
  identity: NonNullable<ReviewBasis['work']>,
  closed: boolean,
  now?: string,
) {
  const { root } = selected;
  const { configuration } = inspectRepository({
    root,
    scope: selected.scope,
    sourceRoot: selected.sourceRoot,
  });

  const store = {
    ...workOptionsForConfiguration(root, configuration.config),
    now,
    sourceRoot: selected.sourceRoot,
  };
  const found = queryWork(store, identity);
  const row = found.items[0];
  if (
    found.coverage !== 'complete' ||
    found.total !== 1 ||
    !row ||
    (closed
      ? row.item.status !== 'completed'
      : ['completed', 'cancelled'].includes(row.item.status)) ||
    row.item.blockers.length ||
    row.assessment.findings.length ||
    row.assessment.residual.length ||
    row.assessment.integration.state === 'pending'
  )
    throw new Refused('Resolve work coverage, outstanding criteria and blockers before CLOSE');
  return { row, store };
}

/** Build a deterministic status-only amendment from the actual selected store. */
export function previewCheckedClose(
  options: DeliveryReviewOptions,
  work: Pick<WorkOptions, 'now'>,
  update: WorkUpdateInput,
) {
  const selected = reviewSelection(options);
  if (
    !plain(work) ||
    Object.keys(work).some((k) => k !== 'now') ||
    !plain(update) ||
    update.add !== undefined ||
    !plain(update.changes) ||
    update.changes.status !== 'completed' ||
    !update.closureEvidence?.length ||
    Object.keys(update.changes).some(
      (k) =>
        ![
          'status',
          'phase',
          'implementationStatus',
          'nextAction',
          'verification',
          'resolution',
        ].includes(k),
    )
  )
    throw new Refused(
      'Checked CLOSE requires an isolated completion update and current closure evidence',
    );
  const { root } = selected;
  const now = timestamp({ target: root, now: work.now });
  const identity = { itemId: update.itemId, capabilityId: update.capabilityId };
  const { row, store } = currentWork(selected, identity, false, now);
  if (row.item.workType === 'task')
    throw new Refused(
      'Use work complete for an explicit user request or a reviewed work update for TASKs',
    );
  if (!row.item.packetFile && typeof row.item.tracker === 'string') {
    const tracker = ownerReference(root, row.sourceFile, row.item.tracker);
    const packet = path.posix.join(path.posix.dirname(tracker), 'packet.manifest.json');
    if (fileHash(root, packet)) row.item.packetFile = packet;
  }
  if (row.item.packetFile) {
    if (selected.packetManifest && row.item.packetFile !== selected.packetManifest)
      throw new Refused('Wrong work packet');
    selected.packetManifest = String(row.item.packetFile);
  }
  // Markdown history cells retain insertion order. Canonicalize once before
  // rendering so saving a preview as canonical JSON cannot reorder those bytes.
  const frozen: WorkUpdateInput = JSON.parse(jsonText(update));
  const changes = planWorkUpdate(store, frozen);
  const effects = changes.changes.filter(
    (c) => !c.path.startsWith('.stavel-config/evidence/sha256/'),
  );
  if (
    effects.length !== 1 ||
    effects[0].path !== row.sourceFile ||
    effects[0] !== changes.changes.at(-1)
  )
    throw new Refused('CLOSE writes one selected status last');
  const review = closureReview(selected, changes, identity);
  const plan: FrozenClose = {
    selection: selected,
    update: frozen,
    now,
    work: changes,
    basis: review.basis,
  };
  return { state: 'pending' as const, plan, digest: reviewHash(plan), review };
}

export function applyCheckedClose(
  options: DeliveryReviewOptions,
  plan: FrozenClose,
  approved: string,
) {
  if (!plain(plan) || approved !== reviewHash(plan))
    throw new Refused('Approve the exact pending CLOSE digest');
  const refreshed = previewCheckedClose(options, { now: plan.now }, plan.update);
  if (
    refreshed.digest !== approved ||
    !isDeepStrictEqual(JSON.parse(jsonText(refreshed.plan)), JSON.parse(jsonText(plan)))
  )
    throw new Refused('Changed CLOSE candidate or base. Preview and review again');
  const { selection, basis, work } = refreshed.plan;
  const checkedClose: CloseSeal = { selection, basis, approval: checkedApproval(basis) };
  const { id: _id, ...rest } = work;
  const body = { ...rest, checkedClose };
  return applyWorkPlan({ ...body, id: reviewHash(body) });
}

/** Validate the protected decision again at the writer boundary and on journal recovery. */
export function verifyCloseSeal(value: WorkPlan, status?: 'before' | 'after') {
  const { checkedClose, id: _id, ...body } = value;
  if (!checkedClose) throw new Refused('Missing checked CLOSE seal');
  const { selection, basis, approval } = checkedClose;
  const id = reviewHash(body);
  if (
    !basis.work ||
    value.target !== basis.root ||
    value.target !== selection.root ||
    reviewHash({ id, selection }) !== basis.closePlan ||
    checkedApproval(basis) !== approval
  )
    throw new Refused('Changed protected CLOSE binding');
  const tree = reviewTree(selection, value);
  if (
    tree.changes.base !== basis.base ||
    tree.changes.mergeBase !== basis.mergeBase ||
    tree.candidate !== basis.candidate ||
    !isDeepStrictEqual(tree.paths, basis.paths)
  )
    throw new Refused('Changed candidate, base or scope during CLOSE');
  // Projection masks the actual effect bytes. Require all preceding evidence to
  // exist at the status boundary, even when resuming an interrupted writer.
  if (status) {
    // A grant can expire without any change to the protected store or candidate.
    const { row } = currentWork(selection, basis.work, status === 'after');
    if (row.sourceFile !== value.changes.at(-1)?.path)
      throw new Refused('Changed CLOSE work owner');
    for (const c of value.changes) {
      const before = status === 'before' && c === value.changes.at(-1);
      if (fileHash(value.target, c.path) !== (before ? c.beforeHash : c.afterHash))
        throw new Refused('Changed CLOSE effect: ' + c.path);
    }
  }
  if (value.changes.every((c) => fileHash(value.target, c.path) === c.beforeHash)) {
    const current = closureReview(selection, { ...body, id }, basis.work);
    if (current.subject !== reviewHash(basis)) throw new Refused('Stale CLOSE context or evidence');
  } else if (basis.confirmation || process.env.STAVEL_CONFIRMATION_AUTHORITY !== undefined) {
    // Written evidence changes the open tree's context digest. Recheck the live
    // consent independently so recovery cannot inherit revoked authority.
    const { base: _base, ...proposal } = selection;
    const confirmation = resolvePlanConfirmation({ ...proposal, paths: basis.paths });
    if (confirmation.execution !== 'verified' || reviewHash(confirmation) !== basis.confirmation)
      throw new Refused('Stale CLOSE proposal confirmation or execution authority');
  }
}
