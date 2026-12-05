import path from 'node:path';
import { assembleManagedSkillExport } from '../export/managed-export.service.js';
import {
  Refused,
  contained,
  fileBytes,
  fileHash,
  jsonText,
} from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import { preflightDecisionSessionReset } from '../guided/decision-session.service.js';
import { applyManagedSkills } from '../managed-skills/managed-skills.service.js';
import { applyPlan } from '../migration/migration.service.js';
import type {
  InitOrchestrationPlan,
  PreflightInitOrchestrationResult,
} from './init-orchestration.types.js';
import { repositoryAssetsRoot } from './orchestration-inspection.service.js';
import { validateWrapper } from './orchestration.schema.js';
import { initializationReadiness } from './readiness.service.js';

export function sourceCurrent(plan: InitOrchestrationPlan): void {
  for (const [name, expected] of Object.entries(plan.sourceInputs))
    if (fileHash(plan.sourceRoot, name) !== expected)
      throw new Refused(`init source changed since preview: ${name}`);
  const actual = assembleManagedSkillExport({ sourceRoot: plan.sourceRoot });
  if (
    actual.fingerprint !== plan.sourceFingerprint ||
    jsonText(actual.inputs) !== jsonText(plan.sourceInputs)
  )
    throw new Refused('init source inventory changed since preview');
  if (repositoryAssetsRoot(actual.root) !== plan.repositorySourceRoot)
    throw new Refused(
      'init repository verification assets do not belong to the selected complete package',
    );
}

export const pathKey = (value: string): string =>
  path.resolve(value).normalize('NFC').toLowerCase();

export function overlap(a: string, b: string): boolean {
  const first = pathKey(a),
    second = pathKey(b);
  return (
    first === second ||
    first.startsWith(`${second}${path.sep}`) ||
    second.startsWith(`${first}${path.sep}`)
  );
}

export function resources(plan: MigrationPlan): { reads: string[]; writes: string[] } {
  const reads = Object.keys(plan.inputs).map((name) => contained(plan.root, name));
  const writes = plan.operations.flatMap((operation) => [
    contained(plan.root, operation.path),
    ...(operation.from ? [contained(plan.root, operation.from)] : []),
  ]);
  if (plan.operations.length) writes.push(contained(plan.root, `.stavel/journals/${plan.id}.json`));
  if (plan.gitGuardActivation) {
    writes.push(
      contained(plan.root, plan.gitGuardActivation.gitConfigPath),
      contained(plan.root, '.git/config.lock'),
      contained(plan.root, `.git/stavel-guards/activation-${plan.gitGuardActivation.id}.json`),
    );
    reads.push(
      ...Object.keys(plan.gitGuardActivation.inputs).map((name) => contained(plan.root, name)),
    );
  }
  for (const operation of plan.operations) {
    const name = operation.path.toLowerCase();
    if (
      name === '.stavel/runtime/writer.lock' ||
      name === '.stavel/runtime/migration-recovery.lock' ||
      name.startsWith('.stavel/journals/')
    )
      throw new Refused(
        `init child cannot replace its runtime recovery coordination: ${operation.path}`,
      );
  }
  return { reads, writes };
}

export function childCollisions(plan: InitOrchestrationPlan): void {
  const repository = resources(plan.repository),
    skills = resources(plan.skills.plan);
  repository.reads.push(
    ...Object.keys(plan.sourceInputs).map((name) => contained(plan.sourceRoot, name)),
  );
  skills.reads.push(
    ...Object.keys(plan.skills.sourceInputs).map((name) => contained(plan.skills.sourceRoot, name)),
  );
  // Ownership also depends on the directory's existence/inventory, not only selected file names.
  skills.reads.push(
    ...plan.skills.inspection.installations.map((item) =>
      contained(plan.skills.root, item.destination),
    ),
  );
  for (const write of repository.writes)
    for (const other of [...skills.writes, ...skills.reads])
      if (overlap(write, other))
        throw new Refused(`init child write/write or write/read collision: ${write} <> ${other}`);
  for (const write of skills.writes)
    for (const read of repository.reads)
      if (overlap(write, read))
        throw new Refused(`init child write/read collision: ${write} <> ${read}`);
  if (plan.sessionReset) {
    const cachePaths = [plan.sessionReset.file, `${plan.sessionReset.file}.lock`];
    for (const cache of cachePaths)
      for (const write of [...repository.writes, ...skills.writes])
        if (overlap(cache, write))
          throw new Refused(`init child write/session-cache read collision: ${cache} <> ${write}`);
    if (plan.sessionReset.beforeHash !== null)
      for (const cache of cachePaths)
        for (const read of [...repository.reads, ...skills.reads])
          if (overlap(cache, read))
            throw new Refused(`init session cleanup/child read collision: ${cache} <> ${read}`);
  }
}

export function noWriter(root: string): void {
  for (const name of [
    '.stavel/runtime/writer.lock',
    '.stavel/runtime/migration-recovery.lock',
    '.stavel/runtime/git-guard-recovery.lock',
  ])
    if (fileBytes(root, name))
      throw new Refused(
        `init child has an active or uncertain writer/recovery lock: ${root}/${name}`,
      );
}

/** Full initial preflight for both owning operations, before either root is written. */
export function preflightInitOrchestration(
  plan: InitOrchestrationPlan,
): PreflightInitOrchestrationResult {
  validateWrapper(plan);
  sourceCurrent(plan);
  if (plan.sessionReset) preflightDecisionSessionReset(plan.sessionReset);
  noWriter(plan.root);
  if (plan.skills.root !== plan.root) noWriter(plan.skills.root);
  if (plan.repository.gitGuardActivation && fileBytes(plan.root, '.git/config.lock'))
    throw new Refused(
      'selected repository guard activation is blocked by a foreign .git/config.lock; no ' +
        'init child was applied',
    );
  applyManagedSkills(plan.skills, { dryRun: true });
  childCollisions(plan);
  applyPlan(plan.repository, { dryRun: true });
  if (
    !plan.repository.operations.length &&
    !plan.repository.gitGuardActivation &&
    initializationReadiness({ root: plan.root, sourceRoot: plan.repositorySourceRoot }).state !==
      'ready'
  )
    throw new Refused('repository readiness changed since the no-op preview');
  return {
    ok: true,
    children: {
      repository: plan.repository.operations.length,
      skills: plan.skills.plan.operations.length,
    },
  };
}
