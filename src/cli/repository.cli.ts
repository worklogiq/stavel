import { checkContextOptions } from './context.cli.js';
import { planNavigation } from '../markdown/navigation.service.js';
import type { ScanProgress } from '../inspection/inspection.types.js';
import path from 'node:path';
import { checkRepository } from '../checking/checking.service.js';
import { plannedRepositoryConfiguration } from '../configuration/configuration-serialization.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { exportSkill } from '../export/export.service.js';
import { resolveDocumentMetadata } from '../markdown/document-metadata.service.js';
import {
  Refused,
  fileBytes,
  jsonText,
  readJson,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import { augmentGitGuardPlan } from '../git-guard/installation.service.js';
import { getQuestions } from '../inspection/questions.service.js';
import { inspectRepository } from '../inspection/repository-inspection.service.js';
import {
  applyPlan,
  readMigrationRecoveryContext,
  resumeMigration,
  rollbackMigration,
  verifyPlan,
} from '../migration/migration.service.js';
import { createPlan } from '../planning/planning.service.js';
import type { CliCommandContext } from './cli.types.js';
import { readOnlyRequested } from './arguments.cli.js';

export async function runRepositoryCommand(context: CliCommandContext): Promise<number> {
  const {
    parsed,
    values,
    flags,
    root,
    sourceRoot,
    track,
    answers,
    out,
    error,
    required,
    reportProvenance,
  } = context;
  const command = parsed.command === 'migrate' ? (parsed.subcommand ?? 'plan') : parsed.command;
  const onProgress = flags.has('progress')
    ? (event: ScanProgress): void =>
        error(
          'Scan ' +
            event.phase +
            ': ' +
            `${event.files}` +
            ' files' +
            (event.path ? ` (${event.path.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ')})` : '') +
            '\n',
        )
    : undefined;
  if (command === 'navigation') {
    if (flags.has('apply'))
      throw new Refused('save and review the navigation plan before checked apply');
    const result = planNavigation({ root, sourceRoot, instruction: values.instruction });
    if (result.plan && flags.has('dry-run')) applyPlan(result.plan, { dryRun: true });
    out(jsonText(result));
    return result.ok ? 0 : 1;
  }
  if (command === 'inspect') {
    const inspection = inspectRepository({
      root,
      track,
      sourceRoot,
      scope: values.scope,
      onProgress,
    });
    if (!values.input) out(jsonText(inspection));
    else {
      const bytes = fileBytes(inspection.root, values.input);
      if (!bytes) throw new Refused('missing document');
      const text = bytes.toString('utf8');
      if (!Buffer.from(text).equals(bytes)) throw new Refused('document requires UTF-8');
      const { raw, data, legacy, ...summary } = resolveDocumentMetadata(
        text,
        values.input,
        inspection.configuration.config.documentation,
      );
      out(jsonText({ ...summary, kind: data.kind, audience: data.audience, state: data.state }));
    }
  } else if (command === 'questions')
    out(
      jsonText(
        getQuestions({
          root,
          track,
          sourceRoot,
          answers,
          scope: values.scope,
          intentRef: values['intent-ref'],
          onProgress,
        }),
      ),
    );
  else if (command === 'plan' || command === 'bootstrap' || command === 'adopt') {
    if (!answers)
      throw new Refused(
        '--answers FILE with complete aligned decisions is required; run ' +
          'inspect and questions first',
      );
    const mode =
      parsed.command === 'migrate'
        ? 'migrate'
        : command === 'bootstrap'
          ? 'bootstrap'
          : command === 'adopt'
            ? 'adopt'
            : (values.mode ?? (track === 'greenfield' ? 'bootstrap' : 'adopt'));
    if (!['bootstrap', 'adopt', 'migrate'].includes(mode))
      throw new Refused(`invalid mode: ${mode}`);
    const basePlan = createPlan({
      root,
      name: required('name'),
      track,
      mode: mode as 'bootstrap' | 'adopt' | 'migrate',
      answers,
      sourceRoot,
      frameworkPath: values['framework-path'],
      configurationHome: values['configuration-home'] as 'root' | 'directory' | undefined,
      upgradeBaseline: flags.has('upgrade-baseline'),
    });
    const distribution = locateDistribution(sourceRoot);
    const plan = reportProvenance(
      augmentGitGuardPlan(basePlan, {
        config: plannedRepositoryConfiguration(basePlan, distribution.config),
        sourceRoot,
        upgradeRuntime: flags.has('upgrade-baseline'),
      }).plan,
    );
    out(jsonText(plan));
  } else if (command === 'apply') {
    const plan = readJson<MigrationPlan>(path.resolve(required('plan')));
    if (values.target && targetRoot(values.target) !== targetRoot(plan.root))
      throw new Refused(
        '--target conflicts with the plan repository; plans and recovery ' +
          'journals are bound to their original folder. Recreate the plan ' +
          'for the desired target.',
      );
    out(jsonText(applyPlan(reportProvenance(plan), { dryRun: readOnlyRequested(flags) })));
  } else if (command === 'resume' || command === 'rollback') {
    const journal = required('journal');
    const approval =
      values.approve && readMigrationRecoveryContext({ root, journal }).plan.decisions?.changeReview
        ? { approvedChangeReview: values.approve }
        : { approvedIssueImport: values.approve };
    const recovery = command === 'resume' ? resumeMigration : rollbackMigration;
    out(jsonText(recovery({ root, journal, ...approval })));
  } else if (command === 'verify') {
    const result = verifyPlan(readJson<MigrationPlan>(path.resolve(required('plan'))));
    out(jsonText(result));
    return result.ok ? 0 : 1;
  } else if (command === 'check') {
    const result = await checkRepository({
      root,
      sourceRoot,
      frameworkPath: values['framework-path'],
      scope: values.scope,
      managedOnly: flags.has('managed-only'),
      packetManifest: values.input,
      context: checkContextOptions(parsed),
      ...(values['work-query']
        ? {
            work: readJson<import('../work/work.types.js').WorkQuery>(
              path.resolve(values['work-query']),
            ),
          }
        : {}),
      navigation: flags.has('navigation'),
    });
    out(jsonText(result));
    return result.ok ? 0 : 1;
  } else if (command === 'export-skill')
    out(
      jsonText(
        exportSkill({ output: required('output'), sourceRoot, dryRun: readOnlyRequested(flags) }),
      ),
    );
  else throw new Refused(`unknown command: ${command}`);
  return 0;
}
