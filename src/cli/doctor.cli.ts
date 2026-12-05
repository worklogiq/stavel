import { diagnoseRepository } from '../doctor/diagnosis.service.js';
import { previewRepairs } from '../doctor/repair.service.js';
import { Refused, jsonText } from '../filesystem/filesystem.service.js';
import { applyPlan } from '../migration/migration.service.js';
import type { CliCommandContext } from './cli.types.js';
import { humanPreview } from './rendering.cli.js';

export async function runDoctorCommand(context: CliCommandContext): Promise<number> {
  const {
    values,
    flags,
    sourceRoot,
    ask,
    out,
    error,
    authorKind,
    selectedScope,
    reportProvenance,
  } = context;
  const selected = await selectedScope();
  if (!selected) return 2;
  const report = await diagnoseRepository({ root: selected, sourceRoot, scope: values.scope });
  if (ask) error(jsonText(report));
  if (
    !report.repairable.length ||
    (!flags.has('repair') &&
      !flags.has('preview') &&
      (!ask ||
        (await ask('Show a repair preview? Type preview to continue.')).trim() !== 'preview'))
  ) {
    out(jsonText(report));
    return report.mechanicalPassed ? 0 : 1;
  }
  const plan = reportProvenance(
    previewRepairs({
      root: selected,
      sourceRoot,
      report,
      alignment: {
        confirmed: true,
        instruction: values.instruction ?? 'terminal:requested-doctor-repair-preview',
      },
      kind: authorKind,
      source: values.instruction,
    }),
  );
  if (flags.has('dry-run')) {
    out(jsonText({ report, repair: { plan, preflight: applyPlan(plan, { dryRun: true }) } }));
    return 0;
  }
  if (ask) error(humanPreview(plan));
  if (flags.has('apply') && !values.instruction)
    throw new Refused(
      'headless repair application requires --instruction SOURCE for the ' +
        'accepted concrete scope',
    );
  if (
    flags.has('apply') ||
    (ask &&
      !flags.has('preview') &&
      (await ask('Apply this exact repair preview? Type apply to continue.')).trim() === 'apply')
  ) {
    const result = applyPlan(plan);
    const verification = await diagnoseRepository({
      root: selected,
      sourceRoot,
      scope: values.scope,
    });
    out(jsonText({ report, repair: { plan, result }, verification }));
    return verification.mechanicalPassed ? 0 : 1;
  }
  out(jsonText({ report, repair: { plan } }));
  return report.mechanicalPassed ? 0 : 1;
}
