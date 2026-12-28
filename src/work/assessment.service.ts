import { digest, jsonText, Refused } from '../filesystem/filesystem.service.js';
import {
  checkReview,
  completionBasis,
  completionEvent,
  workRevision,
} from './completion.service.js';
import { defectRevision } from './defect.service.js';
import { plain, text } from './work.schema.js';
import { verifyProof } from './proof.service.js';
import type { WorkItem } from './work.types.js';

const sha = (v: unknown) => digest(jsonText(v));
const closed = (item: WorkItem) => ['completed', 'cancelled'].includes(item.status);
type Proof = ReturnType<typeof verifyProof>;
type Inputs = Record<string, string | null>;

// Absence of this optional field leaves the criterion review in charge. Once supplied,
// every claim must be understood. Keep non-blocking outcomes visible on reread.
export function taskVerification(value: unknown) {
  const unresolved: string[] = [];
  const notes: string[] = [];
  const names = new Set<string>();
  function inspect(raw: unknown, index?: number) {
    const row = typeof raw === 'string' ? { result: raw } : raw;
    let label = index === undefined ? 'verification' : 'verification check ' + (index + 1);
    if (!plain(row)) {
      unresolved.push(label + ' unsupported');
      return;
    }
    if (typeof row.name === 'string' && row.name.trim()) {
      const name = row.name.trim();
      label = 'verification ' + name;
      if (names.has(name)) unresolved.push(label + ' duplicated');
      names.add(name);
    } else if ('name' in row) unresolved.push(label + ' invalid name');
    const group = index === undefined && 'results' in row;
    if (
      Object.keys(row).some(
        (k) =>
          !['name', 'result', 'state', 'required', 'applicable'].includes(k) &&
          !(group && k === 'results'),
      ) ||
      ['required', 'applicable'].some((k) => k in row && typeof row[k] !== 'boolean') ||
      (row.required === true && row.applicable === false) ||
      (group && (row.required === false || row.applicable === false))
    )
      unresolved.push(label + ' unsupported or ambiguous');
    const claims = ['result', 'state']
      .filter((k) => k in row)
      .map((k) => (typeof row[k] === 'string' ? row[k].trim().toLowerCase() : ''));
    if (claims.length || !group) {
      const result = claims[0] ?? 'missing';
      const optional = row.required === false;
      const excluded = row.applicable === false;
      if (claims.some((c) => c !== result))
        unresolved.push(label + ' conflicting result/state (' + claims.join(' vs ') + ')');
      else if (
        !['passed', 'failed', 'pending', 'skipped', 'unknown', 'missing', 'inapplicable'].includes(
          result,
        )
      )
        unresolved.push(label + ' unsupported outcome');
      else if (
        ((group || row.applicable === true) && result === 'inapplicable') ||
        (excluded && !['missing', 'skipped', 'inapplicable'].includes(result))
      )
        unresolved.push(label + ' conflicts with inapplicability (' + result + ')');
      else if (excluded || (result === 'inapplicable' && row.required !== true))
        notes.push(label + ' inapplicable');
      else if (optional) notes.push(label + ' ' + result + ' (optional)');
      else if (result !== 'passed') unresolved.push(label + ' ' + result);
    }
    if (group) {
      if (!Array.isArray(row.results) || !row.results.length)
        unresolved.push(label + ' missing results');
      else row.results.forEach((entry, i) => inspect(entry, i));
    }
  }
  if (value !== undefined) inspect(value);
  if (value !== undefined && !unresolved.length && !notes.length) notes.push('verification passed');
  return { unresolved, notes };
}

export function assessWork(root: string, owner: string, item: WorkItem, inputs: Inputs = {}) {
  const findings: string[] = [];
  const base = { root, owner, workId: item.id, inputs };
  const revision =
    item.workType === 'defect'
      ? defectRevision(item)
      : sha({
          owner,
          id: item.id,
          capture: item.capture,
          outcome: item.outcome,
          acceptance: item.acceptance,
        });
  let verification: Proof | undefined;
  if (item.workType === 'defect' && item.status === 'completed') {
    try {
      if (
        !plain(item.details) ||
        typeof item.details.expected !== 'string' ||
        !item.details.expected.trim()
      )
        throw new Refused('defect expectation unavailable');
      verification = verifyProof(
        { ...base, kind: 'defect', revision, expected: item.details.expected },
        item.verification,
      );
    } catch (error) {
      findings.push((error as Error).message);
    }
  }
  const criteria: Array<{
    id: string;
    text: string;
    revision: string;
    state: string;
    reason?: string;
    proof?: Proof;
  }> = [];
  const recorded = new Map<string, Record<string, unknown>>();
  if (item.workType === 'task') {
    const claims = item.criteria ?? [];
    if (!Array.isArray(claims)) findings.push('invalid criterion claims');
    else
      for (const claim of claims) {
        if (!plain(claim) || typeof claim.id !== 'string' || recorded.has(claim.id))
          findings.push('duplicate or invalid criterion identity');
        else recorded.set(claim.id, claim);
      }
    const acceptance = item.acceptance ?? [];
    if (!Array.isArray(acceptance)) findings.push('unsupported acceptance representation');
    else
      for (const value of acceptance) {
        if (typeof value !== 'string' || !value.trim()) {
          findings.push('empty criterion');
          continue;
        }
        const id = 'criterion-' + sha(value).slice(0, 24);
        if (criteria.some((x) => x.id === id)) {
          findings.push('duplicate acceptance statement');
          continue;
        }
        const claim = recorded.get(id);
        recorded.delete(id);
        const current = sha({
          owner,
          item: item.id,
          id,
          capture: item.capture,
          outcome: item.outcome,
          revision: item.acceptanceRevision,
        });
        const row: (typeof criteria)[number] = {
          id,
          text: value,
          revision: current,
          state: 'open',
        };
        criteria.push(row);
        if (!claim) continue;
        try {
          if (claim.state === 'satisfied' || claim.state === 'superseded') {
            const proof = verifyProof(
              { ...base, kind: 'criterion', criterion: id, revision: current },
              claim.evidence,
            );
            if ((proof.kind === 'amendment') !== (claim.state === 'superseded'))
              throw new Refused('authorized amendment required to supersede acceptance');
            row.proof = proof;
          } else if (!['open', 'blocked'].includes(String(claim.state)))
            throw new Refused('unsupported criterion disposition');
          if (claim.state === 'blocked' || claim.state === 'superseded') {
            text(claim.reason, 'criterion reason');
            row.reason = claim.reason;
          }
          row.state = String(claim.state);
        } catch (error) {
          findings.push(id + ': ' + (error as Error).message);
        }
      }
    if (recorded.size) findings.push('unknown criteria: ' + [...recorded.keys()].join(', '));
  }
  const checks = taskVerification(item.workType === 'task' ? item.verification : undefined);
  findings.push(...checks.unresolved);
  const event = completionEvent(item);
  const completion =
    item.workType === 'task' && item.status === 'completed' ? completionBasis(item) : undefined;
  const review = event?.review;
  if (completion === 'reviewed') {
    try {
      checkReview(root, review, criteria, inputs);
      if (!checks.unresolved.length)
        for (const row of criteria) if (row.state === 'open') row.state = 'satisfied';
    } catch (error) {
      findings.push((error as Error).message);
    }
  }
  if (completion === 'user-directed') findings.push('done by request without a passing REVIEW');
  if (completion === 'unknown') findings.push('historical completion basis unknown');
  if (Array.isArray(item.blockedBy) && item.blockedBy.length)
    findings.push('unresolved dependencies: ' + item.blockedBy.join(', '));
  const residual = criteria
    .filter((c) => !['satisfied', 'superseded'].includes(c.state))
    .map((c) => c.id);
  const outputs = new Map<string, Set<string>>();
  for (const { proof } of criteria) {
    if (!proof || proof.kind !== 'engineering') continue;
    for (const path of proof.paths) {
      const branches = outputs.get(path) ?? new Set<string>();
      branches.add(jsonText([proof.base, proof.head]));
      outputs.set(path, branches);
    }
  }
  const overlaps = [...outputs]
    .filter(([, branches]) => branches.size > 1)
    .map(([path]) => path)
    .sort();
  const integrated = sha({
    revision,
    criteria: criteria.map((c) => [c.id, c.proof?.sha256]),
    overlaps,
  });
  const heads = new Set(
    criteria.filter((c) => c.proof?.kind === 'engineering').map((c) => c.proof!.head),
  );
  function qualifyActivation(proof: Proof) {
    if (overlaps.length && integration.state !== 'verified')
      throw new Refused('integration pending');
    const eligible = integration.proof;
    if (
      !outputs.size ||
      (eligible ? eligible.head !== proof.head : heads.size !== 1 || !heads.has(proof.head)) ||
      (eligible?.paths ?? [...outputs.keys()]).some((path) => !proof.paths.includes(path))
    )
      throw new Refused('activation must cover the qualified engineering candidate and head');
  }
  const stage = (kind: 'integration' | 'activation', subject: string, required: boolean) => {
    const locator = item[kind];
    let state = required ? 'pending' : 'not-selected';
    let proof: Proof | undefined;
    if (locator !== undefined) {
      try {
        const verified = verifyProof({ ...base, kind, revision: subject }, locator);
        if (residual.length) throw new Refused('outstanding acceptance prevents ' + kind);
        if (
          kind === 'integration' &&
          [...outputs.keys()].some((path) => !verified.paths.includes(path))
        )
          throw new Refused('merged-candidate verification must cover every affected output');
        if (kind === 'activation') qualifyActivation(verified);
        proof = verified;
        state = 'verified';
      } catch (error) {
        findings.push((error as Error).message);
        state = 'stale';
      }
    }
    return { revision: subject, state, proof };
  };
  const integration: { revision: string; state: string; proof?: Proof; overlaps: string[] } = {
    ...stage('integration', integrated, overlaps.length > 0),
    overlaps,
  };
  for (const row of criteria) {
    if (row.proof?.kind !== 'activation') continue;
    try {
      qualifyActivation(row.proof);
    } catch (error) {
      findings.push((error as Error).message);
      row.state = 'open';
      delete row.proof;
      residual.push(row.id);
    }
  }
  const activation = stage(
    'activation',
    sha({ integrated, integration: integration.proof?.sha256 }),
    false,
  );
  if (item.status === 'completed') {
    if (residual.length) findings.push('outstanding acceptance criteria');
    if (integration.state === 'pending')
      findings.push('merged-candidate integration evidence required');
    if (item.blockers?.length) findings.push('unresolved blockers');
  }
  return {
    checks,
    workRevision: workRevision(owner, item),
    completion,
    review,
    revision,
    criteria,
    residual,
    integration,
    activation,
    verification,
    findings,
    disposition: findings.length && item.status === 'completed' ? 'unverified' : item.status,
    nextAction: findings.length
      ? 'Reconcile current proof or reopen the affected claim.'
      : residual.length
        ? 'Verify outstanding acceptance.'
        : item.nextAction,
  };
}

/** Both stores use one transition boundary. A stale claim may be reopened without replacing its history. */
export function validateClaims(
  root: string,
  owner: string,
  prior: WorkItem | undefined,
  item: WorkItem,
  inputs: Inputs,
) {
  if (item.workType !== 'task' && item.workType !== 'defect') return;
  if (prior?.packetFile && prior.coordinationStatus === 'completed')
    prior = { ...prior, status: 'completed', phase: 'closed' };
  if (item.packetFile && item.coordinationStatus === 'completed')
    item = { ...item, status: 'completed', phase: 'closed' };
  if (
    prior &&
    closed(prior) &&
    item.status !== 'active' &&
    item.workType === 'task' &&
    ['acceptance', 'outcome', 'criteria', 'integration', 'activation', 'verification'].some(
      (field) => jsonText(prior[field]) !== jsonText(item[field]),
    )
  )
    throw new Refused('reopen before changing closed acceptance');
  if (
    prior?.workType === 'task' &&
    Array.isArray(prior.acceptance) &&
    prior.acceptance.some(
      (value) => !Array.isArray(item.acceptance) || !item.acceptance.includes(value),
    )
  )
    throw new Refused('preserve literal acceptance and supersede by an authorized amendment');
  if (
    item.workType === 'task' &&
    item.capture &&
    completionBasis(item) !== 'user-directed' &&
    (!Array.isArray(item.acceptance) || !item.acceptance.length)
  )
    throw new Refused('captured task needs explicit acceptance');
  if (
    item.status !== 'completed' &&
    item.criteria === undefined &&
    item.integration === undefined &&
    item.activation === undefined
  )
    return;
  // Direction records a disposition only. It cannot refresh, remove or validate old proof.
  if (
    completionBasis(item) === 'user-directed' ||
    (prior?.status === 'completed' &&
      item.status === 'completed' &&
      item.workType === 'task' &&
      completionBasis(item) === 'unknown')
  )
    return;
  const assessment = assessWork(root, owner, item, inputs);
  const invalid = assessment.findings.filter(
    (f) => item.status === 'completed' || !assessment.checks.unresolved.includes(f),
  );
  if (invalid.length) throw new Refused(invalid.join('; '));
}
