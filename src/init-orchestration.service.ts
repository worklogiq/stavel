import fs from 'node:fs';
import path from 'node:path';
import type { Alignment, CheckResult, MigrationPlan } from './framework.types.js';
import { checkRepository } from './checking.service.js';
import { initializationReadiness, type InitializationReadiness } from './initialization.service.js';
import { applyDecisionSessionReset, preflightDecisionSessionReset, type DecisionSessionReset } from './guided.service.js';
import { locateDistribution } from './distribution.service.js';
import { assembleManagedSkillExport } from './export.service.js';
import { bindPlanInputs, mutationPlan } from './effects.service.js';
import { applyPlan, readMigrationRecoveryContext } from './migration.service.js';
import { validatePlan } from './planning.service.js';
import { applyManagedSkills, inspectManagedSkills, planManagedSkills, type ManagedSkillsInspection, type ManagedSkillsOptions, type ManagedSkillsPlan } from './managed-skills.service.js';
import { contained, digest, fileBytes, fileHash, jsonText, readJson, Refused, targetRoot } from './filesystem.service.js';

export interface InitOrchestrationOptions {
  root: string;
  sourceRoot?: string;
  repositoryPlan?: MigrationPlan;
  skills: ManagedSkillsOptions & { saveChoices?: boolean };
  sessionReset?: DecisionSessionReset;
}
export interface InitFinding { domain: 'repository' | 'skills' | 'orchestration'; code: string; message: string }
export interface InitQuestion { id: string; prompt: string; options?: string[] }
export interface InitOrchestrationInspection {
  state: 'input-required' | 'incomplete' | 'ready'; root: string;
  repository: InitializationReadiness; skills: ManagedSkillsInspection;
  questions: InitQuestion[]; findings: InitFinding[];
}
export interface InitOrchestrationPlan {
  kind: 'stavel-init-plan'; schemaVersion: 1; id: string;
  root: string; sourceRoot: string; repositorySourceRoot: string;
  sourceInputs: Record<string, string | null>; sourceFingerprint: string;
  alignment: Alignment; order: ['repository', 'skills'];
  repository: MigrationPlan; repositoryReadiness: InitializationReadiness; skills: ManagedSkillsPlan;
  sessionReset?: DecisionSessionReset;
}
export interface InitOrchestrationPreparation extends Omit<InitOrchestrationInspection, 'state'> {
  state: 'input-required' | 'incomplete' | 'preview'; plan?: InitOrchestrationPlan;
}
export interface InitChildResult {
  state: 'untouched' | 'satisfied' | 'applied' | 'failed'; root: string; planId: string;
  changed: number | null; fileState?: 'complete' | 'interrupted' | 'unknown'; journal?: string; guardJournal?: string; message?: string;
  recovery?: { owner: 'migration' | 'managed-skills'; root: string; journal?: string; planId: string; managedPlan?: ManagedSkillsPlan; repositoryPlan?: MigrationPlan };
}
export interface InitOrchestrationResult {
  ok: boolean; state: 'preview' | 'unchanged' | 'applied' | 'applied-with-findings' | 'partial' | 'incomplete';
  root: string; order: ['repository', 'skills'];
  children: { repository: InitChildResult; skills: InitChildResult };
  findings: InitFinding[];
  verification?: { repository: { readiness: InitializationReadiness; checks: CheckResult }; skills: ManagedSkillsInspection };
  sessionReset?: { state: 'untouched' | 'absent' | 'cleared' | 'failed'; file: string; message?: string };
}
const order: ['repository', 'skills'] = ['repository', 'skills'];
const hash = /^[a-f0-9]{64}$/;
const plain = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
function exactKeys(value: unknown, expected: string[], label: string): asserts value is Record<string, unknown> {
  if (!plain(value) || Object.keys(value).sort().join('|') !== [...expected].sort().join('|')) throw new Refused(`invalid ${label} schema/fields`);
}
function skillsOptions(options: InitOrchestrationOptions): ManagedSkillsOptions {
  const selected = { ...options.skills, sourceRoot: options.skills.sourceRoot ?? options.sourceRoot };
  if ((selected.scope ?? 'user') === 'project') {
    if (selected.projectRoot && targetRoot(selected.projectRoot) !== targetRoot(options.root) || selected.root && targetRoot(selected.root) !== targetRoot(options.root)) throw new Refused('init project skill root must match the selected repository');
    selected.projectRoot = options.root;
  }
  return selected;
}
function repositoryAssetsRoot(completeSourceRoot: string): string {
  return locateDistribution(fileBytes(completeSourceRoot, 'config/assets.catalog.json') ? completeSourceRoot : contained(completeSourceRoot, 'assets/framework')).root;
}
/** Read-only readiness; missing skills selection takes priority over repository preparation. */
export function inspectInitOrchestration(options: InitOrchestrationOptions): InitOrchestrationInspection {
  const root = targetRoot(options.root);
  const source = assembleManagedSkillExport({ sourceRoot: options.sourceRoot });
  const repository = initializationReadiness({ root, sourceRoot: repositoryAssetsRoot(source.root) });
  const skills = inspectManagedSkills(skillsOptions(options));
  if (skills.sourceFingerprint !== source.fingerprint) throw new Refused('init repository and skill instructions/runtime must use the same complete package identity');
  const questions: InitQuestion[] = [], findings: InitFinding[] = [];
  if (skills.inputRequired) questions.push({ id: 'skills.hosts', prompt: 'Select Codex and/or Claude Code for this initialization.', options: ['codex', 'claude-code'] });
  for (const item of skills.installations) if (!['ready', 'missing'].includes(item.state)) findings.push({ domain: 'skills', code: item.state === 'stale' ? 'explicit-update-required' : `skill-${item.state}`, message: `${item.host}: ${item.state}. ${item.state === 'stale' ? 'Run an explicit managed skills update; init does not refresh silently.' : item.findings.join('; ')}` });
  if (skills.recovery) findings.push({ domain: 'skills', code: 'recovery-required', message: `Recover the selected writer before initialization: ${skills.recovery.journal}` });
  if (repository.state !== 'ready' && !options.repositoryPlan) findings.push({ domain: 'repository', code: repository.state === 'unconfigured' ? 'repository-preparation-required' : 'repository-incomplete', message: repository.gaps.map(gap => `${gap.id}: ${gap.message}`).join('; ') || 'Prepare the actual repository choices and checked child plan before application.' });
  return { state: questions.length ? 'input-required' : findings.length ? 'incomplete' : 'ready', root, repository, skills, questions, findings };
}
function planSeal(plan: InitOrchestrationPlan): string { return digest(jsonText({ ...plan, id: '' })); }
/** Prepare a reviewable envelope; neither missing choices nor preparation writes any root. */
export function planInitOrchestration(options: InitOrchestrationOptions & { alignment: Alignment }): InitOrchestrationPreparation {
  if (options.alignment?.confirmed !== true || typeof options.alignment.instruction !== 'string' || !options.alignment.instruction.trim()) throw new Refused('init orchestration requires actual aligned choices');
  const inspection = inspectInitOrchestration(options);
  if (inspection.state !== 'ready') return { ...inspection, state: inspection.state };
  const source = assembleManagedSkillExport({ sourceRoot: options.sourceRoot });
  const repositorySourceRoot = repositoryAssetsRoot(source.root);
  let repository: MigrationPlan;
  if (options.repositoryPlan) {
    validatePlan(options.repositoryPlan);
    if (targetRoot(options.repositoryPlan.root) !== inspection.root) throw new Refused('prepared repository plan belongs to a different root');
    const readinessInputs = { ...inspection.repository.inputs };
    // The activation descriptor owns this input and its own checked config effect.
    if (options.repositoryPlan.gitGuardActivation) delete readinessInputs[options.repositoryPlan.gitGuardActivation.gitConfigPath];
    repository = bindPlanInputs(options.repositoryPlan, readinessInputs);
  } else {
    if (inspection.repository.state !== 'ready') throw new Refused('repository no-op requires actual ready setup');
    repository = mutationPlan({ root: inspection.root, alignment: options.alignment, changes: [], inputs: inspection.repository.inputs, version: source.version });
  }
  let skills: ManagedSkillsPlan;
  try { skills = planManagedSkills({ ...skillsOptions(options), operation: 'install', saveChoices: options.skills.saveChoices, alignment: options.alignment }); }
  catch (error) { return { ...inspection, state: 'incomplete', findings: [...inspection.findings, { domain: 'skills', code: 'managed-install-refused', message: (error as Error).message }] }; }
  const plan: InitOrchestrationPlan = { kind: 'stavel-init-plan', schemaVersion: 1, id: '', root: inspection.root, sourceRoot: source.root, repositorySourceRoot, sourceInputs: source.inputs, sourceFingerprint: source.fingerprint, alignment: structuredClone(options.alignment), order: [...order], repository, repositoryReadiness: inspection.repository, skills, ...(options.sessionReset ? { sessionReset: structuredClone(options.sessionReset) } : {}) };
  plan.id = planSeal(plan);
  preflightInitOrchestration(plan);
  return { ...inspection, state: 'preview', plan };
}
function validateWrapper(plan: InitOrchestrationPlan): void {
  exactKeys(plan, ['kind', 'schemaVersion', 'id', 'root', 'sourceRoot', 'repositorySourceRoot', 'sourceInputs', 'sourceFingerprint', 'alignment', 'order', 'repository', 'repositoryReadiness', 'skills', ...(Object.hasOwn(plan, 'sessionReset') ? ['sessionReset'] : [])], 'init orchestration plan');
  if (plan.kind !== 'stavel-init-plan' || plan.schemaVersion !== 1 || plan.id !== planSeal(plan)) throw new Refused('init orchestration checksum/schema does not match; regenerate the compound preview');
  if (plan.alignment?.confirmed !== true || typeof plan.alignment.instruction !== 'string' || !plan.alignment.instruction.trim() || jsonText(plan.order) !== jsonText(order)) throw new Refused('init orchestration lacks aligned repository-then-skills order');
  if (targetRoot(plan.root) !== plan.root || targetRoot(plan.sourceRoot) !== plan.sourceRoot || targetRoot(plan.repositorySourceRoot) !== plan.repositorySourceRoot || plan.repository.root !== plan.root || plan.repositoryReadiness.root !== plan.root) throw new Refused('init orchestration root identity mismatch');
  validatePlan(plan.repository);
  if (!plain(plan.sourceInputs) || !Object.keys(plan.sourceInputs).length || !hash.test(plan.sourceFingerprint)) throw new Refused('invalid init package source binding');
  for (const [name, expected] of Object.entries(plan.sourceInputs)) { contained(plan.sourceRoot, name); if (expected !== null && !hash.test(expected)) throw new Refused('invalid init source digest'); }
  if (plan.skills?.kind !== 'stavel-managed-skills-plan' || plan.skills.request?.operation !== 'install') throw new Refused('init may only consume the managed install/ensure operation; updates require explicit separate selection');
  if (plan.skills.sourceFingerprint !== plan.sourceFingerprint) throw new Refused('init repository and managed child package/runtime identities differ');
  if (plan.skills.request.scope === 'project' && plan.skills.root !== plan.root) throw new Refused('project-scoped init skills leave the selected repository');
  if (!plan.repository.operations.length && !plan.repository.gitGuardActivation && plan.repositoryReadiness.state !== 'ready') throw new Refused('init repository no-op is not backed by actual ready setup');
  if (plan.sessionReset && plan.sessionReset.root !== plan.root) throw new Refused('init session reset belongs to another repository');
}
function sourceCurrent(plan: InitOrchestrationPlan): void {
  for (const [name, expected] of Object.entries(plan.sourceInputs)) if (fileHash(plan.sourceRoot, name) !== expected) throw new Refused(`init source changed since preview: ${name}`);
  const actual = assembleManagedSkillExport({ sourceRoot: plan.sourceRoot });
  if (actual.fingerprint !== plan.sourceFingerprint || jsonText(actual.inputs) !== jsonText(plan.sourceInputs)) throw new Refused('init source inventory changed since preview');
  if (repositoryAssetsRoot(actual.root) !== plan.repositorySourceRoot) throw new Refused('init repository verification assets do not belong to the selected complete package');
}
const pathKey = (value: string): string => path.resolve(value).normalize('NFC').toLowerCase();
function overlap(a: string, b: string): boolean { const first = pathKey(a), second = pathKey(b); return first === second || first.startsWith(`${second}${path.sep}`) || second.startsWith(`${first}${path.sep}`); }
function resources(plan: MigrationPlan): { reads: string[]; writes: string[] } {
  const reads = Object.keys(plan.inputs).map(name => contained(plan.root, name));
  const writes = plan.operations.flatMap(operation => [contained(plan.root, operation.path), ...(operation.from ? [contained(plan.root, operation.from)] : [])]);
  if (plan.operations.length) writes.push(contained(plan.root, `.stavel/journals/${plan.id}.json`));
  if (plan.gitGuardActivation) {
    writes.push(contained(plan.root, plan.gitGuardActivation.gitConfigPath), contained(plan.root, '.git/config.lock'), contained(plan.root, `.git/stavel-guards/activation-${plan.gitGuardActivation.id}.json`));
    reads.push(...Object.keys(plan.gitGuardActivation.inputs).map(name => contained(plan.root, name)));
  }
  for (const operation of plan.operations) {
    const name = operation.path.toLowerCase();
    if (name === '.stavel/runtime/writer.lock' || name === '.stavel/runtime/migration-recovery.lock' || name.startsWith('.stavel/journals/')) throw new Refused(`init child cannot replace its runtime recovery coordination: ${operation.path}`);
  }
  return { reads, writes };
}
function childCollisions(plan: InitOrchestrationPlan): void {
  const repository = resources(plan.repository), skills = resources(plan.skills.plan);
  repository.reads.push(...Object.keys(plan.sourceInputs).map(name => contained(plan.sourceRoot, name)));
  skills.reads.push(...Object.keys(plan.skills.sourceInputs).map(name => contained(plan.skills.sourceRoot, name)));
  // Ownership also depends on the directory's existence/inventory, not only selected file names.
  skills.reads.push(...plan.skills.inspection.installations.map(item => contained(plan.skills.root, item.destination)));
  for (const write of repository.writes) for (const other of [...skills.writes, ...skills.reads]) if (overlap(write, other)) throw new Refused(`init child write/write or write/read collision: ${write} <> ${other}`);
  for (const write of skills.writes) for (const read of repository.reads) if (overlap(write, read)) throw new Refused(`init child write/read collision: ${write} <> ${read}`);
  if (plan.sessionReset) {
    const cachePaths = [plan.sessionReset.file, `${plan.sessionReset.file}.lock`];
    for (const cache of cachePaths) for (const write of [...repository.writes, ...skills.writes]) if (overlap(cache, write)) throw new Refused(`init child write/session-cache read collision: ${cache} <> ${write}`);
    if (plan.sessionReset.beforeHash !== null) for (const cache of cachePaths) for (const read of [...repository.reads, ...skills.reads]) if (overlap(cache, read)) throw new Refused(`init session cleanup/child read collision: ${cache} <> ${read}`);
  }
}
function noWriter(root: string): void {
  for (const name of ['.stavel/runtime/writer.lock', '.stavel/runtime/migration-recovery.lock', '.stavel/runtime/git-guard-recovery.lock']) if (fileBytes(root, name)) throw new Refused(`init child has an active or uncertain writer/recovery lock: ${root}/${name}`);
}
/** Full initial preflight for both owning operations, before either root is written. */
export function preflightInitOrchestration(plan: InitOrchestrationPlan): { ok: true; children: { repository: number; skills: number } } {
  validateWrapper(plan); sourceCurrent(plan);
  if (plan.sessionReset) preflightDecisionSessionReset(plan.sessionReset);
  noWriter(plan.root); if (plan.skills.root !== plan.root) noWriter(plan.skills.root);
  if (plan.repository.gitGuardActivation && fileBytes(plan.root, '.git/config.lock')) throw new Refused('selected repository guard activation is blocked by a foreign .git/config.lock; no init child was applied');
  applyManagedSkills(plan.skills, { dryRun: true });
  childCollisions(plan);
  applyPlan(plan.repository, { dryRun: true });
  if (!plan.repository.operations.length && !plan.repository.gitGuardActivation && initializationReadiness({ root: plan.root, sourceRoot: plan.repositorySourceRoot }).state !== 'ready') throw new Refused('repository readiness changed since the no-op preview');
  return { ok: true, children: { repository: plan.repository.operations.length, skills: plan.skills.plan.operations.length } };
}
function initialChild(root: string, planId: string): InitChildResult { return { state: 'untouched', root, planId, changed: 0 }; }
function childFailure(child: InitChildResult, selected: MigrationPlan, owner: 'migration' | 'managed-skills', message: string, managedPlan?: ManagedSkillsPlan): void {
  child.state = 'failed'; child.message = message; child.changed = 0; child.fileState = 'unknown';
  const journal = `.stavel/journals/${selected.id}.json`;
  if (fs.existsSync(contained(selected.root, journal))) {
    child.journal = journal; child.changed = null;
    try {
      const checked = readMigrationRecoveryContext({ root: selected.root, journal });
      if (checked.plan.id === selected.id) {
        const state = readJson<{ state: string }>(contained(selected.root, journal)).state;
        child.fileState = state === 'complete' ? 'complete' : 'interrupted';
        if (state === 'complete') child.changed = selected.operations.length;
      }
    } catch { /* Retain uncertain recovery identity without inventing effect counts. */ }
  }
  const guard = `.git/stavel-guards/activation-${selected.gitGuardActivation?.id}.json`;
  if (selected.gitGuardActivation && fs.existsSync(contained(selected.root, guard))) child.guardJournal = guard;
  child.recovery = { owner, root: selected.root, planId: selected.id, ...(child.journal ? { journal: child.journal } : {}), ...(managedPlan ? { managedPlan } : { repositoryPlan: selected }) };
}
async function verify(plan: InitOrchestrationPlan): Promise<NonNullable<InitOrchestrationResult['verification']>> {
  const readiness = initializationReadiness({ root: plan.root, sourceRoot: plan.repositorySourceRoot });
  const checks = await checkRepository({ root: plan.root, sourceRoot: plan.repositorySourceRoot });
  const skills = inspectManagedSkills({ root: plan.skills.root, scope: plan.skills.request.scope, sourceRoot: plan.skills.sourceRoot, hosts: plan.skills.request.hosts, destinations: plan.skills.request.destinations });
  return { repository: { readiness, checks }, skills };
}
/** Apply each independently journaled child in visible order; never roll back a completed sibling. */
export async function applyInitOrchestration(plan: InitOrchestrationPlan, options: { dryRun?: boolean; failAfterRepositoryOperations?: number; failAfterSkillOperations?: number; interruptAfterRepository?: boolean } = {}): Promise<InitOrchestrationResult> {
  preflightInitOrchestration(plan);
  const children = { repository: initialChild(plan.root, plan.repository.id), skills: initialChild(plan.skills.root, plan.skills.plan.id) };
  const result: InitOrchestrationResult = { ok: true, state: options.dryRun ? 'preview' : 'unchanged', root: plan.root, order: [...order], children, findings: [] };
  if (plan.sessionReset) result.sessionReset = { state: 'untouched', file: plan.sessionReset.file };
  if (options.dryRun) return result;
  let active: 'repository' | 'skills' = 'repository';
  try {
    sourceCurrent(plan); noWriter(plan.root);
    const repositoryResult = applyPlan(plan.repository, { failAfterOperations: options.failAfterRepositoryOperations });
    Object.assign(children.repository, { state: repositoryResult.changed || repositoryResult.gitGuards?.changed ? 'applied' : 'satisfied', changed: repositoryResult.changed, ...(repositoryResult.journal ? { journal: repositoryResult.journal } : {}), ...(repositoryResult.gitGuards?.journal ? { guardJournal: repositoryResult.gitGuards.journal } : {}) });
    const readiness = initializationReadiness({ root: plan.root, sourceRoot: plan.repositorySourceRoot });
    const checks = await checkRepository({ root: plan.root, sourceRoot: plan.repositorySourceRoot });
    if (readiness.state !== 'ready' || !checks.ok) {
      result.ok = false; result.state = children.repository.state === 'applied' ? 'applied-with-findings' : 'incomplete';
      result.findings.push({ domain: 'repository', code: 'repository-verification-incomplete', message: 'Repository child returned without satisfying selected readiness/checks; skill child remains untouched.' });
      result.verification = { repository: { readiness, checks }, skills: inspectManagedSkills({ root: plan.skills.root, scope: plan.skills.request.scope, sourceRoot: plan.skills.sourceRoot, hosts: plan.skills.request.hosts, destinations: plan.skills.request.destinations }) };
      return result;
    }
    if (options.interruptAfterRepository) { result.ok = false; result.state = 'partial'; result.findings.push({ domain: 'orchestration', code: 'interrupted-between-children', message: 'Repository child completed and was verified; skill child remains untouched. Reprepare the untouched child after verifying the completed setup.' }); return result; }
    active = 'skills';
    sourceCurrent(plan); noWriter(plan.skills.root);
    const skillResult = applyManagedSkills(plan.skills, { failAfterOperations: options.failAfterSkillOperations });
    Object.assign(children.skills, { state: skillResult.changed ? 'applied' : 'satisfied', changed: skillResult.changed, ...(skillResult.journal ? { journal: skillResult.journal } : {}) });
    result.verification = await verify(plan);
    const satisfied = result.verification.repository.readiness.state === 'ready' && result.verification.repository.checks.ok && !result.verification.skills.inputRequired && !result.verification.skills.recovery && result.verification.skills.installations.every(item => item.state === 'ready');
    result.ok = satisfied;
    const anyApplied = children.repository.state === 'applied' || children.skills.state === 'applied';
    result.state = !satisfied ? anyApplied ? 'applied-with-findings' : 'incomplete' : anyApplied ? 'applied' : 'unchanged';
    if (!satisfied) result.findings.push({ domain: 'orchestration', code: 'post-application-findings', message: 'Selected effects ran but both domains did not pass final readiness. Preserve completed children and inspect their owning findings.' });
    if (satisfied && plan.sessionReset) {
      try {
        result.sessionReset = applyDecisionSessionReset(plan.sessionReset);
        if (result.sessionReset.state === 'cleared') result.state = 'applied';
      } catch (error) {
        const message = (error as Error).message;
        result.ok = false; result.state = 'applied-with-findings'; result.sessionReset = { state: 'failed', file: plan.sessionReset.file, message };
        result.findings.push({ domain: 'orchestration', code: 'session-reset-failed', message: `Both children remain verified/completed; selected session cleanup failed: ${message}` });
      }
    }
    return result;
  } catch (error) {
    result.ok = false; result.state = 'partial';
    const message = (error as Error).message;
    childFailure(children[active], active === 'repository' ? plan.repository : plan.skills.plan, active === 'repository' ? 'migration' : 'managed-skills', message, active === 'skills' ? plan.skills : undefined);
    result.findings.push({ domain: active, code: 'child-application-stopped', message });
    return result;
  }
}
