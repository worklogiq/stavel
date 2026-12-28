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
import { REGISTERED_RULE_IDS } from '../rules/rule-catalog.constants.js';

import {
  CONFIGURATION_ENTRYPOINT,
  object,
  ownConfigurationValue,
  parsed,
  topicFields,
  validateProfile,
} from './configuration-schema.service.js';
import { merge } from './configuration-values.service.js';
import { composePhilosophyProfiles } from './philosophy-profiles.service.js';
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

function serializationInheritance(inherited?: FrameworkConfig): FrameworkConfig {
  return {
    schemaVersion: 1,
    ...inherited,
    rules: {
      ...Object.fromEntries(REGISTERED_RULE_IDS.map((id) => [id, false])),
      ...inherited?.rules,
    },
  };
}

/** Retain authored root choices without turning inherited profile values into local policy. */
export function rootConfigurationFile(options: DirectoryConfigurationFilesOptions): Buffer {
  if (!options.previous?.profileBase && !options.inherited)
    return Buffer.from(jsonText(options.config));
  const declared = merge(
    options.previous?.kind === 'legacy-root' ? options.previous.baselineProfile : {},
    options.explicit ?? {},
    { source: 'declared root configuration', layer: 'repository' },
    {},
  );
  const policy = configurationDifference(
    serializationInheritance(options.inherited ?? options.previous?.profileBase),
    options.config,
    declared,
  );
  return Buffer.from(jsonText({ ...(policy as FrameworkConfig), schemaVersion: 1 }));
}

export function extendedDecision(record: ConfigurationDecision) {
  return Object.keys(record).some(
    (key) => !['id', 'value', 'scope', 'source', 'status', 'origin', 'declared'].includes(key),
  );
}

export function directoryConfigurationFiles(
  options: DirectoryConfigurationFilesOptions,
): Record<string, Buffer> {
  const config = validateProfile(options.config, 'directory migration', true);
  const baseline = validateProfile(options.baseline, 'directory baseline', true);
  const inherited = serializationInheritance(
    options.inherited ?? options.previous?.profileBase ?? baseline,
  );
  const configurationOnly =
    options.previous?.kind === 'configured-directory' && !options.previous.layout?.baseline;
  const baselinePath = options.previous?.layout?.baseline || 'baseline.profile.json';
  const existing =
    options.previous?.kind === 'configured-directory'
      ? fileBytes(options.previous.root, `.stavel-config/${relativeName(baselinePath)}`)
      : null;
  const sameBaseline = Boolean(
    existing && jsonText(parsed(existing, baselinePath)) === jsonText(baseline),
  );
  const snapshot = existing && sameBaseline ? existing : Buffer.from(jsonText(baseline));
  const topics: Record<string, string> = {};
  const files: Record<string, Buffer> = configurationOnly
    ? {}
    : {
        [`.stavel-config/${relativeName(baselinePath)}`]: snapshot,
      };
  const declared = merge(
    options.previous?.kind === 'legacy-root' && (options.previous.profileBase || options.inherited)
      ? options.previous.baselineProfile
      : {},
    options.explicit ?? {},
    { source: 'declared configuration', layer: 'repository' },
    {},
  );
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
    if (
      topic === 'decisions' &&
      (options.previous?.decisionSchema === 2 || previousFields.schemaVersion === 2)
    ) {
      // Ordinary configuration writers cannot issue new evidence or move lazy history.
      if (
        !priorBytes ||
        !priorPath ||
        previousFields.schemaVersion !== 2 ||
        digest(priorBytes) !== options.previous?.inputs['.stavel-config/' + priorPath] ||
        jsonText(records) !== jsonText(previousFields.decisions)
      )
        throw new Refused('Use a compatible writer for decisions schema 2');
      topics[topic] = priorPath;
      files['.stavel-config/' + priorPath] = priorBytes;
      continue;
    }
    if (topic === 'decisions' && Array.isArray(previousFields.decisions)) {
      const remaining = new Map(records.map((r) => [r.scope + ':' + r.id, r]));
      if (remaining.size !== records.length) throw new Refused('Duplicate configuration decision');
      for (const prior of previousFields.decisions as ConfigurationDecision[]) {
        if (
          extendedDecision(prior) &&
          jsonText(remaining.get(prior.scope + ':' + prior.id)) !== jsonText(prior)
        )
          throw new Refused('Use a compatible writer to revise decision metadata for ' + prior.id);
      }
    }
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
                      inherited[field],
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
      ...(!configurationOnly
        ? {
            baseline: {
              id: baseline.id ?? 'default',
              version: baseline.version ?? 1,
              path: baselinePath,
              sha256: digest(snapshot),
              ...(legacySnapshot ? { origin: 'legacy-root' } : {}),
            },
          }
        : {}),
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
  if (legacy) {
    const repository = validateProfile(
      parsed(legacy, 'planned root configuration') as unknown as FrameworkConfig,
      'planned root configuration',
      false,
    );
    if (!repository.philosophies?.packs.some((pack) => pack.profiles?.length)) return repository;
    const inherited = composePhilosophyProfiles({
      root: plan.root,
      base: { schemaVersion: 1 },
      repository,
      policy: repository.philosophies,
      inputs: {},
      provenance: {},
      readFile: bytes,
    });
    return validateProfile(
      merge(
        inherited,
        repository,
        { source: 'planned root configuration', layer: 'repository' },
        {},
      ) as FrameworkConfig,
      'planned root configuration',
      false,
    );
  }
  const entryBytes = bytes(CONFIGURATION_ENTRYPOINT);
  if (!entryBytes) return structuredClone(fallback);
  const entry = parsed(entryBytes, CONFIGURATION_ENTRYPOINT);
  const pinned =
    entry.baseline === undefined ? undefined : object(entry.baseline, 'planned baseline');
  const snapshot = pinned
    ? bytes(`.stavel-config/${relativeName(String(pinned.path))}`)
    : undefined;
  if (pinned && (!snapshot || digest(snapshot) !== pinned.sha256))
    throw new Refused('planned baseline checksum mismatch');
  const baseline = snapshot ? parsed(snapshot, 'planned baseline') : { schemaVersion: 1 };
  let repository: Record<string, unknown> = { schemaVersion: 1 };
  for (const [topic, ref] of Object.entries(object(entry.topics, 'planned topics'))) {
    if (topic === 'decisions') continue;
    const content = bytes(`.stavel-config/${relativeName(String(ref))}`);
    if (!content) throw new Refused(`planned topic is missing: ${ref}`);
    const { schemaVersion: _version, ...fields } = parsed(content, String(ref));
    repository = merge(repository, fields, { source: `planned:${ref}`, layer: 'repository' }, {});
  }
  const inherited = composePhilosophyProfiles({
    root: plan.root,
    base: baseline as FrameworkConfig,
    repository: repository as FrameworkConfig,
    policy: (repository.philosophies ?? baseline.philosophies) as FrameworkConfig['philosophies'],
    inputs: {},
    provenance: {},
    readFile: bytes,
  });
  const config = merge(
    inherited,
    repository,
    { source: 'planned repository topics', layer: 'repository' },
    {},
  );
  return validateProfile(config as FrameworkConfig, 'planned directory configuration', true);
}
