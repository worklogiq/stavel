import { historicalDefinitions } from './retired-story.service.js';
import { Refused, fileBytes } from '../filesystem/filesystem.service.js';
import type { Distribution, FrameworkConfig } from '../framework.types.js';

import { collections, keys, object, parsed, text } from './configuration-schema.service.js';
import { mark, merge } from './configuration-values.service.js';
import type {
  ConfigurationAmendment,
  ConfigurationCollection,
  ConfigurationDefinitions,
  ConfigurationOrigin,
} from './configuration.types.js';

/** One metadata registry for every adapter; template/body validation stays with artifact rendering. */
export function packagedConfigurationDefinitions(
  distribution: Distribution,
): ConfigurationDefinitions {
  const definitions: ConfigurationDefinitions = { artifacts: {}, sections: {}, questions: {} };
  const insert = (
    collection: 'artifacts' | 'sections' | 'questions',
    candidate: unknown,
    source: string,
    stage?: 'adoption' | 'artifact',
  ): void => {
    const record = object(candidate, source);
    const id = text(record.id, `${source}.id`);
    if (
      (record.version !== undefined &&
        (!Number.isInteger(record.version) || Number(record.version) < 1)) ||
      (record.required !== undefined && typeof record.required !== 'boolean')
    )
      throw new Refused(`invalid packaged definition metadata: ${id}`);
    if (stage) text(record.prompt, `${source}.${id}.prompt`);
    if (
      stage === 'artifact' &&
      (typeof record.fact !== 'string' ||
        !record.fact.trim() ||
        !Array.isArray(record.requiredFor) ||
        record.requiredFor.some((id) => typeof id !== 'string' || !id.trim()))
    )
      throw new Refused(`invalid packaged artifact question metadata: ${id}`);
    if (Object.hasOwn(definitions[collection]!, id))
      throw new Refused(`duplicate packaged definition: ${collection}.${id} (${source})`);
    definitions[collection]![id] = {
      ...structuredClone(record),
      id,
      version: record.version === undefined ? 1 : (record.version as number),
      ...(stage ? { questionStage: stage } : {}),
      ...(stage === 'adoption' ? { required: record.required !== false } : {}),
    };
  };
  const catalogBytes = fileBytes(distribution.root, 'config/artifacts.catalog.json');
  if (catalogBytes) {
    const catalog = parsed(catalogBytes, 'config/artifacts.catalog.json');
    if (
      catalog.product !== 'stavel' ||
      catalog.schemaVersion !== 1 ||
      !Number.isInteger(catalog.version) ||
      Number(catalog.version) < 1 ||
      !Array.isArray(catalog.artifacts) ||
      !Array.isArray(catalog.sections) ||
      (catalog.questions !== undefined && !Array.isArray(catalog.questions))
    )
      throw new Refused('unsupported packaged artifact metadata catalog');
    for (const collection of ['artifacts', 'sections', 'questions'] as const)
      for (const record of (catalog[collection] as unknown[]) ?? [])
        insert(
          collection,
          record,
          `config/artifacts.catalog.json#${collection}`,
          collection === 'questions' ? 'artifact' : undefined,
        );
  }
  for (const question of distribution.questions)
    insert('questions', question, 'config/decisions.catalog.json#questions', 'adoption');
  // Validate shared identity/version/requirement metadata without importing the
  // artifact service (which depends on planning) or inspecting template bodies.
  return definitionsFor({ schemaVersion: 1, workflow: { definitions } });
}

export function definitionsFor(config: FrameworkConfig): ConfigurationDefinitions {
  const definitions = object(config.workflow?.definitions ?? {}, 'workflow.definitions');
  keys(definitions, collections, 'workflow.definitions');
  for (const [collection, records] of Object.entries(definitions)) {
    for (const [id, value] of Object.entries(
      object(records, `workflow.definitions.${collection}`),
    )) {
      const record = object(value, `${collection}.${id}`);
      if (
        record.id !== id ||
        !id.trim() ||
        ['__proto__', 'constructor', 'prototype'].includes(id) ||
        (record.version !== undefined &&
          (!Number.isInteger(record.version) || Number(record.version) < 1)) ||
        (record.required !== undefined && typeof record.required !== 'boolean')
      )
        throw new Refused(`invalid stable definition: ${collection}.${id}`);
      if (
        record.dependencies !== undefined &&
        (!Array.isArray(record.dependencies) ||
          record.dependencies.some((id) => typeof id !== 'string' || !id.trim()))
      )
        throw new Refused(`invalid definition dependencies: ${collection}.${id}`);
    }
  }
  return structuredClone(definitions) as ConfigurationDefinitions;
}

export function overlayDefinitions(
  base: ConfigurationDefinitions,
  selected: ConfigurationDefinitions,
): ConfigurationDefinitions {
  for (const [collection, records] of Object.entries(selected))
    for (const [id, record] of Object.entries(records!))
      if (base[collection as ConfigurationCollection]?.[id]?.required && record.required !== true)
        throw new Refused(`configuration cannot waive required concern: ${collection}.${id}`);
  return merge(
    base,
    selected,
    { source: 'declared definitions', layer: 'repository' },
    {},
  ) as ConfigurationDefinitions;
}

export function amend(
  definitions: ConfigurationDefinitions,
  amendments: unknown,
  layer: ConfigurationOrigin['layer'],
  provenance: Record<string, ConfigurationOrigin>,
  scope?: string,
): Record<string, unknown> {
  const ruleSelections: Record<string, unknown> = {};
  if (amendments === undefined) return ruleSelections;
  if (!Array.isArray(amendments)) throw new Refused('workflow amendments must be an array');
  const touched = new Set<string>();
  const ids = new Set<string>();
  for (const candidate of amendments) {
    const record = object(candidate, 'workflow.amendments');
    keys(
      record,
      ['id', 'collection', 'target', 'action', 'value', 'reason', 'source', 'scope', 'baseVersion'],
      'workflow.amendments',
    );
    const amendment = record as unknown as ConfigurationAmendment;
    text(amendment.id, 'amendment.id');
    text(amendment.source, 'amendment.source');
    text(amendment.reason, 'amendment.reason');
    text(amendment.target, 'amendment.target');
    if (
      ['__proto__', 'constructor', 'prototype'].includes(amendment.target) ||
      (amendment.baseVersion !== undefined &&
        (!Number.isInteger(amendment.baseVersion) || amendment.baseVersion < 1))
    )
      throw new Refused(`unsafe amendment target or base version: ${amendment.id}`);
    if (
      !collections.includes(amendment.collection) ||
      !['add', 'omit', 'replace'].includes(amendment.action)
    )
      throw new Refused(`unsupported amendment: ${amendment.id}`);
    if (amendment.scope && amendment.scope !== scope) continue;
    const key = `${amendment.collection}.${amendment.target}`;
    if (ids.has(amendment.id) || touched.has(key))
      throw new Refused(`conflicting same-scope amendments at ${key}: ${amendment.id}`);
    ids.add(amendment.id);
    touched.add(key);
    const records = (definitions[amendment.collection] ??= {});
    const existing =
      records[amendment.target] ??
      (historicalDefinitions[amendment.collection]?.includes(amendment.target)
        ? { id: amendment.target, version: 1, required: false }
        : undefined);
    if (amendment.action === 'add' ? Boolean(existing) : !existing)
      throw new Refused(
        `amendment target ${amendment.action === 'add' ? 'already exists' : 'was removed or is missing'}: ${key}`,
      );
    if (amendment.baseVersion !== undefined && existing?.version !== amendment.baseVersion)
      throw new Refused(`incompatible amendment base version: ${key}`);
    if (existing?.required && (amendment.action === 'omit' || amendment.value?.required !== true))
      throw new Refused(`amendment cannot waive required concern: ${key}`);
    if (amendment.action === 'omit') delete records[amendment.target];
    else {
      if (!amendment.value || amendment.value.id !== amendment.target)
        throw new Refused(`amendment value must retain stable target ID: ${key}`);
      records[amendment.target] = structuredClone(amendment.value);
      if (amendment.collection === 'checks' && existing) {
        const prior = existing.options;
        const next = records[amendment.target].options;
        const wasDisabled =
          prior === false ||
          Boolean(
            prior &&
            typeof prior === 'object' &&
            (prior as { enabled?: boolean }).enabled === false,
          );
        const selectsEnabled =
          next === true ||
          Boolean(
            next && typeof next === 'object' && (next as { enabled?: boolean }).enabled === true,
          );
        if (wasDisabled && !selectsEnabled)
          records[amendment.target].options =
            next && typeof next === 'object' && !Array.isArray(next)
              ? { ...next, enabled: false }
              : false;
      }
    }
    const prefix = `workflow.definitions.${key}`;
    for (const old of Object.keys(provenance))
      if (old.startsWith(`${prefix}.`)) delete provenance[old];
    mark(
      amendment.action === 'omit' ? undefined : records[amendment.target],
      prefix,
      { source: amendment.source, layer },
      provenance,
    );
    const options = amendment.value?.options;
    if (
      amendment.collection === 'checks' &&
      amendment.action !== 'omit' &&
      (typeof options === 'boolean' ||
        (options &&
          typeof options === 'object' &&
          typeof (options as { enabled?: unknown }).enabled === 'boolean'))
    ) {
      const ruleId = String(amendment.value!.ruleId ?? amendment.target);
      ruleSelections[ruleId] = structuredClone(options);
      for (const old of Object.keys(provenance))
        if (old.startsWith(`rules.${ruleId}.`)) delete provenance[old];
      mark(options, `rules.${ruleId}`, { source: amendment.source, layer }, provenance);
    }
  }
  return ruleSelections;
}

export function dependencies(definitions: ConfigurationDefinitions): void {
  const ids = new Set(
    Object.entries(definitions).flatMap(([collection, records]) =>
      Object.keys(records!).map((id) => `${collection}.${id}`),
    ),
  );
  const graph = new Map<string, string[]>();
  for (const [collection, records] of Object.entries(definitions))
    for (const record of Object.values(records!))
      graph.set(
        `${collection}.${record.id}`,
        (record.dependencies ?? []).map((dependency) => {
          const id = ids.has(`${collection}.${dependency}`)
            ? `${collection}.${dependency}`
            : dependency;
          if (!ids.has(id))
            throw new Refused(
              `unmet definition dependency: ${collection}.${record.id} -> ${dependency}`,
            );
          return id;
        }),
      );
  const done = new Set<string>();
  const active = new Set<string>();
  const visit = (id: string): void => {
    if (active.has(id)) throw new Refused(`cyclic definition dependency: ${id}`);
    if (done.has(id)) return;
    active.add(id);
    for (const dependency of graph.get(id) ?? []) visit(dependency);
    active.delete(id);
    done.add(id);
  };
  for (const id of graph.keys()) visit(id);
}
