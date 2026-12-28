import { requiresActivation } from '../configuration/activation.service.js';
import { Refused, fileBytes } from '../filesystem/filesystem.service.js';
import { designReviewSubject } from './review-policy.service.js';
import { resolvePlanConfirmation } from './plan-confirmation.service.js';
import type { PacketManifest } from './lifecycle.types.js';

// Existing packet updates are mechanical records, never an implementation grant.
// A proposal-linked transition must retain its origin even during saved apply or resume.
export function guardPacketConsent(
  root: string,
  packetManifest: string,
  m: PacketManifest,
  preview = new Map<string, Buffer | null>(),
  sourceRoot?: string,
) {
  const active = requiresActivation(root);
  const marker = '<!-- stavel:proposal-ref ';
  const linked = (name: string) =>
    fileBytes(root, name)?.includes(marker) || preview.get(name)?.includes(marker);
  const previous = fileBytes(root, packetManifest);
  if (
    !active &&
    !m.proposalRef &&
    !process.env.STAVEL_CONFIRMATION_AUTHORITY &&
    !(previous && JSON.parse(previous.toString('utf8')).proposalRef) &&
    !(m.plan && linked(m.plan)) &&
    !m.slices.some((s) => linked(s.path))
  )
    return;
  const request = { root, packetManifest, proposalRef: m.proposalRef };
  const result = resolvePlanConfirmation({ ...request, sourceRoot });
  // Saved operations run under the installed verifier. A different preview
  // source must never qualify a subject the applying verifier cannot reproduce.
  if (sourceRoot !== undefined && result.subject !== resolvePlanConfirmation(request).subject)
    throw new Refused(
      'Proposal execution paused: selected distribution differs from runner policy',
    );
  if (
    !m.proposalRef ||
    result.proposalRef !== m.proposalRef ||
    result.execution !== 'verified' ||
    !['confirmed', 'not-required'].includes(result.state)
  )
    throw new Refused(
      'Proposal execution paused: ' +
        (result.reason ?? 'recover protected proposal lineage and authorization'),
    );
  const affected = new Set([m.macro, ...m.slices.map((s) => s.path)]);
  if (
    preview.size &&
    ([...preview.keys()].some(
      (name) => !affected.has(name) && !name.startsWith('.stavel-config/evidence/sha256/'),
    ) ||
      designReviewSubject(root, m, preview) !== designReviewSubject(root, m))
  )
    throw new Refused('Separate proposal changes from checked execution effects');
}
