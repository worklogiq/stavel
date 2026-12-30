import { Refused, jsonText } from '../filesystem/filesystem.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { preflightPlan } from '../migration/preflight.service.js';
import type { ApplyManagedSkillsOptions, ManagedSkillsPlan } from './managed-skills.types.js';
import { planManagedSkills } from './planning.service.js';
import { validateSource, validateWrapper } from './validation.service.js';

/** Apply one anchor-root transaction. Separate user/project roots are separate outcomes. */
export function applyManagedSkills(
  wrapper: ManagedSkillsPlan,
  options: ApplyManagedSkillsOptions = {},
): ReturnType<typeof applyPlan> {
  validateWrapper(wrapper);
  validateSource(wrapper);
  preflightPlan(wrapper.plan);
  // Regenerate semantic effects from current ownership and source, preventing a resealed generic
  // child plan from bypassing the managed contract.
  const expected = planManagedSkills({
    root: wrapper.root,
    scope: wrapper.request.scope,
    sourceRoot: wrapper.sourceRoot,
    hosts: wrapper.request.hosts,
    destinations: wrapper.request.destinations,
    operation: wrapper.request.operation,
    saveChoices: wrapper.request.saveChoices,
    allowDowngrade: wrapper.request.allowDowngrade,
    alignment: wrapper.plan.alignment,
  });
  if (
    jsonText(expected.plan.operations) !== jsonText(wrapper.plan.operations) ||
    jsonText(expected.plan.inputs) !== jsonText(wrapper.plan.inputs)
  )
    throw new Refused('managed skill effects no longer match the reviewed ownership plan');
  const { plan: ignoredPlan, ...managedPlan } = wrapper;
  return applyPlan(wrapper.plan, {
    ...options,
    recoveryContext: { kind: 'stavel-managed-skills-recovery', schemaVersion: 1, managedPlan },
  });
}

export { planManagedSkillChoices, readManagedSkillChoices } from './choices.service.js';

export { inspectManagedSkills } from './inspection.service.js';

export { planManagedSkills } from './planning.service.js';

export { readManagedSkillsRecovery, recoverManagedSkills } from './recovery.service.js';

export type {
  ManagedSkillChoices,
  ManagedSkillHost,
  ManagedSkillInstallation,
  ManagedSkillReceipt,
  ManagedSkillScope,
  ManagedSkillSession,
  ManagedSkillsInspection,
  ManagedSkillsOptions,
  ManagedSkillsPlan,
} from './managed-skills.types.js';
