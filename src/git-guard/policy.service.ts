import artifactCatalog from '../../config/artifacts.catalog.json' with { type: 'json' };
import decisionCatalog from '../../config/decisions.catalog.json' with { type: 'json' };
import defaultProfile from '../../config/default.profile.json' with { type: 'json' };
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { Refused } from '../filesystem/filesystem.service.js';
import type { FrameworkConfig } from '../framework.types.js';
import { gitProtectionPolicy } from './git-guard.schema.js';
import type { GitProtectionPolicy } from './git-guard.types.js';

function bundledDefinitions() {
  const questions: Record<string, any> = {};
  for (const [stage, catalog] of [
    ['adoption', decisionCatalog],
    ['artifact', artifactCatalog],
  ] as const)
    for (const candidate of catalog.questions ?? []) {
      const record = candidate as unknown as Record<string, unknown>,
        id = String(record.id);
      if (questions[id]) throw new Refused(`duplicate bundled configuration definition: ${id}`);
      questions[id] = {
        ...record,
        version: record.version ?? 1,
        questionStage: stage,
        ...(stage === 'adoption' ? { required: record.required !== false } : {}),
      };
    }
  return {
    artifacts: Object.fromEntries(
      artifactCatalog.artifacts.map((item) => [item.id, { ...item, version: item.version ?? 1 }]),
    ),
    sections: Object.fromEntries(
      artifactCatalog.sections.map((item) => [item.id, { ...item, version: item.version ?? 1 }]),
    ),
    questions,
  };
}

export function currentConfiguration(root: string) {
  return resolveRepositoryConfiguration({
    root,
    packagedBaseline: defaultProfile as unknown as FrameworkConfig,
    packagedDefinitions: bundledDefinitions(),
  });
}

export function runtimePolicy(root: string): GitProtectionPolicy {
  const selected = currentConfiguration(root);
  if (selected.kind === 'absent')
    throw new Refused(
      'Stavel guard refused: repository configuration is missing; ' +
        'restore the selected committed policy',
    );
  const policy = gitProtectionPolicy(selected.config);
  if (policy.state === 'absent')
    throw new Refused(
      'Stavel guard refused: gitProtection policy is missing; select an ' +
        'explicit policy rather than bypassing the hook',
    );
  return policy;
}
