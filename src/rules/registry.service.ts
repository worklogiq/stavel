import type { PolicyCheckOptions, RuleDescriptor } from './policy.types.js';
import path from 'node:path';
import { ruleOptions } from './document-context.service.js';
import { archiveRule, audienceRule, statesRule } from './document-lifecycle.rule.js';
import { metadataRule } from './document-metadata.rule.js';
import { namingRule } from './document-naming.rule.js';
import { impactRule } from './documentation-impact-policy.rule.js';
import { encodingRule } from './encoding-policy.rule.js';
import { imageRule } from './image-manifest-policy.rule.js';
import { lifecycleConsistencyRule } from './lifecycle-consistency.rule.js';
import type {
  PolicyConfig,
  PolicyDiagnostic,
  PolicyResult,
  RuleContext,
  RuleModule,
} from './policy.types.js';
import { readmeRule } from './readme.rule.js';
import { diagnostic } from './shared.service.js';
import { REGISTERED_RULE_IDS } from './rule-catalog.constants.js';

export const ruleModules: RuleModule[] = [
  namingRule,
  metadataRule,
  statesRule,
  audienceRule,
  archiveRule,
  readmeRule,
  encodingRule,
  impactRule,
  imageRule,
  lifecycleConsistencyRule,
];

export function listRules(): RuleDescriptor[] {
  return [
    ...ruleModules.map(({ id, version, applicability }) => ({ id, version, applicability })),
    ...REGISTERED_RULE_IDS.filter((id) => !ruleModules.some((rule) => rule.id === id)).map(
      (id) => ({
        id,
        version: 1,
        applicability: ['source-naming', 'file-length', 'line-width'].includes(id)
          ? 'Opt-in mechanical checks across configured source extensions and languages'
          : id === 'frontend-i18n-copy'
            ? 'Opt-in JSX/TSX Unicode literal-copy heuristic'
            : 'Opt-in configured JavaScript/TypeScript AST heuristics',
      }),
    ),
  ];
}

export async function checkPolicy(input: PolicyCheckOptions): Promise<PolicyResult> {
  const root = path.resolve(input.root);
  const config = (input.config ?? {}) as PolicyConfig;
  const context: RuleContext = {
    root,
    config,
    inputs: input.inputs,
    changedFiles: input.changedFiles,
  };
  const diagnostics: PolicyDiagnostic[] = [];
  for (const module of ruleModules) {
    const options = ruleOptions(config, module.id, false);
    if (!options) continue;
    try {
      for (const finding of await module.check(context, options)) diagnostics.push(finding);
    } catch (error) {
      diagnostics.push(
        diagnostic(module.id, '.', error instanceof Error ? error.message : String(error), {
          severity: 'error',
        }),
      );
    }
  }
  if (
    [
      'source-naming',
      'file-length',
      'line-width',
      'api-client-usage',
      'api-error-codes',
      'frontend-i18n-copy',
      'frontend-error-surfaces',
    ].some((id) => ruleOptions(config, id, false))
  ) {
    const { checkTypeScriptRules } = await import('./typescript.rule.js');
    for (const finding of checkTypeScriptRules(context)) diagnostics.push(finding);
  }
  diagnostics.sort(
    (a, b) =>
      (a.path ?? '').localeCompare(b.path ?? '') ||
      (a.line ?? 0) - (b.line ?? 0) ||
      a.ruleId.localeCompare(b.ruleId),
  );
  return { ok: !diagnostics.some((item) => item.severity === 'error'), diagnostics };
}
