import { verifyInventory } from '../work/inventory-git.service.js';
import { fileHash, Refused, digest, jsonText } from '../filesystem/filesystem.service.js';
import { meaningful, plain, sha256 } from './execution-validation.service.js';
import { instant, protectedReviewAuthority } from './review-policy.service.js';

export interface DeliveryPolicy {
  pr: 'optional' | 'required';
  close?: 'required';
  base: string;
  scope?: string;
  implementers: string[];
  rules?: string[];
  receipts?: string[];
}

export interface DeliveryGrant {
  id: string;
  rule: 'delivery-review' | 'pr-decline' | 'checked-close' | 'delivery-receipt';
  stage: 'REVIEW' | 'PR' | 'CLOSE';
  grantor: string;
  policy: string;
  source: string;
  subject: string;
  from: string;
  until: string;
  revoked: boolean;
  receipt?: string;
  requester?: string;
  supersedes?: string;
  verdict?: 'passed' | 'failed' | 'incomplete';
  judgments?: Record<
    'adherence' | 'governing' | 'rigor' | 'burden' | 'amendment',
    { result: 'met' | 'unmet' | 'not-checked' | 'inapplicable'; reason: string }
  >;
  impacts?: Array<{
    path: string;
    disposition: 'assessed' | 'excluded' | 'unchanged';
    reason: string;
  }>;
  findings?: Array<{
    rule: string;
    source: string;
    revision: string;
    section: string;
    location: string;
    observed: string;
    evidence: string;
    evidenceSha256: string;
    impact: string;
    severity: string;
    remediation: string;
    exception: string;
    result: 'met' | 'unmet' | 'not-checked' | 'inapplicable';
  }>;
}
const stringList = (data: unknown) =>
  Array.isArray(data) && data.every(meaningful) && new Set(data).size === data.length;
const deliveryRules = ['delivery-review', 'pr-decline', 'checked-close', 'delivery-receipt'];
export const reviewHash = (value: unknown) => digest(jsonText(value));

export function deliveryAuthority(root: string) {
  const host = protectedReviewAuthority(root);
  const policy = host?.policy.delivery as DeliveryPolicy | undefined;
  if (!host) return;
  const grants = host.grants.filter(
    (g) => plain(g) && deliveryRules.includes(g.rule as string),
  ) as DeliveryGrant[];
  if (policy === undefined) {
    if (grants.length)
      throw new Refused('Protected delivery policy missing for existing decisions');
    return;
  }
  if (
    !plain(policy) ||
    !['optional', 'required'].includes(policy.pr) ||
    (policy.close !== undefined && policy.close !== 'required') ||
    !meaningful(policy.base) ||
    (policy.scope !== undefined && !meaningful(policy.scope)) ||
    !stringList(policy.implementers) ||
    !policy.implementers.length ||
    (policy.receipts !== undefined && !stringList(policy.receipts)) ||
    (policy.rules !== undefined && !stringList(policy.rules)) ||
    Object.keys(policy).some(
      (key) => !['pr', 'close', 'base', 'scope', 'rules', 'implementers', 'receipts'].includes(key),
    )
  )
    throw new Refused('Unsupported protected delivery policy');
  // A review cannot sign itself. All independent upstream grants remain freshness inputs.
  const upstream = reviewHash(host.grants.filter((g) => !grants.includes(g)));
  const valid = (g: DeliveryGrant, stage: DeliveryGrant['stage']) => {
    if (
      !meaningful(g.id) ||
      host.grants.filter((other) => other?.id === g.id).length !== 1 ||
      g.stage !== stage ||
      !meaningful(g.source) ||
      !meaningful(g.grantor) ||
      !host.grantors.includes(g.grantor) ||
      g.policy !== host.digest ||
      g.revoked !== false ||
      instant(g.from) > Date.now() ||
      instant(g.until) <= Date.now()
    )
      throw new Refused('Stale, revoked or unauthorized ' + g.rule + ' decision');
  };
  const current = (
    rule: DeliveryGrant['rule'],
    subject: string,
    stage: DeliveryGrant['stage'],
    receipt?: string,
  ) => {
    const rows = grants.filter(
      (g) => g.rule === rule && g.subject === subject && g.receipt === receipt,
    );
    if (!rows.length) return;
    for (const [index, g] of rows.entries()) {
      if (
        g.supersedes !== rows[index - 1]?.id ||
        !meaningful(g.id) ||
        host.grants.filter((other) => other?.id === g.id).length !== 1
      )
        throw new Refused('Ambiguous ' + rule + ' history');
    }
    const decision = rows.at(-1)!;
    valid(decision, stage);
    return decision;
  };
  return {
    policy,
    policyDigest: host.digest,
    upstream,
    current,
    controls: host.policy.controls as Record<string, string>,
  };
}
export type DeliveryAuthority = NonNullable<ReturnType<typeof deliveryAuthority>>;

const outcomes = ['met', 'unmet', 'not-checked', 'inapplicable'];
const substantive = (v: unknown) =>
  meaningful(v) && !/^\s*(?:tbd|todo|placeholder|\{\{.*\}\})\s*$/i.test(v);
export function checkFindings(
  root: string,
  grant: Pick<DeliveryGrant, 'judgments' | 'findings' | 'impacts'>,
  rules: string[],
  paths: string[],
  guardPaths: string[] = [],
) {
  const { findings, judgments, impacts } = grant;
  const problems: string[] = [];
  const sources = new Set<string>();
  if (!plain(judgments) || !Array.isArray(impacts) || !Array.isArray(findings))
    return ['Review requires judgments, impact reconciliation and findings'];
  for (const key of ['adherence', 'governing', 'rigor', 'burden', 'amendment'] as const) {
    const value = judgments[key];
    if (!plain(value) || !substantive(value.reason) || value.result !== 'met')
      problems.push('Unresolved ' + key + ' judgment');
  }
  for (const path of paths) {
    const selected = impacts.filter((i) => i?.path === path);
    if (
      selected.length !== 1 ||
      !['assessed', 'excluded'].includes(selected[0].disposition) ||
      (guardPaths.includes(path) && selected[0].disposition !== 'assessed') ||
      !substantive(selected[0].reason)
    )
      problems.push('Reconcile actual impact or justify exclusion: ' + path);
  }
  if (
    impacts.some(
      (i) =>
        !plain(i) ||
        !substantive(i.reason) ||
        (!paths.includes(i.path) && (i.disposition !== 'unchanged' || !fileHash(root, i.path))),
    )
  )
    problems.push('Unverified unchanged document');
  for (const rule of rules)
    if (!findings.some((f) => f?.rule === rule && f.result !== 'inapplicable'))
      problems.push('Missing operative review: ' + rule);
  const seen = new Set<string>();
  for (const f of findings) {
    const fingerprint = reviewHash(f);
    if (seen.has(fingerprint)) problems.push('Duplicate review finding');
    seen.add(fingerprint);
    if (
      !plain(f) ||
      ![
        f.rule,
        f.source,
        f.section,
        f.location,
        f.evidence,
        f.observed,
        f.impact,
        f.severity,
        f.remediation,
        f.exception,
      ].every(substantive) ||
      !sha256(f.revision) ||
      fileHash(root, f.source) !== f.revision ||
      !sha256(f.evidenceSha256) ||
      fileHash(root, f.evidence) !== f.evidenceSha256 ||
      !outcomes.includes(f.result)
    )
      problems.push('Missing or stale finding source');
    else {
      sources.add(f.source);
      sources.add(f.evidence);
      if (!['met', 'inapplicable'].includes(f.result)) problems.push(f.rule + ': ' + f.result);
    }
  }
  verifyInventory(root, [...sources]);
  return problems;
}
