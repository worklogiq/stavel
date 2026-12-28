import { bindPlanInputs, mutationPlan } from '../effects/effects.service.js';
import { assembleManagedSkillExport } from '../export/managed-export.service.js';
import { Refused, targetRoot } from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import type { ManagedSkillsPlan } from '../managed-skills/managed-skills.types.js';
import { planManagedSkills } from '../managed-skills/planning.service.js';
import { validatePlan } from '../planning/plan-validation.service.js';
import type {
  InitOrchestrationPlan,
  InitOrchestrationPreparation,
  PlanInitOrchestrationOptions,
} from './init-orchestration.types.js';
import {
  inspectInitOrchestration,
  repositoryAssetsRoot,
  skillsOptions,
} from './orchestration-inspection.service.js';
import { preflightInitOrchestration } from './orchestration-validation.service.js';
import { order, planSeal } from './orchestration.schema.js';

/** Prepare a reviewable envelope; neither missing choices nor preparation writes any root. */
export function planInitOrchestration(
  options: PlanInitOrchestrationOptions,
): InitOrchestrationPreparation {
  const result = composeInitOrchestration(options);
  if (result.plan) preflightInitOrchestration(result.plan);
  return result;
}

// Internal only. The CLI preflights this draft at the first preview, offer or apply boundary.
export function composeInitOrchestration(
  options: PlanInitOrchestrationOptions,
): InitOrchestrationPreparation {
  if (
    options.alignment?.confirmed !== true ||
    typeof options.alignment.instruction !== 'string' ||
    !options.alignment.instruction.trim()
  )
    throw new Refused('init orchestration requires actual aligned choices');
  const inspection = inspectInitOrchestration(options);
  if (inspection.state !== 'ready') return { ...inspection, state: inspection.state };
  const source = assembleManagedSkillExport({ sourceRoot: options.sourceRoot });
  const repositorySourceRoot = repositoryAssetsRoot(source.root);
  let repository: MigrationPlan;
  if (options.repositoryPlan) {
    validatePlan(options.repositoryPlan);
    if (targetRoot(options.repositoryPlan.root) !== inspection.root)
      throw new Refused('prepared repository plan belongs to a different root');
    const readinessInputs = { ...inspection.repository.inputs };
    // The activation descriptor owns this input and its own checked config effect.
    if (options.repositoryPlan.gitGuardActivation)
      delete readinessInputs[options.repositoryPlan.gitGuardActivation.gitConfigPath];
    repository = bindPlanInputs(options.repositoryPlan, readinessInputs);
  } else {
    if (inspection.repository.state !== 'ready')
      throw new Refused('repository no-op requires actual ready setup');
    repository = mutationPlan({
      root: inspection.root,
      alignment: options.alignment,
      changes: [],
      inputs: inspection.repository.inputs,
      version: source.version,
    });
  }
  let skills: ManagedSkillsPlan;
  try {
    skills = planManagedSkills({
      ...skillsOptions(options),
      operation: 'install',
      saveChoices: options.skills.saveChoices,
      alignment: options.alignment,
    });
  } catch (error) {
    return {
      ...inspection,
      state: 'incomplete',
      findings: [
        ...inspection.findings,
        { domain: 'skills', code: 'managed-install-refused', message: (error as Error).message },
      ],
    };
  }
  const plan: InitOrchestrationPlan = {
    kind: 'stavel-init-plan',
    schemaVersion: 1,
    id: '',
    root: inspection.root,
    sourceRoot: source.root,
    repositorySourceRoot,
    sourceInputs: source.inputs,
    sourceFingerprint: source.fingerprint,
    alignment: structuredClone(options.alignment),
    order: [...order],
    repository,
    repositoryReadiness: inspection.repository,
    skills,
    ...(options.sessionReset ? { sessionReset: structuredClone(options.sessionReset) } : {}),
  };
  plan.id = planSeal(plan);
  return { ...inspection, state: 'preview', plan };
}
