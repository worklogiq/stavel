import { fileBytes, digest, jsonText } from '../filesystem/filesystem.service.js';
import { fields, insist, checkScope, stringValue } from '../philosophies/concept-policy.service.js';
import { safeId, sha256 } from './execution-validation.service.js';
import { evidenceLocator, evidenceSection } from './source-reference.service.js';
import type { ProposalRevision } from './plan-confirmation.types.js';

export function validateProposal(p: ProposalRevision, pinned = false) {
  const pins = ['planDigest', 'designDigest', 'criteriaDigest'];
  fields(
    p,
    [
      'proposal',
      'packetManifest',
      'revision',
      'supersedes',
      'origin',
      'confirmationPolicy',
      'originRef',
      'intentRef',
      'project',
      'owner',
      'scope',
      'plan',
      'design',
      'criteria',
      'paths',
      'surfaces',
      'mechanisms',
      'risks',
      'effects',
      ...(pinned ? pins : []),
    ],
    'proposal',
  );
  safeId(p.proposal);
  if (p.packetManifest !== undefined) checkScope(p.packetManifest);
  checkScope(p.scope);
  insist(
    Number.isSafeInteger(p.revision) &&
      p.revision >= 1 &&
      p.revision <= 512 &&
      (p.revision === 1 ? p.supersedes === undefined : p.supersedes === p.revision - 1) &&
      ((p.origin === 'vibe' && p.confirmationPolicy === 'requester-per-revision') ||
        (p.origin === 'direct' && p.confirmationPolicy === 'independent')) &&
      [p.originRef, p.intentRef, p.owner, p.project, p.plan, p.design, p.criteria].every(
        stringValue,
      ) &&
      (!pinned || pins.every((key) => sha256(Reflect.get(p, key)))),
    'Incomplete proposal identity, origin or revision',
  );
  for (const values of [p.paths, p.surfaces, p.mechanisms, p.risks, p.effects]) {
    insist(
      Array.isArray(values) &&
        values.length &&
        values.length <= 128 &&
        values.every(stringValue) &&
        new Set(values).size === values.length,
      'Require explicit scope, surfaces, mechanisms, risks and effects',
    );
  }
  p.paths.forEach(checkScope);
  for (const name of [p.plan, p.design, p.criteria]) evidenceLocator(name);
  insist(Buffer.byteLength(jsonText(p)) <= 65536, 'Proposal too large');
}

export function follows(p: ProposalRevision, previous?: ProposalRevision) {
  insist(
    p.revision === (previous?.revision ?? 0) + 1 &&
      (!previous ||
        (p.proposal === previous.proposal &&
          p.origin === previous.origin &&
          p.originRef === previous.originRef &&
          p.project === previous.project &&
          p.owner === previous.owner &&
          p.confirmationPolicy === previous.confirmationPolicy)),
    'Conflicting proposal origin or discontinuous proposal history',
  );
}

export function sourcePin(root: string, name: string) {
  const location = evidenceLocator(name);
  const bytes = fileBytes(root, location.path);
  insist(bytes && bytes.length, 'Missing proposal source');
  const selected = location.section ? evidenceSection(bytes, location.section) : bytes;
  insist(selected.toString('utf8').trim(), 'Empty proposal evidence');
  return { path: location.path, digest: digest(selected), file: digest(bytes) };
}
