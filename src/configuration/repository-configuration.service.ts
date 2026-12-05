import path from 'node:path';

import {
  Refused,
  contained,
  digest,
  fileBytes,
  jsonText,
  relativeName,
  targetRoot,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import type { FrameworkConfig } from '../framework.types.js';

import {
  amend,
  definitionsFor,
  dependencies,
  overlayDefinitions,
} from './configuration-definitions.service.js';
import {
  CONFIGURATION_ENTRYPOINT,
  keys,
  object,
  ownersFor,
  parsed,
  text,
  topicFields,
  validateProfile,
} from './configuration-schema.service.js';
import { mark, merge } from './configuration-values.service.js';
import type {
  ConfigurationDecision,
  ConfigurationOrigin,
  ConfigurationScope,
  ResolveRepositoryConfigurationOptions,
  ResolvedRepositoryConfiguration,
} from './configuration.types.js';

export function resolveRepositoryConfiguration(
  options: ResolveRepositoryConfigurationOptions,
): ResolvedRepositoryConfiguration {
  const root = targetRoot(options.root);
  const inputs: Record<string, string | null> = {};
  const provenance: Record<string, ConfigurationOrigin> = {};
  const read = (name: string, required = false): Buffer | null => {
    const bytes = fileBytes(root, name);
    inputs[name] = bytes ? digest(bytes) : null;
    if (!bytes && required) throw new Refused(`missing configuration input: ${name}`);
    return bytes;
  };
  const legacy = read('stavel.config.json');
  const entryBytes = read(CONFIGURATION_ENTRYPOINT);
  if (options.upgradeBaseline && (options.explicitConfig || legacy || !entryBytes))
    throw new Refused(
      'baseline upgrade requires one configured-directory pin; migrate legacy root configuration ' +
        'first and do not combine an explicit API override',
    );
  let kind: ResolvedRepositoryConfiguration['kind'] = 'absent';
  let baselineProfile = structuredClone(options.packagedBaseline);
  let config: FrameworkConfig;
  let decisions: ConfigurationDecision[] = [];
  let layout: ResolvedRepositoryConfiguration['layout'];
  let baselineUpgrade: ResolvedRepositoryConfiguration['baselineUpgrade'];
  let baseline: ResolvedRepositoryConfiguration['baseline'] = {
    id: baselineProfile.id ?? 'default',
    version: baselineProfile.version ?? 1,
    sha256: digest(jsonText(baselineProfile)),
  };
  if (options.explicitConfig) {
    kind = 'explicit';
    config = validateProfile(options.explicitConfig, 'explicit API configuration', false);
    mark(config, '', { source: 'explicit API configuration', layer: 'explicit' }, provenance);
  } else {
    if (legacy && entryBytes)
      throw new Refused(
        `conflicting active configuration homes: stavel.config.json and ${CONFIGURATION_ENTRYPOINT}; ` +
          'use an explicit reviewed migration',
      );
    if (legacy) {
      kind = 'legacy-root';
      config = validateProfile(
        parsed(legacy, 'stavel.config.json') as unknown as FrameworkConfig,
        'stavel.config.json',
        false,
      );
      baselineProfile = structuredClone(config);
      baseline = {
        id: config.id ?? 'default',
        version: config.version ?? 1,
        sha256: digest(legacy),
        path: 'stavel.config.json',
      };
      mark(config, '', { source: 'stavel.config.json', layer: 'repository' }, provenance);
    } else if (entryBytes) {
      kind = 'configured-directory';
      const entry = parsed(entryBytes, CONFIGURATION_ENTRYPOINT);
      keys(entry, ['schemaVersion', 'baseline', 'topics'], CONFIGURATION_ENTRYPOINT);
      if (entry.schemaVersion !== 1)
        throw new Refused('unsupported configuration entrypoint schemaVersion');
      const pinned = object(entry.baseline, 'baseline');
      keys(pinned, ['id', 'version', 'path', 'sha256', 'origin'], 'baseline');
      if (pinned.origin !== undefined && pinned.origin !== 'legacy-root')
        throw new Refused('unsupported pinned baseline origin');
      text(pinned.id, 'baseline.id');
      if (
        !Number.isInteger(pinned.version) ||
        Number(pinned.version) < 1 ||
        typeof pinned.sha256 !== 'string' ||
        !/^[a-f0-9]{64}$/.test(pinned.sha256)
      )
        throw new Refused('invalid pinned baseline identity or digest');
      const ref = (value: unknown): string => {
        const local = relativeName(text(value, 'configuration reference'));
        const name = `${path.posix.dirname(CONFIGURATION_ENTRYPOINT)}/${local}`;
        contained(root, name);
        return name;
      };
      const baselinePath = ref(pinned.path);
      const bytes = read(baselinePath, true)!;
      if (digest(bytes) !== pinned.sha256)
        throw new Refused(`pinned baseline checksum mismatch: ${baselinePath}`);
      baselineProfile = validateProfile(
        parsed(bytes, baselinePath) as unknown as FrameworkConfig,
        baselinePath,
        true,
      );
      if (
        (baselineProfile.id ?? 'default') !== pinned.id ||
        (baselineProfile.version ?? 1) !== pinned.version
      )
        throw new Refused(`pinned baseline identity does not match snapshot: ${baselinePath}`);
      baseline = {
        id: String(pinned.id),
        version: Number(pinned.version),
        sha256: pinned.sha256,
        path: baselinePath,
        ...(pinned.origin === 'legacy-root' ? { origin: 'legacy-root' as const } : {}),
      };
      if (options.upgradeBaseline) {
        if (pinned.origin === 'legacy-root')
          throw new Refused(
            'legacy snapshot has no separable default/override history; review and map its standing ' +
              'choices to a selected baseline before upgrading',
          );
        const previous = baselineProfile;
        const from = baseline;
        baselineProfile = validateProfile(
          options.packagedBaseline,
          'explicit packaged baseline upgrade',
          true,
        );
        baseline = {
          id: baselineProfile.id ?? 'default',
          version: baselineProfile.version ?? 1,
          sha256: digest(jsonText(baselineProfile)),
          path: baselinePath,
        };
        baselineUpgrade = {
          from,
          to: baseline,
          changes: baselineChanges(previous, baselineProfile),
        };
      }
      config = structuredClone(baselineProfile);
      mark(
        config,
        '',
        {
          source: options.upgradeBaseline ? 'explicit packaged baseline upgrade' : baselinePath,
          layer: 'baseline',
        },
        provenance,
      );
      const topics = object(entry.topics ?? {}, 'topics');
      keys(topics, Object.keys(topicFields), 'topics');
      layout = {
        baseline: String(pinned.path),
        topics: structuredClone(topics) as Record<string, string>,
      };
      const seen = [baselinePath];
      for (const [topic, reference] of Object.entries(topics)) {
        const name = ref(reference);
        seen.push(name);
        const record = parsed(read(name, true)!, name);
        keys(record, ['schemaVersion', ...topicFields[topic]], name);
        if (record.schemaVersion !== 1)
          throw new Refused(`unsupported topic schemaVersion: ${name}`);
        if (topic === 'decisions') {
          if (!Array.isArray(record.decisions))
            throw new Refused(`decisions topic requires decisions array: ${name}`);
          decisions = structuredClone(record.decisions) as ConfigurationDecision[];
        } else {
          const { schemaVersion: _schemaVersion, ...fields } = record;
          config = merge(
            config,
            fields,
            { source: name, layer: 'repository' },
            provenance,
          ) as FrameworkConfig;
        }
      }
      validateDestinations(seen);
      config = validateProfile(config, CONFIGURATION_ENTRYPOINT, true);
    } else {
      config = validateProfile(baselineProfile, 'packaged baseline', false);
      mark(config, '', { source: 'packaged baseline', layer: 'baseline' }, provenance);
    }
  }
  const decisionIds = new Set<string>();
  for (const decision of decisions) {
    text(decision.id, 'decision.id');
    text(decision.scope, 'decision.scope');
    text(decision.source, 'decision.source');
    if (
      !['accepted', 'proposed', 'deferred'].includes(decision.status) ||
      decisionIds.has(`${decision.scope}:${decision.id}`)
    )
      throw new Refused(`invalid or duplicate configuration decision: ${decision.id}`);
    decisionIds.add(`${decision.scope}:${decision.id}`);
  }
  const checkSeeds = Object.fromEntries(
    Object.entries(config.rules ?? {}).map(([id, value]) => [
      id,
      { id, version: 1, ruleId: id, options: value },
    ]),
  );
  let definitions = overlayDefinitions(
    overlayDefinitions({ checks: checkSeeds }, options.packagedDefinitions ?? {}),
    definitionsFor(config),
  );
  amend(definitions, config.workflow?.amendments, 'repository', provenance, options.scope);
  const scopes = config.workflow?.scopes ?? [];
  if (!Array.isArray(scopes)) throw new Refused('workflow.scopes must be an array');
  const scopeIds = new Set<string>();
  const candidates: ConfigurationScope[] = [];
  for (const value of scopes) {
    const scope = object(value, 'workflow.scopes') as unknown as ConfigurationScope;
    keys(
      scope as unknown as Record<string, unknown>,
      ['id', 'path', 'configuration', 'amendments'],
      'workflow.scopes',
    );
    text(scope.id, 'scope.id');
    if (scopeIds.has(scope.id)) throw new Refused(`duplicate configuration scope: ${scope.id}`);
    scopeIds.add(scope.id);
    if (scope.path) contained(root, scope.path);
    validateProfile(scope.configuration, `scope ${scope.id}`, true);
    if (
      options.scope &&
      (scope.id === options.scope ||
        (scope.path &&
          (options.scope === scope.path || options.scope.startsWith(`${scope.path}/`))))
    )
      candidates.push(scope);
  }
  const selected = candidates.sort(
    (a, b) =>
      (b.id === options.scope ? 1e6 : (b.path?.length ?? 0)) -
      (a.id === options.scope ? 1e6 : (a.path?.length ?? 0)),
  );
  if (selected.length > 1 && selected[0].path === selected[1].path)
    throw new Refused(`ambiguous configuration scope: ${options.scope}`);
  if (selected[0]) {
    const scope = selected[0];
    config = merge(
      config,
      scope.configuration,
      { source: `scope:${scope.id}`, layer: 'scope' },
      provenance,
    ) as FrameworkConfig;
    const scopeChecks = Object.fromEntries(
      Object.entries(scope.configuration.rules ?? {}).map(([id, value]) => [
        id,
        { id, version: 1, ruleId: id, options: value },
      ]),
    );
    definitions = overlayDefinitions(
      overlayDefinitions(definitions, { checks: scopeChecks }),
      definitionsFor(scope.configuration),
    );
    amend(definitions, scope.amendments, 'scope', provenance, options.scope);
  }
  amend(definitions, options.taskAmendments, 'task', provenance, options.scope);
  dependencies(definitions);
  return {
    root,
    kind,
    config,
    baseline,
    baselineProfile,
    provenance,
    inputs,
    decisions,
    owners: ownersFor(config, root),
    definitions,
    ...(layout ? { layout } : {}),
    ...(baselineUpgrade ? { baselineUpgrade } : {}),
  };
}

function baselineChanges(
  before: unknown,
  after: unknown,
  prefix = '',
): NonNullable<ResolvedRepositoryConfiguration['baselineUpgrade']>['changes'] {
  if (jsonText(before) === jsonText(after)) return [];
  const isRecord = (value: unknown): value is Record<string, unknown> =>
    Boolean(value && typeof value === 'object' && !Array.isArray(value));
  if (isRecord(before) && isRecord(after))
    return [...new Set([...Object.keys(before), ...Object.keys(after)])]
      .sort()
      .flatMap((key) =>
        baselineChanges(before[key], after[key], prefix ? `${prefix}.${key}` : key),
      );
  return [
    {
      path: prefix,
      kind: before === undefined ? 'add' : after === undefined ? 'remove' : 'update',
      ...(before !== undefined ? { before: structuredClone(before) } : {}),
      ...(after !== undefined ? { after: structuredClone(after) } : {}),
    },
  ];
}
