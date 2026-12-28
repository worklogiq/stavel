import { activationGate } from '../configuration/activation.service.js';
import { verifyInventory } from '../work/inventory-git.service.js';
import { fileHash, Refused, targetRoot } from '../filesystem/filesystem.service.js';
import { resolveEngineeringContext } from '../inspection/engineering-context.service.js';
import { contextChanges, git } from '../inspection/context-changes.service.js';
import type { ContextRow } from '../inspection/engineering-context.types.js';
import type { WorkPlan } from '../work/work.types.js';
import { currentProposal } from './confirmation-authority.service.js';
import { resolvePlanConfirmation } from './plan-confirmation.service.js';
import { readExecutionPacket } from './packet-reading.service.js';
import {
  checkFindings,
  deliveryAuthority,
  reviewHash,
  type DeliveryAuthority,
} from './delivery-authority.service.js';
import { meaningful, plain } from './execution-validation.service.js';

export interface DeliveryReviewOptions {
  root: string;
  base: string;
  scope?: string;
  sourceRoot?: string;
  intentRef?: string;
  proposalRef?: string;
  packetManifest?: string;
}
export interface ReviewBasis {
  schemaVersion: 1;
  root: string;
  base: string;
  mergeBase: string;
  head: string;
  candidate: string;
  scope: string;
  policy: string | null;
  upstream: string | null;
  inputsDigest: string;
  owners: string[];
  paths: string[];
  rules: string[];
  blockers: string[];
  closePlan?: string;
  work?: { itemId: string; capabilityId: string };
  confirmation?: string;
}
type ReviewState = 'missing' | 'incomplete' | 'declined' | 'passed' | 'failed';

export function reviewSelection(o: DeliveryReviewOptions) {
  const { root, base, scope, sourceRoot, intentRef, proposalRef, packetManifest } = o;
  if (!meaningful(base)) throw new Refused('Review requires an explicit local base');
  const target = targetRoot(root);
  const lineage =
    process.env.STAVEL_CONFIRMATION_AUTHORITY !== undefined
      ? currentProposal({ root: target, proposalRef, packetManifest, scope, intentRef }).revision
      : undefined;
  activationGate(target, scope ?? lineage?.scope, sourceRoot);
  return {
    root: target,
    base,
    scope: scope ?? lineage?.scope ?? 'repository',
    sourceRoot,
    intentRef,
    proposalRef: proposalRef ?? lineage?.proposal,
    packetManifest: packetManifest ?? lineage?.packetManifest,
  };
}

// Keep the full index and every changed path, projecting only the frozen work effects.
// In recovery the same identity is computable for a mix of before/after bytes.
export function reviewTree(options: DeliveryReviewOptions, plan?: WorkPlan) {
  const { root, base } = options;
  const changes = contextChanges(root, true, base)!;
  const projected = new Map(plan?.changes.map((c) => [c.path, c.afterHash]));
  const paths = [...new Set([...changes.paths, ...projected.keys()])].sort();
  const index = reviewHash(git(root, 'ls-files', '-v', '--stage', '-z'));
  const contents = paths.map((path) => [path, projected.get(path) ?? fileHash(root, path)]);
  const candidate = reviewHash({ head: changes.head, index, contents });
  const dirty = Boolean(
    changes.staged.length || changes.unstaged.length || changes.untracked.length,
  );
  return { changes, paths, candidate, dirty };
}

const protectedPath = (path: string) =>
  /^(?:\.github\/workflows\/|\.stavel-config\/(?!evidence\/)|stavel\.config\.json$|\.stavel\.json$)/i.test(
    path,
  ) || /(?:^|\/)(?:package-lock\.json|pnpm-lock\.yaml|yarn\.lock)$/i.test(path);

function gather(
  options: DeliveryReviewOptions,
  host?: DeliveryAuthority,
  plan?: WorkPlan,
): ReviewBasis {
  const { root } = options;
  const request = { ...options, stage: 'review', changed: true };
  const context = resolveEngineeringContext(request);
  const { changes, paths, candidate } = reviewTree(options, plan);
  if (reviewHash(changes) !== reviewHash(context.changes))
    throw new Refused('Review diff changed during inspection');
  const blockers = context.gate.result === 'blocked' ? [...context.blockers] : [];
  if (options.proposalRef && context.confirmation.execution !== 'verified')
    blockers.push('Protected plan confirmation and execution authority required');
  if (options.proposalRef && plan) {
    const { base: _base, ...proposal } = options;
    const projected = resolvePlanConfirmation({ ...proposal, paths });
    if (reviewHash(projected) !== reviewHash(context.confirmation))
      blockers.push('Proposed CLOSE effects exceed the confirmed scope or consent changed');
  }
  if (context.inspectionCoverage !== 'complete') blockers.push('Incomplete engineering coverage');
  if (context.scopes.some((s) => ['conflicting', 'unavailable'].includes(s.governing.state)))
    blockers.push('Resolve governing authority conflicts');
  if (!paths.length) blockers.push('No candidate changes');
  if (host) {
    verifyInventory(root, Object.keys(host.controls));
    if (host.policy.base !== options.base || (host.policy.scope ?? 'repository') !== context.scope)
      throw new Refused('Protected base or review scope differs');
    for (const path of paths)
      if (protectedPath(path) && !Object.hasOwn(host.controls, path))
        blockers.push('Separate protected policy maintenance required: ' + path);
  }
  if (options.packetManifest) {
    const packet = readExecutionPacket(root, options.packetManifest);
    if (packet.manifest.proposalRef && packet.manifest.proposalRef !== options.proposalRef)
      blockers.push('Recover protected plan lineage before review');
    if (packet.designReview.disposition === 'blocked')
      blockers.push(...packet.designReview.blockers);
    if (
      plan &&
      (!packet.closed ||
        packet.states.some(
          (s) =>
            s.status !== 'cancelled' && s.checks.some((c) => c.required && c.state !== 'passed'),
        ))
    )
      blockers.push('Incomplete execution packet');
  }
  const rules = new Set([
    'verification',
    'impact',
    'requirements',
    ...context.owners.map((id) => 'owner:' + id),
    ...(host?.policy.rules ?? []),
  ]);
  const collect = (row: ContextRow) => {
    if (row.kind === 'receipt' && plain(row.details) && row.details.state !== 'complete')
      blockers.push('Outstanding external receipt: ' + row.id);
    if (row.kind === 'subject' && plain(row.details) && row.details.state !== 'omitted') {
      rules.add(row.scope + ':' + row.id);
      if (row.details.state === 'conflicting') blockers.push('Conflicting philosophy: ' + row.id);
    }
  };
  context.rows.forEach(collect);
  let cursor = context.nextCursor;
  while (cursor) {
    const page = resolveEngineeringContext({ ...request, cursor });
    if (page.inputsDigest !== context.inputsDigest) throw new Refused('Review context changed');
    page.rows.forEach(collect);
    cursor = page.nextCursor;
  }
  return {
    schemaVersion: 1,
    root,
    base: changes.base,
    mergeBase: changes.mergeBase,
    head: changes.head,
    candidate,
    scope: context.scope,
    policy: host?.policyDigest ?? null,
    upstream: host?.upstream ?? null,
    inputsDigest: context.inputsDigest,
    owners: context.owners,
    paths,
    rules: [...rules].sort(),
    blockers,
    ...(plan ? { closePlan: reviewHash({ id: plan.id, selection: options }) } : {}),
    ...(options.proposalRef ? { confirmation: reviewHash(context.confirmation) } : {}),
  };
}

export function verdictFor(basis: ReviewBasis, host = deliveryAuthority(basis.root)) {
  const subject = reviewHash(basis);
  if (basis.policy !== (host?.policyDigest ?? null) || basis.upstream !== (host?.upstream ?? null))
    throw new Refused('Protected policy or evidence changed');
  const verdict = host?.current('delivery-review', subject, 'REVIEW');
  const blockers = [...basis.blockers];
  let state: ReviewState = 'missing';
  if (verdict && host) {
    if (
      host.policy.implementers.some(
        (i) => i.trim().toLowerCase() === verdict.grantor.trim().toLowerCase(),
      )
    )
      blockers.push('Independent reviewer required');
    blockers.push(...checkFindings(basis.root, verdict, basis.rules, basis.paths));
    state =
      verdict.verdict === 'failed'
        ? 'failed'
        : verdict.verdict === 'passed' && !blockers.length
          ? 'passed'
          : 'incomplete';
  } else if (host?.policy.pr === 'optional' && !basis.closePlan) {
    const decline = host.current('pr-decline', subject, 'PR');
    if (decline && decline.grantor === process.env.STAVEL_REVIEW_REQUESTER) state = 'declined';
  }
  return {
    state,
    subject,
    basis,
    blockers,
    reviewer: verdict?.grantor,
    decision: verdict?.id,
    judgments: verdict?.judgments,
    findings: verdict?.findings,
    impacts: verdict?.impacts,
    mandatory: host?.policy.pr === 'required',
    authorized: false as const,
  };
}

export function reviewDelivery(options: DeliveryReviewOptions) {
  const selected = reviewSelection(options);
  return verdictFor(gather(selected, deliveryAuthority(selected.root)));
}
export function reviewPullRequest(options: DeliveryReviewOptions) {
  const selected = reviewSelection(options);
  const review = reviewDelivery(selected);
  const tree = reviewTree(selected);
  const blockers = [...review.blockers];
  if (
    tree.candidate !== review.basis.candidate ||
    tree.changes.base !== review.basis.base ||
    tree.dirty
  )
    blockers.push('Review the exact committed PR candidate before preparation');
  const offer = !review.mandatory && review.state === 'missing';
  return {
    ...review,
    blockers,
    offer,
    canPrepare: !blockers.length && ['passed', 'declined'].includes(review.state),
    nextAction: offer
      ? 'Would you like REVIEW of this diff before I prepare the PR?'
      : 'Recheck before submission. Submission authority and host merge approval remain separate.',
  };
}

export function closureReview(
  options: DeliveryReviewOptions,
  plan: WorkPlan,
  work: NonNullable<ReviewBasis['work']>,
) {
  const selected = reviewSelection(options);
  const host = deliveryAuthority(selected.root);
  if (!host) throw new Refused('Protected delivery authority required for checked CLOSE');
  return verdictFor({ ...gather(selected, host, plan), work });
}
