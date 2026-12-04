import fs from 'node:fs';
import { checkRepository } from '../checking/checking.service.js';
import { contained, readJson } from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import { applyDecisionSessionReset } from '../guided/decision-session.service.js';
import { inspectManagedSkills } from '../managed-skills/inspection.service.js';
import { applyManagedSkills } from '../managed-skills/managed-skills.service.js';
import type { ManagedSkillsPlan } from '../managed-skills/managed-skills.types.js';
import { applyPlan, readMigrationRecoveryContext } from '../migration/migration.service.js';
import type {
  ApplyInitOrchestrationOptions,
  InitChildResult,
  InitOrchestrationPlan,
  InitOrchestrationResult,
} from './init-orchestration.types.js';
import {
  noWriter,
  preflightInitOrchestration,
  sourceCurrent,
} from './orchestration-validation.service.js';
import { order } from './orchestration.schema.js';
import { initializationReadiness } from './readiness.service.js';

export function initialChild(root: string, planId: string): InitChildResult {
  return { state: 'untouched', root, planId, changed: 0 };
}

export function childFailure(
  child: InitChildResult,
  selected: MigrationPlan,
  owner: 'migration' | 'managed-skills',
  message: string,
  managedPlan?: ManagedSkillsPlan,
): void {
  child.state = 'failed';
  child.message = message;
  child.changed = 0;
  child.fileState = 'unknown';
  const journal = `.stavel/journals/${selected.id}.json`;
  if (fs.existsSync(contained(selected.root, journal))) {
    child.journal = journal;
    child.changed = null;
    try {
      const checked = readMigrationRecoveryContext({ root: selected.root, journal });
      if (checked.plan.id === selected.id) {
        const state = readJson<{ state: string }>(contained(selected.root, journal)).state;
        child.fileState = state === 'complete' ? 'complete' : 'interrupted';
        if (state === 'complete') child.changed = selected.operations.length;
      }
    } catch {
      /* Retain uncertain recovery identity without inventing effect counts. */
    }
  }
  const guard = `.git/stavel-guards/activation-${selected.gitGuardActivation?.id}.json`;
  if (selected.gitGuardActivation && fs.existsSync(contained(selected.root, guard)))
    child.guardJournal = guard;
  child.recovery = {
    owner,
    root: selected.root,
    planId: selected.id,
    ...(child.journal ? { journal: child.journal } : {}),
    ...(managedPlan ? { managedPlan } : { repositoryPlan: selected }),
  };
}

export async function verify(
  plan: InitOrchestrationPlan,
): Promise<NonNullable<InitOrchestrationResult['verification']>> {
  const readiness = initializationReadiness({
    root: plan.root,
    sourceRoot: plan.repositorySourceRoot,
  });
  const checks = await checkRepository({ root: plan.root, sourceRoot: plan.repositorySourceRoot });
  const skills = inspectManagedSkills({
    root: plan.skills.root,
    scope: plan.skills.request.scope,
    sourceRoot: plan.skills.sourceRoot,
    hosts: plan.skills.request.hosts,
    destinations: plan.skills.request.destinations,
  });
  return { repository: { readiness, checks }, skills };
}

/** Apply each independently journaled child in visible order; never roll back a completed sibling. */
export async function applyInitOrchestration(
  plan: InitOrchestrationPlan,
  options: ApplyInitOrchestrationOptions = {},
): Promise<InitOrchestrationResult> {
  preflightInitOrchestration(plan);
  const children = {
    repository: initialChild(plan.root, plan.repository.id),
    skills: initialChild(plan.skills.root, plan.skills.plan.id),
  };
  const result: InitOrchestrationResult = {
    ok: true,
    state: options.dryRun ? 'preview' : 'unchanged',
    root: plan.root,
    order: [...order],
    children,
    findings: [],
  };
  if (plan.sessionReset) result.sessionReset = { state: 'untouched', file: plan.sessionReset.file };
  if (options.dryRun) return result;
  let active: 'repository' | 'skills' = 'repository';
  try {
    sourceCurrent(plan);
    noWriter(plan.root);
    const repositoryResult = applyPlan(plan.repository, {
      failAfterOperations: options.failAfterRepositoryOperations,
    });
    Object.assign(children.repository, {
      state:
        repositoryResult.changed || repositoryResult.gitGuards?.changed ? 'applied' : 'satisfied',
      changed: repositoryResult.changed,
      ...(repositoryResult.journal ? { journal: repositoryResult.journal } : {}),
      ...(repositoryResult.gitGuards?.journal
        ? { guardJournal: repositoryResult.gitGuards.journal }
        : {}),
    });
    const readiness = initializationReadiness({
      root: plan.root,
      sourceRoot: plan.repositorySourceRoot,
    });
    const checks = await checkRepository({
      root: plan.root,
      sourceRoot: plan.repositorySourceRoot,
    });
    if (readiness.state !== 'ready' || !checks.ok) {
      result.ok = false;
      result.state =
        children.repository.state === 'applied' ? 'applied-with-findings' : 'incomplete';
      result.findings.push({
        domain: 'repository',
        code: 'repository-verification-incomplete',
        message:
          'Repository child returned without satisfying selected readiness/checks; skill ' +
          'child remains untouched.',
      });
      result.verification = {
        repository: { readiness, checks },
        skills: inspectManagedSkills({
          root: plan.skills.root,
          scope: plan.skills.request.scope,
          sourceRoot: plan.skills.sourceRoot,
          hosts: plan.skills.request.hosts,
          destinations: plan.skills.request.destinations,
        }),
      };
      return result;
    }
    if (options.interruptAfterRepository) {
      result.ok = false;
      result.state = 'partial';
      result.findings.push({
        domain: 'orchestration',
        code: 'interrupted-between-children',
        message:
          'Repository child completed and was verified; skill child remains untouched. ' +
          'Reprepare the untouched child after verifying the completed setup.',
      });
      return result;
    }
    active = 'skills';
    sourceCurrent(plan);
    noWriter(plan.skills.root);
    const skillResult = applyManagedSkills(plan.skills, {
      failAfterOperations: options.failAfterSkillOperations,
    });
    Object.assign(children.skills, {
      state: skillResult.changed ? 'applied' : 'satisfied',
      changed: skillResult.changed,
      ...(skillResult.journal ? { journal: skillResult.journal } : {}),
    });
    result.verification = await verify(plan);
    const satisfied =
      result.verification.repository.readiness.state === 'ready' &&
      result.verification.repository.checks.ok &&
      !result.verification.skills.inputRequired &&
      !result.verification.skills.recovery &&
      result.verification.skills.installations.every((item) => item.state === 'ready');
    result.ok = satisfied;
    const anyApplied =
      children.repository.state === 'applied' || children.skills.state === 'applied';
    result.state = !satisfied
      ? anyApplied
        ? 'applied-with-findings'
        : 'incomplete'
      : anyApplied
        ? 'applied'
        : 'unchanged';
    if (!satisfied)
      result.findings.push({
        domain: 'orchestration',
        code: 'post-application-findings',
        message:
          'Selected effects ran but both domains did not pass final readiness. Preserve ' +
          'completed children and inspect their owning findings.',
      });
    if (satisfied && plan.sessionReset) {
      try {
        result.sessionReset = applyDecisionSessionReset(plan.sessionReset);
        if (result.sessionReset.state === 'cleared') result.state = 'applied';
      } catch (error) {
        const message = (error as Error).message;
        result.ok = false;
        result.state = 'applied-with-findings';
        result.sessionReset = { state: 'failed', file: plan.sessionReset.file, message };
        result.findings.push({
          domain: 'orchestration',
          code: 'session-reset-failed',
          message: `Both children remain verified/completed; selected session cleanup failed: ${message}`,
        });
      }
    }
    return result;
  } catch (error) {
    result.ok = false;
    result.state = 'partial';
    const message = (error as Error).message;
    childFailure(
      children[active],
      active === 'repository' ? plan.repository : plan.skills.plan,
      active === 'repository' ? 'migration' : 'managed-skills',
      message,
      active === 'skills' ? plan.skills : undefined,
    );
    result.findings.push({ domain: active, code: 'child-application-stopped', message });
    return result;
  }
}

export { inspectInitOrchestration } from './orchestration-inspection.service.js';

export { planInitOrchestration } from './orchestration-planning.service.js';

export { preflightInitOrchestration } from './orchestration-validation.service.js';

export type {
  InitChildResult,
  InitFinding,
  InitOrchestrationInspection,
  InitOrchestrationOptions,
  InitOrchestrationPlan,
  InitOrchestrationPreparation,
  InitOrchestrationResult,
  InitQuestion,
} from './init-orchestration.types.js';
