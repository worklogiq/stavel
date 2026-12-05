import type { DirectoryConfigurationFilesOptions } from './configuration.types.js';
import {
  Refused,
  digest,
  fileBytes,
  jsonText,
  relativeName,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import type { FrameworkConfig, MigrationPlan } from '../framework.types.js';

import {
  CONFIGURATION_ENTRYPOINT,
  object,
  ownConfigurationValue,
  parsed,
  topicFields,
  validateProfile,
} from './configuration-schema.service.js';
import { merge } from './configuration-values.service.js';
import type {
  ConfigurationDecision,
  ResolvedRepositoryConfiguration,
} from './configuration.types.js';

/** Serialize only policy. Editable template bodies and runtime journals keep their owners. */
function configurationDifference(base: unknown, selected: unknown, declared?: unknown): unknown {
  if (selected === undefined) return declared === undefined ? undefined : structuredClone(declared);
  if (declared === undefined && jsonText(base) === jsonText(selected)) return undefined;
  if (selected && typeof selected === 'object' && !Array.isArray(selected)) {
    const inherited =
      base && typeof base === 'object' && !Array.isArray(base)
        ? (base as Record<string, unknown>)
        : {};
    const explicit =
      declared && typeof declared === 'object' && !Array.isArray(declared)
        ? (declared as Record<string, unknown>)
        : {};
    const entries = [...new Set([...Object.keys(selected), ...Object.keys(explicit)])]
      .map(
        (key) =>
          [
            key,
            configurationDifference(
              inherited[key],
              (selected as Record<string, unknown>)[key],
              explicit[key],
            ),
          ] as const,
      )
      .filter(([, value]) => value !== undefined);
    return entries.length ? Object.fromEntries(entries) : undefined;
  }
  return structuredClone(selected);
}

export function directoryConfigurationFiles(
  options: DirectoryConfigurationFilesOptions,
): Record<string, Buffer> {
  const config = validateProfile(options.config, 'directory migration', true);
  const baseline = validateProfile(options.baseline, 'directory baseline', true);
  const baselinePath = options.previous?.layout?.baseline ?? 'baseline.profile.json';
  const existing =
    options.previous?.kind === 'configured-directory'
      ? fileBytes(options.previous.root, `.stavel-config/${relativeName(baselinePath)}`)
      : null;
  const sameBaseline = Boolean(
    existing && jsonText(parsed(existing, baselinePath)) === jsonText(baseline),
  );
  const snapshot = existing && sameBaseline ? existing : Buffer.from(jsonText(baseline));
  const topics: Record<string, string> = {};
  const files: Record<string, Buffer> = {
    [`.stavel-config/${relativeName(baselinePath)}`]: snapshot,
  };
  const declared: Record<string, unknown> = structuredClone(options.explicit ?? {});
  if (!options.previous || options.previous.kind === 'absent')
    for (const decision of options.decisions ?? []) {
      if (decision.origin !== 'explicit-answer' || !decision.id.startsWith('configuration.'))
        continue;
      const pieces = decision.id.slice('configuration.'.length).split('.');
      ownConfigurationValue({}, pieces.join('.'));
      let cursor = declared;
      for (const key of pieces.slice(0, -1)) {
        if (!cursor[key] || typeof cursor[key] !== 'object' || Array.isArray(cursor[key]))
          cursor[key] = {};
        cursor = cursor[key] as Record<string, unknown>;
      }
      cursor[pieces.at(-1)!] ??= structuredClone(decision.declared ?? decision.value);
    }
  for (const [topic, fields] of Object.entries(topicFields)) {
    const priorPath = options.previous?.layout?.topics[topic];
    const priorBytes =
      priorPath && options.previous
        ? fileBytes(options.previous.root, `.stavel-config/${relativeName(priorPath)}`)
        : null;
    const previousFields = priorBytes ? parsed(priorBytes, priorPath!) : {};
    const selectedDeclarations = merge(
      previousFields,
      declared,
      { source: 'declared configuration', layer: 'repository' },
      {},
    );
    const records = options.decisions ?? options.previous?.decisions ?? [];
    const values =
      topic === 'decisions'
        ? records.length || options.previous?.layout?.topics.decisions
          ? { decisions: records }
          : {}
        : Object.fromEntries(
            fields
              .map(
                (field) =>
                  [
                    field,
                    configurationDifference(
                      baseline[field],
                      config[field],
                      selectedDeclarations[field],
                    ),
                  ] as const,
              )
              .filter(([, value]) => value !== undefined),
          );
    // Retain an already referenced topic as an empty override rather than
    // deleting a repository file as a side effect of compact serialization.
    if (!Object.keys(values).length && !options.previous?.layout?.topics[topic]) continue;
    topics[topic] = relativeName(options.previous?.layout?.topics[topic] ?? `${topic}.config.json`);
    files[`.stavel-config/${topics[topic]}`] = Buffer.from(
      jsonText({ schemaVersion: 1, ...values }),
    );
  }
  const legacySnapshot =
    options.previous?.kind === 'legacy-root' ||
    (options.previous?.baseline.origin === 'legacy-root' && sameBaseline);
  files[CONFIGURATION_ENTRYPOINT] = Buffer.from(
    jsonText({
      schemaVersion: 1,
      baseline: {
        id: baseline.id ?? 'default',
        version: baseline.version ?? 1,
        path: baselinePath,
        sha256: digest(snapshot),
        ...(legacySnapshot ? { origin: 'legacy-root' } : {}),
      },
      topics,
    }),
  );
  validateDestinations(Object.keys(files));
  return files;
}

/** Resolve the policy bytes in a preview without applying it or losing final path mappings. */
export function plannedRepositoryConfiguration(
  plan: MigrationPlan,
  fallback: FrameworkConfig,
): FrameworkConfig {
  const bytes = (name: string): Buffer | null => {
    const operation = plan.operations.find((operation) => operation.path === name);
    if (!operation) return fileBytes(plan.root, name);
    if (operation.kind === 'delete') return null;
    if (!operation.content)
      throw new Refused(`configuration operation is missing content: ${name}`);
    const content = Buffer.from(operation.content, 'base64');
    if (digest(content) !== operation.afterHash)
      throw new Refused(`configuration operation content changed: ${name}`);
    return content;
  };
  const legacy = bytes('stavel.config.json');
  if (legacy)
    return validateProfile(
      parsed(legacy, 'planned root configuration') as unknown as FrameworkConfig,
      'planned root configuration',
      false,
    );
  const entryBytes = bytes(CONFIGURATION_ENTRYPOINT);
  if (!entryBytes) return structuredClone(fallback);
  const entry = parsed(entryBytes, CONFIGURATION_ENTRYPOINT);
  const pinned = object(entry.baseline, 'planned baseline');
  const snapshot = bytes(`.stavel-config/${relativeName(String(pinned.path))}`);
  if (!snapshot || digest(snapshot) !== pinned.sha256)
    throw new Refused('planned baseline checksum mismatch');
  let config = parsed(snapshot, 'planned baseline');
  for (const [topic, ref] of Object.entries(object(entry.topics, 'planned topics'))) {
    if (topic === 'decisions') continue;
    const content = bytes(`.stavel-config/${relativeName(String(ref))}`);
    if (!content) throw new Refused(`planned topic is missing: ${ref}`);
    const { schemaVersion: _version, ...fields } = parsed(content, String(ref));
    config = merge(config, fields, { source: `planned:${ref}`, layer: 'repository' }, {});
  }
  return validateProfile(config as FrameworkConfig, 'planned directory configuration', true);
}
