import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { Refused, digest, jsonText, targetRoot } from '../filesystem/filesystem.service.js';
import type { PolicyConfig } from '../rules/policy.types.js';
import { listRules } from '../rules/registry.service.js';
import type { LintOptions } from './lint.types.js';

/** A typed view of canonical configuration; this service discovers no policy files. */
export function resolveLintConfiguration(options: LintOptions) {
  const root = targetRoot(options.root);
  const distribution = locateDistribution(options.sourceRoot);
  const resolved = resolveRepositoryConfiguration({
    root,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
    explicitConfig: options.config,
    scope: options.scope,
    taskAmendments: options.taskAmendments,
  });
  const config = structuredClone(resolved.config) as PolicyConfig;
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
  const lint = (
    resolved.config.tooling as { lint?: { baseline?: string; ratchet?: string | false } }
  )?.lint;
  const baseline = lint?.ratchet === 'no-new-or-worse' ? lint.baseline : undefined;
  const ruleVersions = Object.fromEntries(
    available
      .filter((rule) => enabledRules.includes(rule.id))
      .map((rule) => [rule.id, rule.version]),
  );
  const policyHash = digest(
    jsonText({
      schemaVersion: 1,
      rules: config.rules,
      source: config.source,
      documentation: config.documentation,
      ignore: config.ignore,
      versions: ruleVersions,
    }),
  );
  return {
    root,
    config,
    resolved,
    enabledRules,
    baseline,
    policyHash,
    configInputs: resolved.inputs,
    ruleVersions,
  };
}
