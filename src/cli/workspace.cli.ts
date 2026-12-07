import path from 'node:path';
import { loadArtifactCatalog } from '../artifact/artifact-catalog.service.js';
import { previewArtifacts } from '../artifact/artifact-preview.service.js';
import { checkRepository } from '../checking/checking.service.js';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { diagnoseRepository } from '../doctor/diagnosis.service.js';
import { Refused, jsonText, readJson, targetRoot } from '../filesystem/filesystem.service.js';
import { planPacketArchive } from '../lifecycle/packet-archive.service.js';
import { planPacketMigration } from '../lifecycle/packet-migration.service.js';
import { planExecutionPacket } from '../lifecycle/packet-planning.service.js';
import { readExecutionPacket } from '../lifecycle/packet-reading.service.js';
import { planSliceTransition } from '../lifecycle/slice-transition.service.js';
import { planVibeCheckpoint } from '../lifecycle/vibe-checkpoint.service.js';
import { applyWorkPlan, bindWorkPlanInputs, recoverWork } from '../work/application.service.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import { planWorkCreate } from '../work/creation.service.js';
import { planWorkMigration } from '../work/migration.service.js';
import { readWork } from '../work/reader.service.js';
import { planWorkUpdate } from '../work/update.service.js';
import { planWorkArchive } from '../work/archive.service.js';
import type { WorkArchiveInput } from '../work/archive.types.js';
import type { WorkCreateInput, WorkPlan, WorkUpdateInput } from '../work/work.types.js';
import type { CliCommandContext } from './cli.types.js';

export async function runWorkspaceCommand(context: CliCommandContext): Promise<number> {
  const {
    parsed,
    values,
    flags,
    sourceRoot,
    out,
    authorKind,
    required,
    selectedScope,
    input,
    applyOrPreview,
    setConfigurationInputs,
  } = context;
  const selected = await selectedScope();
  if (!selected) return 2;
  const distribution = locateDistribution(sourceRoot);
  const resolution = resolveRepositoryConfiguration({
    root: selected,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
    scope: values.scope,
  });
  setConfigurationInputs(resolution.inputs);
  if (parsed.command === 'config') {
    if (parsed.subcommand !== 'explain') throw new Refused('use config explain');
    out(jsonText(resolution));
    return 0;
  }
  if (parsed.command === 'work') {
    const workOptions = {
      ...workOptionsForConfiguration(selected, resolution.config),
      ...(values.registry ? { registryFile: values.registry } : {}),
    };
    if (parsed.subcommand === 'archive') {
      if (values.plan)
        throw new Refused(
          'apply a saved archive preview with apply --plan FILE; recover with migrate resume/rollback --journal FILE',
        );
      if (flags.has('preview') && flags.has('apply'))
        throw new Refused('choose --preview or --apply');
      if (
        values.registry &&
        values.registry !== workOptionsForConfiguration(selected, resolution.config).registryFile
      )
        throw new Refused(
          'archive uses the effective work registry; align workflow.work.registryFile rather than overriding authority',
        );
      if (
        values.input &&
        ['id', 'capability', 'companion', 'replacement'].some((name) => values[name])
      )
        throw new Refused('select archive inputs through --input or direct options, not both');
      const selection = values.input
        ? input<WorkArchiveInput>()
        : {
            id: required('id'),
            ownerId: values.capability,
            companions: values.companion ? [values.companion] : undefined,
            replacement: values.replacement ? { id: values.replacement } : undefined,
            instruction: required('instruction'),
          };
      if (
        values.instruction &&
        selection?.instruction &&
        values.instruction !== selection.instruction
      )
        throw new Refused(
          '--instruction conflicts with archive input.instruction; select one actual source',
        );
      applyOrPreview(
        planWorkArchive({
          root: selected,
          resolution,
          sourceRoot,
          input: {
            ...selection,
            ...(values.instruction ? { instruction: values.instruction } : {}),
          },
        }),
      );
      return 0;
    }
    if (authorKind === 'agent-assisted' && parsed.subcommand !== 'list')
      throw new Refused(
        'work writers accept supported deterministic operations; ' +
          'AI-authored semantic changes need an agent-assisted ' +
          'migration/repair preview with a warning. Omit --performed-by agent ' +
          'when invoking an implemented deterministic operation; the flag ' +
          'describes transformation authorship, not the caller',
      );
    if (parsed.subcommand === 'list' || !parsed.subcommand) {
      const report = readWork(workOptions);
      out(jsonText(report));
      return report.state === 'invalid' ? 1 : 0;
    }
    if (parsed.subcommand === 'recover') {
      out(jsonText(recoverWork(workOptions, { dryRun: flags.has('dry-run') })));
      return 0;
    }
    if (parsed.subcommand === 'apply') {
      const plan = readJson<WorkPlan>(path.resolve(required('plan')));
      if (targetRoot(plan.target) !== selected || plan.registryFile !== workOptions.registryFile)
        throw new Refused('work plan target or registry conflicts with selected scope/policy');
      out(jsonText(applyWorkPlan(plan, { dryRun: flags.has('dry-run') })));
      return 0;
    }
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
        : parsed.subcommand === 'update'
          ? planWorkUpdate(workOptions, input<WorkUpdateInput>())
          : parsed.subcommand === 'migrate'
            ? planWorkMigration(workOptions)
            : undefined;
    if (!plan) throw new Refused('unknown work operation');
    const bound = bindWorkPlanInputs(plan, resolution.inputs);
    out(
      jsonText(flags.has('apply') ? applyWorkPlan(bound, { dryRun: flags.has('dry-run') }) : bound),
    );
    return 0;
  }
  if (parsed.command === 'artifacts') {
    if (parsed.subcommand === 'list' || !parsed.subcommand) {
      out(jsonText(loadArtifactCatalog(sourceRoot)));
      return 0;
    }
    if (parsed.subcommand !== 'plan') throw new Refused('unknown artifacts operation');
    const result = previewArtifacts({
      ...input<Parameters<typeof previewArtifacts>[0]>(),
      root: selected,
      resolution,
      sourceRoot,
    });
    if (result.plan && flags.has('apply')) applyOrPreview(result.plan);
    else out(jsonText(result));
    return result.ready ? 0 : 2;
  }
  const operation = parsed.subcommand;
  if (operation === 'migrate') {
    applyOrPreview(
      planPacketMigration({
        ...input<Parameters<typeof planPacketMigration>[0]>(),
        root: selected,
      }),
    );
    return 0;
  }
  if (operation === 'close') {
    const packet = readExecutionPacket(selected, required('input'));
    const verification = await diagnoseRepository({
      root: selected,
      sourceRoot,
      scope: values.scope,
    });
    out(
      jsonText({
        state: packet.closed && verification.mechanicalPassed ? 'scope-closed' : 'incomplete',
        packet,
        verification,
        note:
          'Closure validates recorded result/check/review evidence and runs ' +
          'packaged checks; it does not grant PR, merge or publication ' +
          'permission.',
      }),
    );
    return packet.closed && verification.mechanicalPassed ? 0 : 1;
  }
  if (operation === 'read') {
    out(jsonText(readExecutionPacket(selected, required('input'))));
    return 0;
  }
  if (operation === 'plan') {
    const result = planExecutionPacket({
      ...input<Parameters<typeof planExecutionPacket>[0]>(),
      root: selected,
      config: resolution.config,
      resolution,
      sourceRoot,
    });
    if (result.plan) applyOrPreview(result.plan);
    else out(jsonText(result));
    return result.state === 'input-required' ? 2 : 0;
  }
  if (operation === 'update') {
    const selectedInput = input<Parameters<typeof planSliceTransition>[0]>();
    if (selectedInput.status === 'complete') {
      const checks = await checkRepository({ root: selected, sourceRoot, scope: values.scope });
      if (!checks.ok) {
        out(jsonText({ state: 'verification-failed', checks }));
        return 1;
      }
    }
    applyOrPreview(planSliceTransition({ ...selectedInput, root: selected }));
  } else if (operation === 'archive')
    applyOrPreview(
      planPacketArchive({
        ...input<Parameters<typeof planPacketArchive>[0]>(),
        root: selected,
        config: resolution.config,
        sourceRoot,
      }),
    );
  else if (operation === 'vibe')
    applyOrPreview(
      planVibeCheckpoint({
        ...input<Parameters<typeof planVibeCheckpoint>[0]>(),
        root: selected,
      }),
    );
  else throw new Refused('unknown packet operation');
  return 0;
}
