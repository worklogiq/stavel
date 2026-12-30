import { placeholder } from '../artifact/role-observation.service.js';
import { headings } from '@worklogiq/mdcomposer';
import {
  digest,
  fileBytes,
  fileHash,
  relativeName,
  Refused,
} from '../filesystem/filesystem.service.js';
import { protectedReviewAuthority } from '../lifecycle/review-policy.service.js';
import { parse, plain, text } from './work.schema.js';
import { verifyInventory } from './inventory-git.service.js';

export type ProofRequest = {
  root: string;
  owner: string;
  workId: string;
  revision: string;
  kind: 'defect' | 'criterion' | 'activation' | 'integration';
  criterion?: string;
  expected?: string;
  inputs: Record<string, string | null>;
};
function substantive(value: unknown, field: string): asserts value is string {
  text(value, field);
  if (
    placeholder(value) ||
    /^(?:todo|unknown|none|pending|tbd|n\/a|true|false|placeholder)$/i.test(value.trim())
  )
    throw new Refused('unsupported proof ' + field);
}

function instant(value: unknown) {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value))
    return NaN;
  const result = Date.parse(value);
  return Number.isFinite(result) &&
    new Date(result).toISOString() === value.replace(/(?<!\.\d{3})Z$/, '.000Z')
    ? result
    : NaN;
}
function mentions(body: string, value: string) {
  const literal = value.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, '\\$&');
  return new RegExp('(?<![\\p{L}\\p{N}_@-])' + literal + '(?![\\p{L}\\p{N}_@-])', 'u').test(body);
}

/** All paths in a proof are root-relative. Bind current bytes, even for a historical decision in a draft. */
export function verifyProof(request: ProofRequest, locator: unknown) {
  const { root, inputs, revision, owner, workId, kind } = request;
  if (!plain(locator) || typeof locator.source !== 'string' || typeof locator.sha256 !== 'string')
    throw new Refused('missing version-bound proof locator');
  const source = relativeName(locator.source);
  if (source.startsWith('.verification/') || source.startsWith('.stavel/'))
    throw new Refused('work proof requires durable evidence');
  const bytes = fileBytes(root, source);
  if (!bytes || digest(bytes) !== locator.sha256)
    throw new Refused('missing or stale proof ' + source);
  inputs[source] = locator.sha256;
  const proof = parse(bytes, source);
  const type = kind === 'criterion' ? proof.kind : kind;
  if (
    typeof type !== 'string' ||
    (kind === 'criterion' &&
      !['engineering', 'decision', 'activation', 'amendment'].includes(type)) ||
    proof.kind !== type ||
    proof.schemaVersion !== 1 ||
    proof.itemId !== workId ||
    proof.capabilityId !== owner ||
    proof.revision !== revision ||
    proof.criterion !== request.criterion ||
    proof.result !== 'passed' ||
    (proof.conditional !== undefined && proof.conditional !== false)
  )
    throw new Refused('stale or mismatched proof identity, scope or result');
  substantive(proof.verifier, 'verifier');
  substantive(proof.environment, 'environment');
  if (!plain(proof.candidate) || !Object.keys(proof.candidate).length)
    throw new Refused('proof requires candidate path hashes');
  const paths = Object.keys(proof.candidate);
  for (const name of paths) {
    if (
      relativeName(name) !== name ||
      name === source ||
      typeof proof.candidate[name] !== 'string' ||
      fileHash(root, name) !== proof.candidate[name]
    )
      throw new Refused('stale candidate output ' + name);
    inputs[name] = proof.candidate[name] as string;
  }
  verifyInventory(root, [source, ...paths]);
  if (kind === 'defect') {
    if (proof.expected !== request.expected)
      throw new Refused('retest outcome differs from reported expectation');
    substantive(proof.version, 'tested version');
    substantive(proof.reproduction ?? proof.substitute, 'reproduction or justified substitute');
    if (
      !Array.isArray(proof.implementers) ||
      !proof.implementers.length ||
      proof.implementers.some(
        (id) =>
          typeof id !== 'string' ||
          !id.trim() ||
          id.trim().toLowerCase() === String(proof.verifier).trim().toLowerCase(),
      )
    )
      throw new Refused('independent retest required');
    for (const actor of proof.implementers) substantive(actor, 'implementer');
  } else {
    for (const field of ['scope', 'base', 'head']) substantive(proof[field], field);
  }
  if (type === 'decision') {
    const d = proof.decision;
    if (
      !plain(d) ||
      Object.keys(d).some(
        (key) => !['id', 'authority', 'section', 'source', 'sha256'].includes(key),
      )
    )
      throw new Refused('missing accepted decision');
    for (const field of ['id', 'authority', 'section', 'source', 'sha256'])
      substantive(d[field], field);
    const name = relativeName(String(d.source));
    const doc = fileBytes(root, name);
    if (!doc || digest(doc) !== d.sha256) throw new Refused('stale decision source');
    const content = doc.toString('utf8');
    const all = headings(content);
    const matches = all.filter(
      (h) => headings(content.slice(h.start, h.end))[0]?.slug === d.section,
    );
    const target = matches[0];
    if (matches.length !== 1 || !target || target.slug !== d.section)
      throw new Refused('missing or ambiguous accepted decision section');
    const body = content.slice(
      target.end,
      all.find((h) => h.start > target.start && h.depth <= target.depth)?.start,
    );
    if (!mentions(body, String(d.id)) || !mentions(body, String(d.authority)) || placeholder(body))
      throw new Refused('accepted decision ID or authority missing from section');
    inputs[name] = String(d.sha256);
  }
  const result = {
    source,
    sha256: locator.sha256,
    kind: type,
    paths,
    base: proof.base,
    head: proof.head,
    scope: proof.scope,
    verifier: proof.verifier,
    decision: proof.decision,
  };
  // Local assessment needs current bytes. Defect retests, activation and amendments
  // have their own, separate authority requirements.
  if (type === 'engineering' || type === 'decision' || type === 'integration')
    return { ...result, grant: undefined };
  const authority = protectedReviewAuthority(root);
  if (!authority) throw new Refused('independent review authority unavailable');
  const grants = authority.grants.filter(
    (g) =>
      plain(g) &&
      g.rule === 'work-verification' &&
      g.owner === owner &&
      g.workId === workId &&
      g.kind === type &&
      g.subject === revision,
  );
  const grant = grants[0];
  const now = Date.now();
  if (
    grants.length !== 1 ||
    !grant ||
    typeof grant.id !== 'string' ||
    !grant.id.trim() ||
    authority.grants.filter((g) => g?.id === grant.id).length !== 1 ||
    grant.stage !== 'REVIEW' ||
    grant.policy !== authority.digest ||
    grant.grantor !== proof.verifier ||
    !authority.grantors.includes(grant.grantor) ||
    grant.revoked !== false ||
    grant.source !== source ||
    grant.sha256 !== locator.sha256 ||
    !(instant(grant.from) <= now && now < instant(grant.until))
  )
    throw new Refused('independent review grant unavailable, ambiguous, revoked or stale');
  return { ...result, grant: grant.id };
}
