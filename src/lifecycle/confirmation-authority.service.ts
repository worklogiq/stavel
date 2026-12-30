import fs from 'node:fs';
import path from 'node:path';
import { contained, digest, jsonText, targetRoot } from '../filesystem/filesystem.service.js';
import { fields, insist, stringValue } from '../philosophies/concept-policy.service.js';
import { sha256 } from './execution-validation.service.js';
import { follows, validateProposal } from './proposal-revision.service.js';
import type {
  ConfirmationAuthority,
  ConfirmationOptions,
  ProtectedProposal,
  ConsentDecision,
} from './plan-confirmation.types.js';

const instant = (value: string) =>
  stringValue(value) &&
  Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString() === value;

// Runner-selected, externally protected current state, never an option in a plan or a CLI request.
// As for design review, the host supplies authentication, write isolation and anti-rollback.
export function currentProposal(options: ConfirmationOptions) {
  const root = targetRoot(options.root);
  const name = process.env.STAVEL_CONFIRMATION_AUTHORITY;
  insist(name && path.isAbsolute(name), 'Confirmation authority unavailable');
  const file = contained(targetRoot(path.dirname(name)), path.basename(name));
  const relative = path.relative(root, file);
  insist(
    path.isAbsolute(relative) || relative.startsWith('..' + path.sep),
    'Candidate cannot supply consent',
  );
  const stat = fs.statSync(file);
  insist(stat.isFile() && stat.nlink === 1 && stat.size <= 1024 * 1024, 'Unsafe authority file');
  const bytes = fs.readFileSync(file);
  const text = new TextDecoder('utf8', { fatal: true }).decode(bytes);
  const a: ConfirmationAuthority = JSON.parse(text);
  const count = (s: string) => s.replace(/"(?:[^"\\]|\\.)*"/g, '').split(':').length;
  insist(count(text) === count(JSON.stringify(a)), 'Ambiguous authority encoding');
  fields(
    a,
    ['schemaVersion', 'repository', 'project', 'requester', 'delegates', 'records', 'decisions'],
    'confirmation authority',
  );
  insist(
    a.schemaVersion === 1 &&
      a.repository === root &&
      stringValue(a.project) &&
      stringValue(a.requester) &&
      Array.isArray(a.delegates) &&
      a.delegates.every(stringValue) &&
      Array.isArray(a.records) &&
      Array.isArray(a.decisions),
    'Invalid confirmation authority',
  );
  const histories = new Map<string, ProtectedProposal[]>();
  const origins = new Map<string, string>();
  for (const row of a.records) {
    validateProposal(row, true);
    const history = histories.get(row.proposal) ?? [];
    follows(row, history.at(-1));
    insist(
      row.project === a.project &&
        (!origins.has(row.originRef) || origins.get(row.originRef) === row.proposal),
      'Conflicting project or proposal origin',
    );
    history.push(row);
    histories.set(row.proposal, history);
    origins.set(row.originRef, row.proposal);
  }
  const sources = new Set<string>();
  for (const d of a.decisions) {
    fields(
      d,
      [
        'type',
        'proposal',
        'subject',
        'issuer',
        'source',
        'issuedAt',
        'expiresAt',
        'revoked',
        'result',
      ],
      'decision',
    );
    insist(
      (d.type === 'plan-confirmation' || d.type === 'execution') &&
        histories.has(d.proposal) &&
        sha256(d.subject) &&
        stringValue(d.issuer) &&
        stringValue(d.source) &&
        !sources.has(d.source) &&
        instant(d.issuedAt) &&
        instant(d.expiresAt) &&
        Date.parse(d.issuedAt) < Date.parse(d.expiresAt) &&
        typeof d.revoked === 'boolean' &&
        (d.result === 'approved' || d.result === 'denied'),
      'Invalid or ambiguous decision',
    );
    sources.add(d.source);
  }
  const selected = [...histories.values()].filter((history) => {
    const current = history.at(-1)!;
    if (options.proposalRef !== undefined) return current.proposal === options.proposalRef;
    if (options.packetManifest !== undefined)
      return current.packetManifest === options.packetManifest;
    return (
      (options.scope === undefined || current.scope === options.scope) &&
      (options.intentRef === undefined || current.intentRef === options.intentRef)
    );
  });
  insist(selected.length === 1, 'Explicit unambiguous proposal selection needed');
  const history = selected[0];
  const revision = history.at(-1)!;
  const decisions = a.decisions.filter((d) => d.proposal === revision.proposal);
  return {
    revision,
    history,
    decisions,
    requester: a.requester,
    delegates: a.delegates,
    stamp: digest(bytes),
  };
}

export function evaluateConsent(
  type: ConsentDecision['type'],
  authority: ReturnType<typeof currentProposal>,
  subject: string,
) {
  const choices = authority.decisions.filter((d) => d.type === type);
  const current = choices.at(-1);
  if (!current) return { reason: 'Missing ' + type + ' decision' };
  if (choices.some((d, i) => i > 0 && Date.parse(d.issuedAt) < Date.parse(choices[i - 1].issuedAt)))
    return { reason: 'Conflicting decision order' };
  if (current.subject !== subject)
    return { reason: 'Stale ' + type + ' subject; review this revision' };
  if (
    current.issuer !== authority.requester &&
    (type !== 'plan-confirmation' || !authority.delegates.includes(current.issuer))
  )
    return { reason: 'Unverified ' + type + ' issuer or delegation' };
  if (current.revoked || current.result !== 'approved')
    return { reason: 'Revoked or denied ' + type + ' decision' };
  if (Date.parse(current.issuedAt) > Date.now() || Date.parse(current.expiresAt) <= Date.now())
    return { reason: 'Expired or not yet valid ' + type + ' decision' };
  return { source: current.source };
}
export function proposalDigest(value: unknown) {
  return digest(jsonText(value));
}
