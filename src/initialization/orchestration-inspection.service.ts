import { locateDistribution } from '../distribution/distribution.service.js';
import { assembleManagedSkillExport } from '../export/managed-export.service.js';
import { Refused, contained, fileBytes, targetRoot } from '../filesystem/filesystem.service.js';
import { inspectManagedSkills } from '../managed-skills/inspection.service.js';
import type { ManagedSkillsOptions } from '../managed-skills/managed-skills.types.js';
import type {
  InitFinding,
  InitOrchestrationInspection,
  InitOrchestrationOptions,
  InitQuestion,
} from './init-orchestration.types.js';
import { initializationReadiness } from './readiness.service.js';

export function skillsOptions(options: InitOrchestrationOptions): ManagedSkillsOptions {
  const selected = {
    ...options.skills,
    sourceRoot: options.skills.sourceRoot ?? options.sourceRoot,
  };
  if ((selected.scope ?? 'user') === 'project') {
    if (
      (selected.projectRoot && targetRoot(selected.projectRoot) !== targetRoot(options.root)) ||
      (selected.root && targetRoot(selected.root) !== targetRoot(options.root))
    )
      throw new Refused('init project skill root must match the selected repository');
    selected.projectRoot = options.root;
  }
  return selected;
}

export function repositoryAssetsRoot(completeSourceRoot: string): string {
  return locateDistribution(
    fileBytes(completeSourceRoot, 'config/assets.catalog.json')
      ? completeSourceRoot
      : contained(completeSourceRoot, 'assets/framework'),
  ).root;
}

/** Read-only readiness; missing skills selection takes priority over repository preparation. */
export function inspectInitOrchestration(
  options: InitOrchestrationOptions,
): InitOrchestrationInspection {
  const root = targetRoot(options.root);
  const source = assembleManagedSkillExport({ sourceRoot: options.sourceRoot });
  const repository = initializationReadiness({
    root,
    sourceRoot: repositoryAssetsRoot(source.root),
  });
  const skills = inspectManagedSkills(skillsOptions(options));
  if (skills.sourceFingerprint !== source.fingerprint)
    throw new Refused(
      'init repository and skill instructions/runtime must use the same complete package ' +
        'identity',
    );
  const questions: InitQuestion[] = [],
    findings: InitFinding[] = [];
  if (skills.inputRequired)
    questions.push({
      id: 'skills.hosts',
      prompt: 'Select Codex and/or Claude Code for this initialization.',
      options: ['codex', 'claude-code'],
    });
  for (const item of skills.installations) {
    if (!['ready', 'missing'].includes(item.state)) {
      const action =
        item.state === 'stale'
          ? 'Run an explicit managed skills update; init does not refresh silently.'
          : item.findings.join('; ');
      findings.push({
        domain: 'skills',
        code: item.state === 'stale' ? 'explicit-update-required' : `skill-${item.state}`,
        message: `${item.host}: ${item.state}. ${action}`,
      });
    }
  }
  if (skills.recovery)
    findings.push({
      domain: 'skills',
      code: 'recovery-required',
      message: `Recover the selected writer before initialization: ${skills.recovery.journal}`,
    });
  if (repository.state !== 'ready' && !options.repositoryPlan)
    findings.push({
      domain: 'repository',
      code:
        repository.state === 'unconfigured'
          ? 'repository-preparation-required'
          : 'repository-incomplete',
      message:
        repository.gaps.map((gap) => `${gap.id}: ${gap.message}`).join('; ') ||
        'Prepare the actual repository choices and checked child plan before application.',
    });
  return {
    state: questions.length ? 'input-required' : findings.length ? 'incomplete' : 'ready',
    root,
    repository,
    skills,
    questions,
    findings,
  };
}
