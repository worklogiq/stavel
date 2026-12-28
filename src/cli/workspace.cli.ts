import { runWorkMutation } from './work-mutation.cli.js';
import { planLegacyInterpretation } from '../planning/legacy-interpretation.service.js';
import { storyRetirement } from '../configuration/context-policy.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { activationStatus, planActivation } from '../configuration/activation.service.js';
import { inspectAssociations, planAssociation } from '../issue-tracking/associations.service.js';
import type { AssociationEdit, AssociationOptions } from '../issue-tracking/associations.types.js';
import { discoverIssueTools } from '../issue-tracking/issue-exchange.service.js';
import { loadArtifactCatalog } from '../artifact/artifact-catalog.service.js';
import { previewArtifacts } from '../artifact/artifact-preview.service.js';
import { checkRepository } from '../checking/checking.service.js';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { diagnoseRepository } from '../doctor/diagnosis.service.js';
import { Refused, jsonText } from '../filesystem/filesystem.service.js';
import { planPacketArchive } from '../lifecycle/packet-archive.service.js';
import { planPacketMigration } from '../lifecycle/packet-migration.service.js';
import { planPacketSuccessor } from '../lifecycle/successor.service.js';
import { planExecutionPacket } from '../lifecycle/packet-planning.service.js';
import { diagnoseExecutionPacket } from '../lifecycle/packet-diagnostics.service.js';
import { requireDesignReview } from '../lifecycle/review-policy.service.js';
import { readExecutionPacket } from '../lifecycle/packet-reading.service.js';
import { planSliceTransition } from '../lifecycle/slice-transition.service.js';
import { planVibeCheckpoint } from '../lifecycle/vibe-checkpoint.service.js';
import { applyWorkPlan } from '../work/application.service.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import { reviewWork } from '../work/review.service.js';
import {
  inspectLegacyReferences,
  previewLegacyMapping,
} from '../planning/legacy-inventory.service.js';
import type { LegacyMappingOptions } from '../planning/legacy-inventory.types.js';
import { queryWork } from '../work/query.service.js';
import type { WorkQuery } from '../work/work.types.js';
import { runConfigEdit } from './config-edit.cli.js';
import { presetStatus } from '../configuration/preset.service.js';
import { resolvePhilosophies } from '../philosophies/concept-resolution.service.js';
import { readWork } from '../work/reader.service.js';
import { planWorkArchive } from '../work/archive.service.js';
import type { WorkArchiveInput } from '../work/archive.types.js';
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
    if (parsed.subcommand === 'activate') {
      if (
        Object.keys(values).some((k) => !['approve', 'scope', 'target'].includes(k)) ||
        [...flags].some(
          (k) => !['json', 'apply', 'preview', 'dry-run', 'non-interactive'].includes(k),
        ) ||
        (flags.has('apply') && flags.has('preview'))
      )
        throw new Refused('Unsupported activation selection');
      const before = activationStatus(selected, values.scope);
      if (!values.approve) {
        if (flags.has('apply') || flags.has('dry-run'))
          throw new Refused('Select a protected promotion with --approve');
        out(jsonText(before));
        return 0;
      }
      const plan = planActivation({
        root: selected,
        scope: values.scope,
        approval: values.approve,
      });
      const dryRun = !flags.has('apply') || flags.has('dry-run');
      const result = applyPlan(plan, { dryRun });
      const status = activationStatus(selected, values.scope);
      out(
        jsonText({
          state: dryRun ? 'preview' : status.activation,
          status,
          result,
          planId: plan.id,
        }),
      );
      return dryRun || status.effective ? 0 : 1;
    }
    if (['status', 'edit'].includes(parsed.subcommand ?? ''))
      return runConfigEdit(context, selected);
    if (parsed.subcommand !== 'explain')
      throw new Refused('use config status, edit, activate or explain');
    const policy = resolution.config.workflow?.issueTracking;
    const options = { root: selected, sourceRoot, scope: values.scope };
    const issueRoutes = policy
      ? Object.fromEntries(
          (['idea', 'task', 'defect'] as const)
            .filter((workflow) => policy[workflow] !== undefined)
            .map((workflow) => [
              workflow,
              discoverIssueTools(
                { ...options, workflow, audience: 'public' },
                context.issueReadHost,
              ),
            ]),
        )
      : undefined;
    out(
      jsonText({
        ...resolution,
        issueRoutes,
        preset: presetStatus(selected, resolution.config.workflow?.context, values.scope),
        storyRetirement: storyRetirement(resolution.config.workflow?.stories),
        philosophyResolution: resolution.config.philosophies?.concepts
          ? resolvePhilosophies(options)
          : undefined,
      }),
    );
    return 0;
  }
  if (parsed.command === 'work') {
    const workOptions = {
      ...workOptionsForConfiguration(selected, resolution.config),
      sourceRoot,
      associationScope: values.scope,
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
    if (parsed.subcommand === 'associations' || parsed.subcommand === 'associate') {
      const edit = parsed.subcommand === 'associate';
      const allowed = ['json', 'non-interactive', 'dry-run', 'preview', ...(edit ? ['apply'] : [])];
      if (
        [...flags].some((k) => !allowed.includes(k)) ||
        Object.keys(values).some((k) => !['input', 'target', 'source-root', 'scope'].includes(k))
      )
        throw new Refused(
          'use --input for association options and --apply only for reviewed edits',
        );
      const request = values.input || edit ? input<AssociationOptions | AssociationEdit>() : {};
      if (
        !request ||
        typeof request !== 'object' ||
        Array.isArray(request) ||
        ['root', 'sourceRoot', 'scope'].some((k) => Object.hasOwn(request, k))
      )
        throw new Refused('association input must be an object without scope overrides');
      const options = { ...request, root: selected, sourceRoot, scope: values.scope };
      if (!edit) out(jsonText(inspectAssociations(options)));
      else {
        const plan = planAssociation(options as AssociationEdit);
        out(
          jsonText(
            flags.has('apply') || flags.has('dry-run')
              ? applyWorkPlan(plan, { dryRun: flags.has('dry-run') })
              : plan,
          ),
        );
      }
      return 0;
    }
    if (parsed.subcommand === 'legacy-interpret') {
      if (
        [...flags].some((k) => !['json', 'preview', 'non-interactive'].includes(k)) ||
        Object.keys(values).some((k) => !['input', 'target', 'source-root', 'scope'].includes(k))
      )
        throw new Refused(
          'preview only; use work apply --plan FILE for the reviewed interpretation',
        );
      const plan = planLegacyInterpretation(
        { root: selected, sourceRoot, scope: values.scope },
        input(),
      );
      out(jsonText(plan));
      return 0;
    }
    if (parsed.subcommand === 'legacy-inventory' || parsed.subcommand === 'legacy-preview') {
      const preview = parsed.subcommand === 'legacy-preview';
      const allowed = ['target', 'source-root', 'scope', ...(preview ? ['input'] : [])];
      if (
        [...flags].some((k) => !['json', 'dry-run', 'preview', 'non-interactive'].includes(k)) ||
        Object.keys(values).some((k) => !allowed.includes(k))
      )
        throw new Refused('legacy inventory and mapping preview are read-only');
      const options = { root: selected, sourceRoot, scope: values.scope };
      if (!preview) {
        out(jsonText(inspectLegacyReferences(options)));
        return 0;
      }
      const mapping = input<LegacyMappingOptions>();
      if (
        !mapping ||
        typeof mapping !== 'object' ||
        Array.isArray(mapping) ||
        Object.keys(mapping).some(
          (k) => !['at', 'source', 'workId', 'decision', 'references', 'destinations'].includes(k),
        )
      )
        throw new Refused('expected legacy mapping input');
      const report = previewLegacyMapping({ ...mapping, ...options });
      out(jsonText(report));
      return report.ok ? 0 : 2;
    }
    const reviewing = parsed.subcommand === 'review';
    if (authorKind === 'agent-assisted' && parsed.subcommand !== 'list' && !reviewing)
      throw new Refused(
        'work writers accept supported deterministic operations; ' +
          'AI-authored semantic changes need an agent-assisted ' +
          'migration/repair preview with a warning. Omit --performed-by agent ' +
          'when invoking an implemented deterministic operation; the flag ' +
          'describes transformation authorship, not the caller',
      );
    if (reviewing || parsed.subcommand === 'list' || !parsed.subcommand) {
      const filters = ['work-type', 'status', 'archive', 'id', 'capability'];
      if (flags.has('apply') || flags.has('repair')) throw new Refused('work list is read-only');
      if (
        reviewing ||
        values.input ||
        values.limit ||
        values.cursor ||
        filters.some((k) => values[k])
      ) {
        if (values.input && filters.some((k) => values[k]))
          throw new Refused('select work filters by input or direct options');
        const query: WorkQuery = values.input
          ? input<WorkQuery>()
          : {
              workType: values['work-type'] as WorkQuery['workType'],
              status: values.status,
              archive: values.archive as WorkQuery['archive'],
              itemId: values.id,
              capabilityId: values.capability,
            };
        if (!query || typeof query !== 'object' || Array.isArray(query))
          throw new Refused('expected work query');
        if (
          (values.limit && query.limit !== undefined) ||
          (values.cursor && query.cursor !== undefined)
        )
          throw new Refused('provide each pagination option only once');
        if (values.limit) query.limit = Number(values.limit);
        if (values.cursor) query.cursor = values.cursor;
        const report = reviewing ? reviewWork(workOptions, query) : queryWork(workOptions, query);
        out(jsonText(report));
        return report.state === 'invalid' ? 1 : 0;
      }
      const report = readWork(workOptions);
      out(jsonText(report));
      return report.state === 'invalid' ? 1 : 0;
    }
    return runWorkMutation(context, workOptions, resolution.inputs);
  }
  if (parsed.command === 'artifacts') {
    if (parsed.subcommand === 'list' || !parsed.subcommand) {
      out(jsonText(loadArtifactCatalog(sourceRoot)));
      return 0;
    }
    if (parsed.subcommand !== 'plan') throw new Refused('unknown artifacts operation');
    const request = input<Parameters<typeof previewArtifacts>[0]>();
    if (!request || typeof request !== 'object' || Array.isArray(request))
      throw new Refused('expected an artifact request');
    if (request.discoveryOnly && flags.has('apply'))
      throw new Refused('artifact discovery cannot apply changes');
    const result = previewArtifacts({
      ...request,
      facts: request.facts ?? {},
      alignment: request.alignment ?? { confirmed: false, instruction: '' },
      root: selected,
      resolution,
      sourceRoot,
    });
    if (result.plan && flags.has('apply')) applyOrPreview(result.plan);
    else out(jsonText(result));
    return result.ready ? 0 : 2;
  }
  const operation = parsed.subcommand;
  if (operation === 'supersede') {
    if (values.scope || sourceRoot)
      throw new Refused(
        'packet supersede requires the whole configured repository and installed distribution',
      );
    applyOrPreview(
      planPacketSuccessor(selected, input<Parameters<typeof planPacketSuccessor>[1]>()),
    );
    return 0;
  }
  if (operation === 'migrate') {
    applyOrPreview(
      planPacketMigration({
        ...input<Parameters<typeof planPacketMigration>[0]>(),
        documentation: resolution.config.documentation,
        root: selected,
      }),
    );
    return 0;
  }
  if (operation === 'close') {
    const packet = readExecutionPacket(selected, required('input'));
    requireDesignReview(packet.designReview);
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
  if (operation === 'read' && flags.has('diagnose')) {
    const report = diagnoseExecutionPacket(selected, required('input'), {
      limit: values.limit ? Number(values.limit) : undefined,
      cursor: values.cursor,
    });
    out(jsonText(report));
    return report.ok ? 0 : 1;
  }
  if (operation === 'read') {
    out(jsonText(readExecutionPacket(selected, required('input'))));
    return 0;
  }
  if (operation === 'plan') {
    const result = planExecutionPacket({
      ...input<Parameters<typeof planExecutionPacket>[0]>(),
      scope: values.scope,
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
    applyOrPreview(planSliceTransition({ ...selectedInput, root: selected, sourceRoot }));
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
