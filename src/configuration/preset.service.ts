import { activationStatus } from './activation.service.js';
import { digest, jsonText, Refused } from '../filesystem/filesystem.service.js';
import { expandSelection } from '../philosophies/manifest-validation.service.js';
import { readAcceptedPhilosophyCache } from '../philosophies/philosophy-cache.service.js';
import { readPhilosophyLock } from '../philosophies/philosophy-lock.service.js';
import { capturePhilosophySource } from '../philosophies/philosophy-source.service.js';
import type { PhilosophyAdoptionRequest } from '../philosophies/philosophy-planning.types.js';
import type { ContextPolicy } from './context-policy.service.js';
export interface PresetSelection {
  profile?: string;
  worklogiqDefaults?: boolean;
}
const hash = (value: unknown) => digest(jsonText(value));
const profile = 'worklogiq.full-lifecycle';
const obligations = ['design', 'plan', 'execute-strict', 'review', 'close'];
const gaps = [
  'plan-confirmation',
  'direct-execute',
  'vibe-consent',
  'review',
  'closure',
  'loaded-skill',
].map((control) => ({ control, state: 'unverified' }));

/** Resolve content and desired enforcement independently. Never merge a pending profile into active policy. */
export function selectPreset(
  root: string,
  options: PresetSelection,
  request?: PhilosophyAdoptionRequest,
) {
  const name = options.profile ?? request?.selectionProfile;
  if (!name && !options.worklogiqDefaults) return;
  if (typeof name !== 'string' || !name.trim()) throw new Refused('select a content profile');
  if (request?.profiles?.length)
    throw new Refused('prepare the content selection independently from profile activation');
  const source = (() => {
    if (request) {
      if (request.selectionProfile !== name)
        throw new Refused('select the named content profile in the pinned adoption request');
      const { inspection } = capturePhilosophySource(
        request.packRoot,
        request.source,
        request.selections.map((s) => s.id),
        [],
        request.kindMappings,
      );
      return {
        ...inspection,
        revision: request.source.revision,
        omissions: request.omissions ?? [],
      };
    }
    const packs = readPhilosophyLock(root).packs.filter((p) => p.selectionProfile?.id === name);
    if (packs.length !== 1)
      throw new Refused('require one locked content profile or an explicit pinned --with request');
    const pack = packs[0];
    if (
      pack.retained?.length ||
      pack.selectionProfile!.manifestSha256 !== pack.manifestSha256 ||
      pack.selectionProfile!.source.revision !== pack.source.revision
    )
      throw new Refused('align the locked selection and its content revisions separately');
    const { manifest } = readAcceptedPhilosophyCache(root, pack);
    return {
      manifest,
      contentHashes: pack.contentHashes,
      manifestSha256: pack.manifestSha256,
      revision: pack.source.revision,
      selectedIds: pack.selections.map((s) => s.id),
      omissions: pack.omissions ?? [],
    };
  })();
  const { manifest, contentHashes, manifestSha256, revision, omissions } = source;
  const { ids, omit } = expandSelection(manifest.selectionProfiles, name);
  if (
    hash(ids) !== hash([...source.selectedIds].sort()) ||
    omit.some((id) => !omissions.some((o) => o.id === id && o.reason.trim()))
  )
    throw new Refused('align all selected subjects and give reasons for omissions');
  const content = {
    pack: manifest.id,
    version: manifest.version,
    revision,
    manifestSha256,
    selection: name,
    ids,
    omissions,
    contentHashes,
  };
  const enforcement = options.worklogiqDefaults
    ? manifest.profiles?.find((p) => p.id === profile)
    : undefined;
  if (options.worklogiqDefaults && !enforcement)
    throw new Refused('missing worklogiq.full-lifecycle enforcement profile');
  const policyDigest = hash({ content, enforcement });
  const pending = enforcement
    ? ({
        profile,
        pack: manifest.id,
        selection: name,
        revision,
        manifestSha256,
        policyDigest,
      } as const)
    : undefined;
  return {
    content,
    contentDigest: hash(content),
    policyDigest,
    pending,
    selected: !!pending,
    configured: false,
    activated: false,
    effective: false,
    obligations: pending ? obligations : [],
    gaps: pending ? gaps : [],
    activation: pending ? 'blocked' : 'not-requested',
  };
}
export function presetStatus(root: string, context?: ContextPolicy, scope?: string) {
  const pending = context?.pending;
  const active = activationStatus(root, scope);
  if (!pending && !active.activated) return;
  let current = false;
  try {
    current =
      !!pending &&
      hash(selectPreset(root, { profile: pending.selection, worklogiqDefaults: true })?.pending) ===
        hash(pending);
  } catch {
    /* keep stale intent observable */
  }
  return {
    pending,
    selected: !!pending,
    configured: !!pending,
    current,
    ...active,
    priorPolicy: context?.mode ?? 'inherited',
    obligations,
    gaps: active.effective
      ? []
      : current
        ? gaps
        : [...gaps, { control: 'locked-profile', state: 'missing or changed' }],
    nextAction: active.effective
      ? 'Recheck before every affected transition'
      : 'Qualify all required controls before promotion',
  };
}
