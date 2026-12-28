import type { MutationChange } from '../effects/effects.types.js';
import {
  fileBytes,
  fileHash,
  jsonText,
  Refused,
  relativeName,
} from '../filesystem/filesystem.service.js';
import type { PhilosophyPackPlanningOptions } from '../philosophies/philosophy-planning.types.js';
import type { ResolvedRepositoryConfiguration } from './configuration.types.js';
import { CONFIGURATION_ENTRYPOINT, parsed } from './configuration-schema.service.js';
import { validatePhilosophyConfiguration } from './philosophy-configuration.service.js';

/** Select standing policy and accepted pins in the same checked operation. */
export function philosophyProfilePolicyChanges(
  root: string,
  configuration: ResolvedRepositoryConfiguration,
  packId: string,
  options: PhilosophyPackPlanningOptions,
  projectedFiles?: ReadonlyMap<string, Buffer>,
): { changes: MutationChange[]; inputs: Record<string, string | null> } {
  if (options.profiles === undefined) return { changes: [], inputs: {} };
  const existing = configuration.config.philosophies?.packs ?? [];
  const prior = existing.find((item) => item.id === packId);
  const selected = {
    ...(prior ?? {
      id: packId,
      selections: options.selections.map(({ id, target }) => ({ id, target })),
    }),
    source: {
      repository: options.source.repository,
      ref: options.source.ref,
      ...(options.source.provider ? { provider: options.source.provider } : {}),
      ...(options.source.directory ? { directory: options.source.directory } : {}),
    },
    profiles: [...options.profiles].sort(),
  };
  const philosophies = validatePhilosophyConfiguration({
    ...configuration.config.philosophies,
    packs: [
      ...existing.filter((item) => item.id !== packId),
      ...(selected.selections.length || selected.profiles.length ? [selected] : []),
    ].sort((a, b) => a.id.localeCompare(b.id, 'en')),
  });
  const changes: MutationChange[] = [];
  const inputs: Record<string, string | null> = {};
  const read = (name: string) => projectedFiles?.get(name) ?? fileBytes(root, name);
  const change = (name: string, content: string) => {
    const pending = projectedFiles?.get(name);
    if (pending && pending.equals(Buffer.from(content))) return;
    if (pending)
      throw new Refused(
        `pending initialization profile policy differs at ${name}; select profiles before configuration serialization`,
      );
    inputs[name] = fileHash(root, name);
    changes.push({
      path: name,
      content,
      reason: 'select reviewed philosophy profiles in canonical repository policy',
    });
  };
  if (configuration.kind === 'legacy-root') {
    const bytes = read('stavel.config.json');
    if (!bytes) throw new Refused('missing active root configuration');
    change(
      'stavel.config.json',
      jsonText({ ...parsed(bytes, 'stavel.config.json'), philosophies }),
    );
  } else {
    const entryBytes = read(CONFIGURATION_ENTRYPOINT);
    const entry = entryBytes
      ? parsed(entryBytes, CONFIGURATION_ENTRYPOINT)
      : { schemaVersion: 1, topics: {} };
    const topics = { ...(entry.topics as Record<string, string>) };
    const reference = relativeName(topics.philosophies ?? 'philosophies.config.json');
    topics.philosophies = reference;
    change(`.stavel-config/${reference}`, jsonText({ schemaVersion: 1, philosophies }));
    change(CONFIGURATION_ENTRYPOINT, jsonText({ ...entry, topics }));
  }
  return { changes, inputs };
}
