import type { FrameworkConfig } from '../framework.types.js';
import { fileHash, jsonText, Refused, digest } from '../filesystem/filesystem.service.js';
import { readAcceptedPhilosophyProfile } from '../philosophies/philosophy-cache.service.js';
import {
  philosophyLockPath,
  readPhilosophyLock,
  parsePhilosophyLock,
} from '../philosophies/philosophy-lock.service.js';
import type { PhilosophyConfiguration } from '../philosophies/philosophy-packs.types.js';
import { merge } from './configuration-values.service.js';
import type {
  ConfigurationOrigin,
  ResolvedRepositoryConfiguration,
  AcceptedProfileConfiguration,
} from './configuration.types.js';
export type { AcceptedProfileConfiguration } from './configuration.types.js';

/** Extract explicit repository values, excluding the resolved inherited profile layer. */
export function repositoryProfileOverrides(
  configuration: ResolvedRepositoryConfiguration,
): FrameworkConfig {
  const missing = Symbol('inherited');
  const select = (value: unknown, prefix: string): unknown => {
    if (value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length) {
      const entries = Object.entries(value)
        .map(([key, item]) => [key, select(item, prefix ? `${prefix}.${key}` : key)] as const)
        .filter(([, item]) => item !== missing);
      return entries.length ? Object.fromEntries(entries) : missing;
    }
    return ['repository', 'explicit'].includes(configuration.provenance[prefix]?.layer)
      ? structuredClone(value)
      : missing;
  };
  const result = select(configuration.config, '');
  return {
    ...(result === missing ? {} : (result as Record<string, unknown>)),
    schemaVersion: 1,
  } as FrameworkConfig;
}

/** Compose accepted offline profiles once, before repository topic overrides. */
export function composePhilosophyProfiles(options: {
  root: string;
  base: FrameworkConfig;
  repository: FrameworkConfig;
  policy?: PhilosophyConfiguration;
  inputs: Record<string, string | null>;
  provenance: Record<string, ConfigurationOrigin>;
  readFile?: (name: string) => Buffer | null;
}): FrameworkConfig {
  const { root, repository, inputs, provenance } = options;
  const pendingLock = options.readFile?.(philosophyLockPath);
  inputs[philosophyLockPath] = options.readFile
    ? pendingLock
      ? digest(pendingLock)
      : null
    : fileHash(root, philosophyLockPath);
  const lock = options.readFile
    ? parsePhilosophyLock(pendingLock ?? null)
    : readPhilosophyLock(root);
  for (const policy of options.policy?.packs ?? []) {
    if (policy.profiles === undefined) continue;
    const pack = lock.packs.find((item) => item.id === policy.id);
    const actual = (pack?.profiles ?? []).map((item) => item.id).sort();
    if (jsonText(actual) !== jsonText([...policy.profiles].sort()))
      throw new Refused(
        `philosophy profile selection is not accepted in the lock: ${policy.id}; ` +
          'preview and apply an explicit philosophy adoption/update',
      );
  }
  const profiles: AcceptedProfileConfiguration[] = [];
  for (const pack of [...lock.packs].sort((a, b) => a.id.localeCompare(b.id, 'en'))) {
    const selected = options.policy?.packs.find((item) => item.id === pack.id)?.profiles ?? [];
    for (const profile of [...(pack.profiles ?? [])].sort((a, b) =>
      a.id.localeCompare(b.id, 'en'),
    )) {
      if (!selected.includes(profile.id)) continue;
      const accepted = readAcceptedPhilosophyProfile(root, pack.id, profile, options.readFile);
      Object.assign(inputs, accepted.inputs);
      profiles.push({ packId: pack.id, profile, configuration: accepted.configuration });
    }
  }
  return mergePhilosophyProfileConfigurations({
    base: options.base,
    repository,
    profiles,
    provenance,
  });
}

/** The planner qualifies prospective accepted bytes through exactly the resolver's composition. */
export function mergePhilosophyProfileConfigurations(options: {
  base: FrameworkConfig;
  repository: FrameworkConfig;
  profiles: AcceptedProfileConfiguration[];
  provenance: Record<string, ConfigurationOrigin>;
}): FrameworkConfig {
  const { repository, provenance } = options;
  let config = structuredClone(options.base);
  const leaves = new Map<string, { path: string[]; value: unknown; source: string }>();
  const resolved = (pieces: string[]): boolean => {
    let selected: unknown = repository;
    for (const piece of pieces) {
      if (
        !selected ||
        typeof selected !== 'object' ||
        Array.isArray(selected) ||
        !Object.hasOwn(selected, piece)
      )
        return false;
      selected = (selected as Record<string, unknown>)[piece];
    }
    return !(selected && typeof selected === 'object' && !Array.isArray(selected));
  };
  const inspect = (value: unknown, pieces: string[], source: string) => {
    const prefix = pieces.join('.');
    if (value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length) {
      for (const [key, child] of Object.entries(value)) {
        if (['__proto__', 'constructor', 'prototype'].includes(key))
          throw new Refused('unsafe philosophy profile configuration key');
        if (key === 'schemaVersion' && !pieces.length) continue;
        inspect(child, [...pieces, key], source);
      }
      return;
    }
    for (const previous of leaves.values()) {
      const overlap =
        previous.path.every((piece, i) => piece === pieces[i]) ||
        pieces.every((piece, i) => piece === previous.path[i]);
      if (
        overlap &&
        jsonText(previous.value) !== jsonText(value) &&
        !resolved(pieces) &&
        !resolved(previous.path)
      )
        throw new Refused(
          `conflicting philosophy profiles at ${prefix}: ${previous.source} and ${source}; ` +
            'resolve explicitly in repository configuration',
        );
    }
    leaves.set(JSON.stringify(pieces), { path: pieces, value, source });
  };
  for (const accepted of [...options.profiles].sort((a, b) =>
    `${a.packId}/${a.profile.id}`.localeCompare(`${b.packId}/${b.profile.id}`, 'en'),
  )) {
    const { profile } = accepted;
    const source = `philosophy:${accepted.packId}/${profile.id}@${profile.version}:${profile.source.revision}`;
    inspect(accepted.configuration, [], source);
    config = merge(
      config,
      accepted.configuration,
      { source, layer: 'philosophy' },
      provenance,
    ) as FrameworkConfig;
  }
  return config;
}
