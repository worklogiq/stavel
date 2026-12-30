import type { FrameworkConfig } from '../framework.types.js';
import { jsonText, Refused } from '../filesystem/filesystem.service.js';
import { validateProfile } from '../configuration/configuration-schema.service.js';
import { merge } from '../configuration/configuration-values.service.js';
import {
  mergePhilosophyProfileConfigurations,
  repositoryProfileOverrides,
} from '../configuration/philosophy-profiles.service.js';
import type { AcceptedProfileConfiguration } from '../configuration/configuration.types.js';
import { readAcceptedPhilosophyProfile } from './philosophy-cache.service.js';
import { philosophyLockPath, comparePhilosophyVersions } from './philosophy-lock.service.js';
import type {
  PhilosophyProfilePreflightOptions,
  LockedPhilosophyPack,
} from './philosophy-planning.types.js';
import type { PhilosophyPackInspection } from './philosophy-packs.types.js';
import type { SelectionReviewCandidate } from './selection-migration.service.js';

export function preflightPhilosophyProfiles(options: PhilosophyProfilePreflightOptions): void {
  const { root, configuration, lock, previous, inspection, profiles, profileIds, cachePath } =
    options;
  if (profileIds !== undefined)
    for (const profile of profiles) {
      const prior = previous?.profiles?.find((item) => item.id === profile.id);
      if (prior?.version === profile.version && prior.manifestSha256 !== profile.manifestSha256)
        throw new Refused(
          'immutable philosophy profile version changed content; select a new version',
        );
      if (
        prior &&
        comparePhilosophyVersions(profile.version, prior.version) < 0 &&
        options.allowDowngrade !== true
      )
        throw new Refused(
          'philosophy profile downgrade requires explicit allowDowngrade selection',
        );
    }
  const prospective: AcceptedProfileConfiguration[] = [];
  for (const pack of [
    ...lock.packs.filter((item) => item !== previous),
    { id: inspection.manifest.id, profiles },
  ]) {
    const selected =
      pack.id === inspection.manifest.id && profileIds !== undefined
        ? profileIds
        : (configuration.config.philosophies?.packs.find((item) => item.id === pack.id)?.profiles ??
          []);
    for (const profile of pack.profiles ?? []) {
      if (!selected.includes(profile.id)) continue;
      const fragment =
        pack.id === inspection.manifest.id && profile.cachePath === cachePath
          ? inspection.manifest.profiles!.find((item) => item.id === profile.id)!.configuration
          : readAcceptedPhilosophyProfile(root, pack.id, profile).configuration;
      prospective.push({ packId: pack.id, profile, configuration: fragment });
    }
  }
  const repository = repositoryProfileOverrides(configuration);
  const projected = mergePhilosophyProfileConfigurations({
    base: configuration.baselineProfile,
    repository,
    profiles: prospective,
    provenance: {},
  });
  validateProfile(
    merge(
      projected,
      repository,
      { source: 'repository profile preflight', layer: 'repository' },
      {},
    ) as FrameworkConfig,
    'prospective philosophy configuration',
    true,
  );
}

export function philosophyProfileReviews(
  profileIds: string[] | undefined,
  previous: LockedPhilosophyPack | undefined,
  oldProfiles: Map<string, { configuration: FrameworkConfig }>,
  inspection: PhilosophyPackInspection,
  lockHash: string | null,
): SelectionReviewCandidate[] {
  if (profileIds === undefined || !previous) return [];
  const candidates: SelectionReviewCandidate[] = [];
  for (const id of [...new Set([...oldProfiles.keys(), ...profileIds])].sort()) {
    const before = oldProfiles.get(id)?.configuration ?? null;
    const after = profileIds.includes(id)
      ? inspection.manifest.profiles!.find((item) => item.id === id)!.configuration
      : null;
    if (jsonText(before) !== jsonText(after))
      candidates.push({
        id: `profile.${id}`,
        target: philosophyLockPath,
        beforeHash: lockHash,
        content: jsonText({ profile: id, before, after }),
        reason: 'profile-enforcement-change',
      });
  }
  return candidates;
}
