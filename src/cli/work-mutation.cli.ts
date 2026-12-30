import { interpretationScope } from '../planning/legacy-interpretations.service.js';
import type { WorkRecoveryOptions } from '../work/work.types.js';
import path from 'node:path';
import { Refused, jsonText, readJson, targetRoot } from '../filesystem/filesystem.service.js';
import { applyWorkPlan, bindWorkPlanInputs, recoverWork } from '../work/application.service.js';
import { planWorkCreate } from '../work/creation.service.js';
import { planWorkMigration } from '../work/migration.service.js';
import { queryWork } from '../work/query.service.js';
import { planWorkUpdate } from '../work/update.service.js';
import type { WorkCreateInput, WorkPlan, WorkUpdateInput } from '../work/work.types.js';
import type { CliCommandContext } from './cli.types.js';
import type { WorkOptions } from '../work/work.types.js';
export function runWorkMutation(
  context: CliCommandContext,
  workOptions: WorkOptions,
  inputs: Record<string, string | null>,
) {
  const { parsed, values, flags, out, input, required } = context;
  const previewOnly = flags.has('dry-run') || flags.has('preview');
  const direct = parsed.subcommand === 'complete';
  const task = (itemId: string, capabilityId?: string) => {
    const report = queryWork(workOptions, { itemId, capabilityId });
    const row = report.items[0];
    if (
      report.coverage !== 'complete' ||
      report.total !== 1 ||
      row?.item.workType !== 'task' ||
      row.archived ||
      (row.item.id !== itemId && row.capabilityId + ':' + row.item.id !== itemId)
    )
      throw new Refused('Select one current TASK by exact ID with complete work coverage');
    return row;
  };
  let update: WorkUpdateInput | undefined;
  if (direct) {
    if (
      Object.keys(values).some(
        (key) => !['id', 'capability', 'target', 'scope', 'source-root', 'registry'].includes(key),
      ) ||
      [...flags].some((flag) => !['preview', 'dry-run', 'json', 'non-interactive'].includes(flag))
    )
      throw new Refused('Use work complete --id ID [--capability ID] [--preview] [--json]');
    const before = task(required('id'), values.capability);
    update = {
      itemId: before.item.id,
      capabilityId: before.capabilityId,
      source: 'CLI work complete',
      expectedRevision: before.assessment.workRevision,
      completion: 'user-directed',
      changes: { status: 'completed' },
    };
  } else if (parsed.subcommand === 'update') update = input<WorkUpdateInput>();
  if (parsed.subcommand === 'recover') {
    const interpretation = values.input
      ? input<WorkRecoveryOptions['interpretation']>()
      : undefined;
    out(jsonText(recoverWork(workOptions, { dryRun: previewOnly, interpretation })));
    return 0;
  }
  if (parsed.subcommand === 'apply') {
    const plan = readJson<WorkPlan>(path.resolve(required('plan')));
    if (
      targetRoot(plan.target) !== workOptions.target ||
      plan.registryFile !== workOptions.registryFile
    )
      throw new Refused('work plan target or registry conflicts with selected scope/policy');
    const boundScope = plan.interpretation?.options.scope ?? plan.association?.input.scope;
    if (
      values.scope !== undefined &&
      (plan.interpretation || plan.association) &&
      interpretationScope(values.scope) !== interpretationScope(boundScope)
    )
      throw new Refused('work plan conflicts with selected scope');
    out(jsonText(applyWorkPlan(plan, { dryRun: previewOnly })));
    return 0;
  }
  if (flags.has('apply') && flags.has('preview')) throw new Refused('choose --preview or --apply');
  const plan =
    parsed.subcommand === 'create'
      ? planWorkCreate(
          workOptions,
          values.input
            ? input<WorkCreateInput>()
            : {
                capabilityId: required('capability'),
                statusFile: required('status-file'),
                title: required('title'),
                owner: required('owner'),
              },
        )
      : update
        ? planWorkUpdate(workOptions, update)
        : parsed.subcommand === 'migrate'
          ? planWorkMigration(workOptions)
          : undefined;
  if (!plan) throw new Refused('unknown work operation');
  const bound = bindWorkPlanInputs(plan, inputs);
  if (!direct && !flags.has('apply')) {
    out(jsonText(bound));
    return 0;
  }
  const result = applyWorkPlan(bound, { dryRun: previewOnly });
  if (!update?.completion) {
    out(jsonText(result));
    return 0;
  }
  const { item, assessment, capabilityId } = task(update.itemId, update.capabilityId);
  if (!previewOnly && item.status !== 'completed')
    throw new Refused('TASK completion readback failed');
  const gaps = [
    ...item.blockers,
    ...(Array.isArray(item.blockedBy) ? item.blockedBy.map((id) => 'Waiting on ' + id) : []),
    ...assessment.checks.unresolved,
    ...assessment.criteria.filter((c) => assessment.residual.includes(c.id)).map((c) => c.text),
    ...assessment.findings.filter(
      (f) =>
        !assessment.checks.unresolved.includes(f) &&
        f !== 'outstanding acceptance criteria' &&
        f !== 'unresolved blockers' &&
        !f.startsWith('done by request'),
    ),
  ];
  const basis = previewOnly && result.changed ? update.completion : assessment.completion;
  out(
    !direct || flags.has('json')
      ? jsonText({
          ...result,
          capabilityId,
          id: item.id,
          status: item.status,
          completion: basis,
          implementationStatus: item.implementationStatus,
          verification: item.verification,
          blockedBy: item.blockedBy,
          assessment,
          gaps,
        })
      : (result.changed ? (previewOnly ? 'Would complete ' : 'Completed ') : 'Already completed ') +
          item.id +
          ' (' +
          (basis ?? 'unknown basis') +
          ', implementation ' +
          item.implementationStatus +
          ').' +
          (gaps.length
            ? ' Outstanding: ' +
              gaps[0].replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ') +
              (gaps.length > 1 ? ' (+' + (gaps.length - 1) + ' more)' : '')
            : '') +
          '\n',
  );
  return 0;
}
