import { Refused, relativeName } from '../filesystem/filesystem.service.js';
import type { FrameworkConfig } from '../framework.types.js';
import { documentKindSyntax } from '../naming/document-kinds.service.js';

import {
  keys,
  object,
  ownConfigurationValue,
  text,
  validateProfile,
} from './configuration-schema.service.js';
import type { ConfigurationOrigin } from './configuration.types.js';

export function configurationDecisionOverrides(
  decisions: Record<string, unknown>,
): Partial<FrameworkConfig> {
  const result: Record<string, unknown> = {};
  for (const [id, value] of Object.entries(decisions)) {
    if (
      !id.startsWith('configuration.') ||
      value === undefined ||
      (value &&
        typeof value === 'object' &&
        ['not-applicable', 'deferred'].includes(String((value as { status?: string }).status)))
    )
      continue;
    const field = id.slice('configuration.'.length);
    ownConfigurationValue({}, field);
    const pieces = field.split('.');
    let cursor = result;
    for (const key of pieces.slice(0, -1)) {
      if (!cursor[key] || typeof cursor[key] !== 'object' || Array.isArray(cursor[key]))
        cursor[key] = {};
      cursor = cursor[key] as Record<string, unknown>;
    }
    cursor[pieces.at(-1)!] = structuredClone(value);
  }
  return result;
}

export function mergeConfigurationOverrides(
  base: FrameworkConfig,
  override?: Partial<FrameworkConfig>,
): FrameworkConfig {
  validateProfile(base, 'configuration baseline', false);
  return validateProfile(
    merge(
      base,
      override ?? {},
      { source: 'explicit configuration', layer: 'explicit' },
      {},
    ) as FrameworkConfig,
    'configuration override',
    false,
  );
}

/** Guided augmentation adds list members while normal configuration arrays still replace. */
export function augmentDocumentationTaxonomy(
  base: FrameworkConfig,
  additions: unknown,
): FrameworkConfig {
  const selected = object(additions, 'documentation.taxonomy.customization');
  if (!Object.keys(selected).length)
    throw new Refused(
      'documentation.taxonomy.customization must describe at least one addition or override',
    );
  keys(
    selected,
    [
      'roots',
      'naming',
      'kinds',
      'states',
      'audiences',
      'defaultAudience',
      'metadata',
      'archive',
      'exceptions',
      'templateRoots',
      'ownershipRoots',
      'owners',
      'publication',
    ],
    'documentation.taxonomy.customization',
  );
  const documentation = structuredClone(selected);
  const listFields = ['roots', 'kinds', 'states', 'audiences', 'exceptions', 'templateRoots'];
  for (const field of listFields) {
    if (selected[field] === undefined) continue;
    const values = selected[field];
    if (
      !Array.isArray(values) ||
      !values.length ||
      values.some((value) => typeof value !== 'string' || !value.trim())
    )
      throw new Refused(`taxonomy customization ${field} must be a nonempty string array`);
    documentation[field] = [
      ...new Set([...((base.documentation?.[field] as string[]) ?? []), ...values]),
    ];
  }
  for (const root of [
    ...((selected.roots as string[]) ?? []),
    ...((selected.templateRoots as string[]) ?? []),
  ])
    relativeName(root);
  if (
    selected.kinds !== undefined &&
    (selected.kinds as string[]).some((kind) => !documentKindSyntax.test(kind))
  )
    throw new Refused('taxonomy document kinds must use lowercase type segments');
  if (selected.ownershipRoots !== undefined) {
    for (const [role, name] of Object.entries(
      object(selected.ownershipRoots, 'taxonomy ownershipRoots'),
    ))
      relativeName(text(name, `taxonomy ownershipRoots.${role}`));
  }
  const config = mergeConfigurationOverrides(base, { documentation });
  return validateProfile(config, 'augmented documentation taxonomy', true);
}

export function mark(
  value: unknown,
  prefix: string,
  origin: ConfigurationOrigin,
  provenance: Record<string, ConfigurationOrigin>,
): void {
  provenance[prefix] = origin;
  if (value && typeof value === 'object' && !Array.isArray(value))
    for (const [key, child] of Object.entries(value))
      mark(child, prefix ? `${prefix}.${key}` : key, origin, provenance);
}

// Object keys are merged only inside the declared profile fields. Arrays replace.
export function merge(
  base: Record<string, unknown>,
  override: Record<string, unknown>,
  origin: ConfigurationOrigin,
  provenance: Record<string, ConfigurationOrigin>,
  prefix = '',
): Record<string, unknown> {
  const result = structuredClone(base);
  // A case selection replaces the inherited identifier grammar unless its own grammar is explicit.
  if (
    prefix === 'documentation.naming' &&
    override.identifierCase !== undefined &&
    override.identifierCase !== base.identifierCase &&
    override.identifierPattern === undefined
  ) {
    delete result.identifierPattern;
    delete provenance[`${prefix}.identifierPattern`];
  }
  for (const [key, value] of Object.entries(override)) {
    if (['__proto__', 'prototype', 'constructor'].includes(key))
      throw new Refused(`unsafe configuration key: ${prefix}.${key}`);
    const name = prefix ? `${prefix}.${key}` : key;
    // An option-only overlay does not select a previously disabled rule.
    const retainDisabled =
      (prefix === 'rules' || /^source\.scopes\..+\.rules$/.test(prefix)) &&
      result[key] === false &&
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      !Object.hasOwn(value, 'enabled');
    const disabledOrigin = retainDisabled ? provenance[name] : undefined;
    if (
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      result[key] &&
      typeof result[key] === 'object' &&
      !Array.isArray(result[key])
    )
      result[key] = merge(
        result[key] as Record<string, unknown>,
        value as Record<string, unknown>,
        origin,
        provenance,
        name,
      );
    else {
      result[key] = retainDisabled
        ? { enabled: false, ...structuredClone(value) }
        : structuredClone(value);
      for (const old of Object.keys(provenance))
        if (old.startsWith(`${name}.`)) delete provenance[old];
      mark(result[key], name, origin, provenance);
      if (disabledOrigin) provenance[`${name}.enabled`] = disabledOrigin;
    }
  }
  return result;
}
