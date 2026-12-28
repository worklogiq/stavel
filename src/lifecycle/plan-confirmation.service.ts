import { activationGate } from '../configuration/activation.service.js';
import { policyInputs } from '../configuration/policy-inputs.service.js';
import { targetRoot, fileBytes, jsonText } from '../filesystem/filesystem.service.js';
import { designReviewSubject } from './review-policy.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolvePhilosophies } from '../philosophies/concept-resolution.service.js';
import { checkScope, fields, insist, stringValue } from '../philosophies/concept-policy.service.js';
import {
  currentProposal,
  evaluateConsent,
  proposalDigest,
} from './confirmation-authority.service.js';
import { sourcePin } from './proposal-revision.service.js';
import { readExecutionPacket } from './packet-reading.service.js';
import type { ConfirmationOptions, PlanConfirmation } from './plan-confirmation.types.js';

const unavailable =
  'Confirmation verifier unavailable or origin ambiguous; recover protected history or obtain a new explicit decision';

function assess(options: ConfirmationOptions): PlanConfirmation {
  const root = targetRoot(options.root);
  const authority = currentProposal(options);
  const { revision: p } = authority;
  const promotion = activationGate(root, p.scope, options.sourceRoot);
  const observation = (type: 'plan-confirmation' | 'execution') => {
    const d = authority.decisions.filter((d) => d.type === type).at(-1);
    if (!d) return;
    const { source, issuedAt, expiresAt, revoked, result } = d;
    return { source, issuedAt, expiresAt, revoked, result };
  };
  const subjectInfo = {
    confirmationPolicy: p.confirmationPolicy,
    decision: observation('plan-confirmation'),
    executionDecision: observation('execution'),
    proposalRef: p.proposal,
    revision: p.revision,
    owner: p.owner,
    origin: p.origin,
    planDigest: p.planDigest,
  };
  const stale = (reason: string): PlanConfirmation => ({
    ...subjectInfo,
    state: 'stale',
    execution: 'unverified',
    reason,
  });
  if (
    (options.scope !== undefined && options.scope !== p.scope) ||
    (options.intentRef !== undefined && options.intentRef !== p.intentRef) ||
    options.paths?.some(
      (name) => !p.paths.some((base) => name === base || name.startsWith(base + '/')),
    ) ||
    options.surfaces?.some((surface) => !p.surfaces.includes(surface))
  )
    return stale('Scope changed; review requested paths, intent and affected surfaces');
  const plan = sourcePin(root, p.plan);
  if (
    plan.digest !== p.planDigest ||
    sourcePin(root, p.design).digest !== p.designDigest ||
    sourcePin(root, p.criteria).digest !== p.criteriaDigest
  )
    return stale('Plan, design or acceptance evidence changed; revise and review the proposal');
  const content = fileBytes(root, plan.path)!.toString('utf8');
  if (content.includes('<!-- stavel:proposal\n') || p.plan.includes('#stavel-evidence=proposal-')) {
    const { planDigest: _plan, designDigest: _design, criteriaDigest: _criteria, ...record } = p;
    if (!content.includes('<!-- stavel:proposal\n' + jsonText(record).trim() + '\n-->'))
      return stale('Conflicting recorded proposal; restore protected origin');
    const revisions = [...content.matchAll(/^<!-- stavel:evidence proposal-(\d+) -->\r?$/gm)];
    if (
      p.origin !== 'vibe' ||
      revisions.length !== p.revision ||
      !p.plan.endsWith('#stavel-evidence=proposal-' + p.revision) ||
      authority.history.some(
        (r, i) =>
          r.plan.split('#')[0] === plan.path &&
          (revisions[i]?.[1] !== String(r.revision) ||
            sourcePin(root, r.plan).digest !== r.planDigest),
      )
    )
      return stale('Proposal history changed; recover and review the latest revision');
  }
  let packetSubject: string | undefined;
  if (options.packetManifest && options.packetManifest !== p.packetManifest)
    return stale('Wrong proposal packet');
  if (p.packetManifest) {
    const packet = readExecutionPacket(root, p.packetManifest);
    if (
      packet.manifest.proposalRef !== p.proposal ||
      !packet.manifest.plan ||
      packet.manifest.archive ||
      !fileBytes(root, packet.manifest.plan)?.includes(
        '<!-- stavel:proposal-ref ' + p.proposal + ' -->',
      )
    )
      return stale('Execution packet does not select this plan');
    packetSubject = designReviewSubject(root, packet.manifest);
  }
  const distribution = locateDistribution(options.sourceRoot);
  const config = resolveRepositoryConfiguration({
    root,
    scope: p.scope,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
  });
  const guidance = resolvePhilosophies({
    root,
    sourceRoot: options.sourceRoot,
    scope: p.scope,
    stage: 'execute',
    intentRef: p.intentRef,
  });
  const { intent } = guidance;
  if (
    !intent ||
    intent.project !== p.project ||
    intent.owner !== p.owner ||
    intent.scope !== p.scope ||
    guidance.surfaces.some((s) => !p.surfaces.includes(s.surface))
  )
    return stale('Scope changed; revise the proposal for current intent and all affected surfaces');
  const policyDigest = proposalDigest({
    configuration: config.config,
    controls: policyInputs(config),
    ...(promotion ? { activation: promotion.receipt } : {}),
    guidance: guidance.inputsDigest,
    requester: authority.requester,
    delegates: authority.delegates,
  });
  // The protected record supplies the approved bounds, never the answer. Receipts are
  // intentionally excluded, so appending a decision cannot change its own subject.
  const subject = proposalDigest({
    version: 1,
    root,
    history: authority.history,
    packetSubject,
    intent: guidance.historyDigest,
    policyDigest,
  });
  const details = { ...subjectInfo, subject, intentRef: p.intentRef, policyDigest };
  const verified = evaluateConsent('plan-confirmation', authority, subject);
  const execution = evaluateConsent('execution', authority, subject);
  if (currentProposal(options).stamp !== authority.stamp) throw Error('authority changed');
  if (p.origin === 'vibe' && !verified.source) {
    return {
      ...details,
      state: verified.reason?.startsWith('Stale') ? 'stale' : 'required',
      reason: verified.reason,
      execution: 'unverified',
    };
  }
  return {
    ...details,
    state: p.origin === 'vibe' ? 'confirmed' : 'not-required',
    source: p.origin === 'vibe' ? verified.source : undefined,
    execution: execution.source ? 'verified' : 'unverified',
    executionSource: execution.source,
    reason: execution.reason,
  };
}

/** Read-only, no fallback to chat or candidate approvals. Live decisions stay with
 * the requester and acting skill. They are never serializable confirmations here. */
export function resolvePlanConfirmation(options: ConfirmationOptions): PlanConfirmation {
  fields(
    options,
    [
      'root',
      'sourceRoot',
      'scope',
      'proposalRef',
      'intentRef',
      'packetManifest',
      'paths',
      'surfaces',
    ],
    'confirmation selection',
  );
  for (const key of [
    options.sourceRoot,
    options.scope,
    options.proposalRef,
    options.intentRef,
    options.packetManifest,
  ])
    insist(key === undefined || stringValue(key), 'Invalid confirmation selection');
  if (options.paths !== undefined) {
    insist(Array.isArray(options.paths), 'Invalid affected paths');
    options.paths.forEach(checkScope);
  }
  if (options.surfaces !== undefined)
    insist(
      Array.isArray(options.surfaces) && options.surfaces.every(stringValue),
      'Invalid affected surfaces',
    );
  try {
    return assess(options);
  } catch {
    return {
      state: 'unverifiable',
      execution: 'unverified',
      proposalRef: options.proposalRef,
      reason: unavailable,
    };
  }
}
