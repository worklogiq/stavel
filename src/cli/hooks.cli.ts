import path from 'node:path';
import { Refused, jsonText, readJson, targetRoot } from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import { planRepositoryGitGuards, setLocalGitGuards } from '../git-guard/controls.service.js';
import { inspectGitGuards } from '../git-guard/inspection.service.js';
import { recoverGitGuardInstallation } from '../git-guard/recovery.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { validatePlan } from '../planning/plan-validation.service.js';
import type { CliCommandContext } from './cli.types.js';
import { readOnlyRequested } from './arguments.cli.js';

export async function runHooksCommand(context: CliCommandContext): Promise<number> {
  const { parsed, values, flags, sourceRoot, out, selectedScope, reportProvenance } = context;
  if (values.scope)
    throw new Refused(
      'Git guards apply to the repository; select a project --target ' +
        'rather than a capability --scope',
    );
  const selected = await selectedScope();
  if (!selected) return 2;
  if (!parsed.subcommand || parsed.subcommand === 'inspect') {
    out(jsonText(inspectGitGuards({ root: selected, sourceRoot })));
    return 0;
  }
  const dryRun = readOnlyRequested(flags);
  if (['enable', 'disable'].includes(parsed.subcommand)) {
    if (flags.has('local') === flags.has('repo'))
      throw new Refused(
        'choose exactly one scope: --local for this checkout or --repo for committed policy',
      );
    const enabled = parsed.subcommand === 'enable';
    if (flags.has('local')) out(jsonText(setLocalGitGuards({ root: selected, enabled, dryRun })));
    else {
      const plan = reportProvenance(
        planRepositoryGitGuards({
          root: selected,
          enabled,
          alignment: {
            confirmed: true,
            instruction: values.instruction ?? `cli:hooks ${parsed.subcommand} --repo`,
          },
        }),
      );
      out(
        jsonText(
          dryRun
            ? {
                state: 'preview',
                scope: 'repository',
                plan,
                preflight: applyPlan(plan, { dryRun: true }),
              }
            : {
                scope: 'repository',
                result: applyPlan(plan),
                policy: inspectGitGuards({ root: selected, sourceRoot }),
              },
        ),
      );
    }
    return 0;
  }
  if (!['resume', 'rollback'].includes(parsed.subcommand))
    throw new Refused('use hooks inspect, enable/disable --local/--repo, resume or rollback');
  const selectedPlan = values.plan ? readJson<MigrationPlan>(path.resolve(values.plan)) : undefined;
  if (selectedPlan) {
    validatePlan(selectedPlan);
    if (targetRoot(selectedPlan.root) !== selected || !selectedPlan.gitGuardActivation)
      throw new Refused('guard recovery plan must select this target and an activation descriptor');
  }
  out(
    jsonText(
      recoverGitGuardInstallation({
        root: selected,
        mode: parsed.subcommand as 'resume' | 'rollback',
        dryRun,
        ...(selectedPlan?.gitGuardActivation
          ? { activation: selectedPlan.gitGuardActivation }
          : {}),
      }),
    ),
  );
  return 0;
}
