import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import {
  Refused,
  digest,
  fileBytes,
  jsonText,
  relativeName,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import type { PolicyConfig, RuleOptions } from '../rules/policy.types.js';
import { listRules } from '../rules/registry.service.js';
import { MENULOGIQ_SUFFIXES } from '../rules/source-naming.defaults.js';
import { validateLintSettings } from './lint-settings.schema.js';
import type { LintSettings } from './lint-settings.types.js';
import type { LintOptions } from './lint.types.js';

export const LINT_CONFIGURATION_FILE = 'stavel.lint.json';

/** Root lint settings are opt-in; the existing layered selection remains intact when absent. */
export function resolveLintConfiguration(options: LintOptions) {
  const root = targetRoot(options.root);
  const distribution = locateDistribution(options.sourceRoot);
  const resolved = resolveRepositoryConfiguration({
    root,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
    explicitConfig: options.config,
    scope: options.scope,
  });
  const config = structuredClone(resolved.config) as PolicyConfig;
  const bytes = fileBytes(root, LINT_CONFIGURATION_FILE);
  let settings: LintSettings | undefined;
  if (bytes) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
    } catch {
      throw new Refused(`invalid lint settings JSON: ${LINT_CONFIGURATION_FILE}`);
    }
    settings = validateLintSettings(parsed);
    applyRootSettings(config, settings);
  } else {
    // Legacy definition amendments continue to control legacy check selection.
    for (const id of Object.keys(config.rules ?? {}))
      if (!resolved.definitions.checks?.[id]) config.rules![id] = false;
    for (const definition of Object.values(resolved.definitions.checks ?? {})) {
      config.rules ??= {};
      config.rules[String(definition.ruleId ?? definition.id)] = (definition.options as
        boolean | RuleOptions) ?? { enabled: true };
    }
  }

  const available = listRules();
  const enabledRules = Object.entries(config.rules ?? {})
    .filter(
      ([, value]) => value !== false && !(typeof value === 'object' && value.enabled === false),
    )
    .map(([id]) => id)
    .sort();
  for (const id of enabledRules)
    if (!available.some((rule) => rule.id === id))
      throw new Refused(`configured lint tool is unavailable: ${id}`);
  for (const { id } of available)
    if (
      !enabledRules.includes(id) &&
      (settings || id !== 'line-width' || Object.hasOwn(config.rules ?? {}, id))
    ) {
      config.rules ??= {};
      config.rules[id] = false;
    }

  const legacy =
    (resolved.config.tooling as { lint?: { baseline?: string; ratchet?: string } } | undefined)
      ?.lint ?? {};
  if (!settings && legacy.ratchet !== undefined && legacy.ratchet !== 'no-new-or-worse')
    throw new Refused('tooling.lint.ratchet must be no-new-or-worse');
  if (!settings && legacy.ratchet && !legacy.baseline)
    throw new Refused('lint ratchet requires an explicit baseline path');
  const baseline =
    !settings && legacy.baseline !== undefined ? relativeName(legacy.baseline) : undefined;
  const policyHash = digest(
    jsonText({
      schemaVersion: 1,
      rules: config.rules,
      source: config.source,
      documentation: config.documentation,
      ignore: config.ignore,
      versions: available
        .filter((rule) => enabledRules.includes(rule.id))
        .map(({ id, version }) => ({ id, version })),
    }),
  );
  const configInputs = {
    ...resolved.inputs,
    [LINT_CONFIGURATION_FILE]: bytes ? digest(bytes) : null,
  };
  return {
    root,
    config,
    resolved,
    enabledRules,
    baseline,
    policyHash,
    settings,
    rootFile: settings,
    configInputs,
    ruleVersions: Object.fromEntries(
      available
        .filter((rule) => enabledRules.includes(rule.id))
        .map((rule) => [rule.id, rule.version]),
    ),
    configurationPath: settings ? LINT_CONFIGURATION_FILE : undefined,
  };
}

function applyRootSettings(config: PolicyConfig, settings: LintSettings): void {
  const naming = settings.naming ?? {};
  const combo = (naming.style ?? 'combo-kebab') === 'combo-kebab';
  const selectedNaming = {
    shape: naming.style === 'plain' ? ('plain' as const) : ('typed' as const),
    identifierCase: combo ? ('kebab' as const) : (naming.identifierCase ?? ('any' as const)),
    ...(combo ? { typeSegmentsCase: 'kebab' as const } : {}),
  };
  config.source = {
    roots: ['src'],
    ...settings.source,
    naming: selectedNaming,
    roles: naming.suffixes ?? [...MENULOGIQ_SUFFIXES],
  };
  config.ignore = settings.ignore ?? [];
  config.rules = { ...settings.rules };
  const rule = config.rules['source-naming'];
  if (rule !== undefined && rule !== false)
    config.rules['source-naming'] = {
      ...selectedNaming,
      allowedNames: naming.allowedNames ?? ['index', 'main', 'vite-env.d'],
      ...(rule === true ? {} : rule),
    };
}
