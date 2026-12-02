import path from 'node:path';
import type { AnswersDocument, MigrationPlan, Track } from './framework.types.js';
import { fileBytes, jsonText, readJson, Refused, targetRoot } from './filesystem.service.js';
import { describeDecisionSessionReset, discoverScope, guidedInit } from './guided.service.js';
import { initializationReadiness } from './initialization.service.js';
import { inspectManagedSkills } from './managed-skills.service.js';
import type { ManagedSkillHost, ManagedSkillsInspection, ManagedSkillsOptions, ManagedSkillScope } from './managed-skills.service.js';
import { assembleManagedSkillExport } from './export.service.js';
import { applyInitOrchestration, planInitOrchestration } from './init-orchestration.service.js';
import type { InitOrchestrationPlan } from './init-orchestration.service.js';

export interface InitCliRequest {
  values: Record<string, string>;
  flags: Set<string>;
  answers?: AnswersDocument;
  out: (text: string) => void;
  error: (text: string) => void;
  ask?: (prompt: string) => Promise<string>;
  cache?: string;
  reviewRepositoryPlan?: (plan: MigrationPlan) => MigrationPlan;
}

const help = `Usage: stavel init [repository options] [skill options]

  --target PATH               Select the actual repository.
  --agent codex,claude-code    Select hosts for this invocation; reuse saved choices otherwise.
  --skill-scope user|project  User scope by default; project uses the selected target.
  --user-home PATH            Alternate/isolated user skill anchor, user scope only.
  --save-selection            Explicitly remember selected hosts in their skill scope.
  --reset-session             Ignore old answers; clear only the bound cache after success.
  --answers FILE --name NAME  Aligned compatibility automation; applies unless preview/dry-run.
  --preview                  Show repository and skill children; no writes, including sessions.
  --dry-run                  Preflight both children without writes.
  --apply                    Apply the checked combined preview.
  --plan FILE                Apply a retained compound init preview; generic child plans refuse.
  --json, --non-interactive   Never prompt; unanswered choices exit 2.

Init ensures missing selected skills and preserves ready ones. Stale/modified skills
require explicit skills update/conflict resolution. Both children preflight before
repository then skills application. Separate roots are separate transactions, with
individual outcomes and owning journals; a later failure does not undo a completed
child. Use migration recovery for repository journals and skills recovery for host
journals. No npm hook, project dependency, Git initialization or host download occurs.
`;

function selectedHosts(text: string): ManagedSkillHost[] {
  const hosts = text.split(',').map(value => value.trim());
  if (!hosts.length || hosts.some(host => !['codex', 'claude-code'].includes(host)) || new Set(hosts).size !== hosts.length) throw new Refused('--agent must select codex and/or claude-code once each, separated by commas');
  return hosts as ManagedSkillHost[];
}

function previewDocument(plan: InitOrchestrationPlan, extras: Record<string, unknown> = {}): Record<string, unknown> {
  return { state: 'preview', product: 'stavel', root: plan.root, operations: plan.repository.operations, plan, readiness: plan.repositoryReadiness, skills: plan.skills.inspection, ...(plan.sessionReset ? { sessionReset: plan.sessionReset } : {}), ...extras };
}

function humanSummary(plan: InitOrchestrationPlan, state: string, children?: { repository: { state: string; changed: number | null; journal?: string; guardJournal?: string; message?: string }; skills: { state: string; changed: number | null; journal?: string; guardJournal?: string; message?: string } }, sessionReset?: { state: string; file?: string; message?: string }): string {
  const lines = [`Init: ${state}`, `Repository: ${plan.root}`, `Skills: ${plan.skills.request.scope} / ${plan.skills.request.hosts.join(', ')} at ${plan.skills.root}`, `Order: ${plan.order.join(' then ')}`];
  if (children) for (const domain of ['repository', 'skills'] as const) {
    const child = children[domain]; lines.push(`${domain}: ${child.state}; ${child.changed === null ? 'unknown number of' : child.changed} file changes${child.journal ? `; journal ${child.journal}` : ''}`);
    if (child.guardJournal) lines.push(`${domain} guard recovery journal: ${child.guardJournal}`);
    if (child.message) lines.push(`${domain} finding: ${child.message}`);
  }
  else lines.push(`Planned repository operations: ${plan.repository.operations.length}; skill operations: ${plan.skills.plan.operations.length}. No changes applied.`, 'Use --preview --json to retain the complete sealed compound plan.');
  for (const item of plan.skills.inspection.installations) lines.push(`${item.host}: ${item.absoluteDestination}`);
  if (plan.sessionReset) lines.push(`Selected session reset: ${plan.sessionReset.file}${plan.sessionReset.beforeHash === null ? ' (already absent)' : ' (only after both children succeed)'}`);
  if (sessionReset) lines.push(`Session reset: ${sessionReset.state}${sessionReset.message ? `; ${sessionReset.message}` : ''}`);
  lines.push('Installed bytes do not verify host discovery or invocation.');
  return lines.join('\n') + '\n';
}

function retainedPlan(filename: string): InitOrchestrationPlan {
  const document = readJson<InitOrchestrationPlan | { root?: string; plan?: InitOrchestrationPlan }>(path.resolve(filename));
  const plan = document && 'kind' in document && document.kind === 'stavel-init-plan' ? document : document && 'plan' in document ? document.plan : undefined;
  if (!plan || plan.kind !== 'stavel-init-plan') throw new Refused('init --plan requires the complete compound init envelope; an inner repository or managed skill plan is insufficient');
  if (document.root && document.root !== plan.root) throw new Refused('retained init document root conflicts with its sealed envelope');
  return plan;
}

function validateRetainedSelection(plan: InitOrchestrationPlan, request: InitCliRequest): void {
  const { values, flags } = request;
  for (const name of ['answers', 'name', 'track', 'mode', 'framework-path', 'configuration-home', 'instruction']) if (values[name]) throw new Refused(`init --plan already binds preparation choices; --${name} requires a new preview`);
  for (const flag of ['reset-session', 'upgrade-baseline', 'save-selection']) if (flags.has(flag)) throw new Refused(`init --plan already binds preparation choices; --${flag} requires a new preview`);
  if (values.target && targetRoot(values.target) !== plan.root) throw new Refused('--target conflicts with the compound init plan');
  if (values['source-root'] && assembleManagedSkillExport({ sourceRoot: values['source-root'] }).root !== plan.sourceRoot) throw new Refused('--source-root conflicts with the compound init plan');
  if (values['skill-scope'] && values['skill-scope'] !== plan.skills.request.scope) throw new Refused('--skill-scope conflicts with the compound init plan');
  if (values['user-home'] && (plan.skills.request.scope !== 'user' || targetRoot(values['user-home']) !== plan.skills.root)) throw new Refused('--user-home conflicts with the compound init plan');
  if (values.agent && selectedHosts(values.agent).sort().join(',') !== [...plan.skills.request.hosts].sort().join(',')) throw new Refused('--agent conflicts with the compound init plan');
}

async function finish(plan: InitOrchestrationPlan, request: InitCliRequest): Promise<number> {
  const { flags, values, out, error } = request;
  const human = Boolean(request.ask) && !flags.has('json') && !flags.has('non-interactive');
  // This checks both independently owned boundaries before an apply offer, not just
  // the first child. The coordinator repeats those checks at actual application.
  const preflight = await applyInitOrchestration(plan, { dryRun: true });
  if (flags.has('preview') || flags.has('dry-run')) {
    out(human ? humanSummary(plan, flags.has('dry-run') ? 'preflight passed; preview only' : 'preview') : jsonText(previewDocument(plan, flags.has('dry-run') ? { preflight } : {})));
    return 0;
  }
  const unchanged = plan.repository.operations.length === 0 && !plan.repository.gitGuardActivation && plan.skills.plan.operations.length === 0 && (!plan.sessionReset || plan.sessionReset.beforeHash === null);
  if (unchanged) {
    const result = await applyInitOrchestration(plan);
    const state = result.ok ? 'already-initialized' : result.state;
    out(human ? humanSummary(plan, state, result.children, result.sessionReset) : jsonText({ product: 'stavel', ...result, state, questions: [], changed: 0, readiness: result.verification?.repository.readiness ?? plan.repositoryReadiness, skills: result.verification?.skills ?? plan.skills.inspection, planId: plan.id }));
    return result.ok ? 0 : 1;
  }
  const ask = flags.has('json') || flags.has('non-interactive') ? undefined : request.ask;
  const automaticCompatibility = Boolean(values.name && request.answers);
  const shouldApply = flags.has('apply') || Boolean(values.plan) || automaticCompatibility || ask && (await ask(`Review the complete init preview:\n${jsonText({ root: plan.root, order: plan.order, sessionReset: plan.sessionReset, repository: { root: plan.repository.root, operations: plan.repository.operations.map(operation => ({ kind: operation.kind, path: operation.path, reason: operation.reason })), gitActivation: plan.repository.gitGuardActivation }, skills: { root: plan.skills.root, scope: plan.skills.request.scope, hosts: plan.skills.request.hosts, operations: plan.skills.plan.operations.map(operation => ({ kind: operation.kind, path: operation.path, reason: operation.reason })) } })}\nApply this exact repository-then-skills preview? Type apply; any other response changes nothing.`)).trim() === 'apply';
  if (!shouldApply) { out(human ? humanSummary(plan, 'preview only; unchanged') : jsonText(previewDocument(plan, { changed: 0 }))); return 0; }
  const result = await applyInitOrchestration(plan);
  const readiness = result.verification?.repository.readiness ?? plan.repositoryReadiness;
  out(human ? humanSummary(plan, result.state, result.children, result.sessionReset) : jsonText({ product: 'stavel', ...result, readiness, changed: result.children.repository.changed, ...(result.children.repository.journal ? { journal: result.children.repository.journal } : {}), planId: plan.id, repositoryPlanId: plan.repository.id, skillsPlanId: plan.skills.id, result: { ...result.children.repository, ok: ['applied', 'satisfied'].includes(result.children.repository.state) } }));
  if (!result.ok) error('Init did not complete every child. Preserve the reported owning journals and a saved preview if available; completed children were not silently rolled back.\n');
  return result.ok ? 0 : 1;
}

/** Command decisions only; the coordinator owns checked cross-domain effects. */
export async function runInitCli(request: InitCliRequest): Promise<number> {
  const { values, flags, out } = request;
  if (flags.has('help') || flags.has('h')) { out(flags.has('json') ? jsonText({ command: 'init', help }) : help); return 0; }
  for (const name of Object.keys(values)) if (!['target', 'name', 'track', 'mode', 'answers', 'plan', 'source-root', 'framework-path', 'instruction', 'performed-by', 'configuration-home', 'agent', 'user-home', 'skill-scope', 'scope'].includes(name)) throw new Refused(`init does not support --${name}`);
  for (const flag of flags) if (!['json', 'non-interactive', 'preview', 'dry-run', 'apply', 'reset-session', 'upgrade-baseline', 'save-selection'].includes(flag)) throw new Refused(`init does not support --${flag}`);
  if (values.scope) throw new Refused('--scope selects workflow/check views; adoption writes repository policy and requires a project --target instead. Use --skill-scope for skill placement.');
  if (flags.has('apply') && flags.has('preview')) throw new Refused('--apply conflicts with --preview');
  if (values['skill-scope'] && !['user', 'project'].includes(values['skill-scope'])) throw new Refused('--skill-scope must be user or project');
  const ask = flags.has('json') || flags.has('non-interactive') ? undefined : request.ask;
  if (values.plan) { const plan = retainedPlan(values.plan); validateRetainedSelection(plan, request); return finish(plan, request); }
  const scope = discoverScope({ target: values.target });
  let root = scope.root;
  if (scope.state === 'ambiguous') {
    if (!ask) { out(jsonText({ state: 'input-required', questions: [{ id: 'scope', prompt: 'Select the project root using --target.', options: scope.candidates.map(candidate => candidate.path) }], scope })); return 2; }
    const answer = (await ask(`Select one exact project root:\n${scope.candidates.map(candidate => candidate.path).join('\n')}`)).trim();
    if (!scope.candidates.some(candidate => candidate.path === answer)) throw new Refused('project scope must select an observed candidate; use --target for another path');
    root = answer;
  }
  const skillScope = (values['skill-scope'] ?? 'user') as ManagedSkillScope;
  if (skillScope === 'project' && values['user-home']) throw new Refused('--user-home is only valid for user-scoped skill placement');
  const skills: ManagedSkillsOptions & { saveChoices?: boolean } = { sourceRoot: values['source-root'], projectRoot: root, scope: skillScope, userHome: values['user-home'], hosts: values.agent === undefined ? undefined : selectedHosts(values.agent), saveChoices: flags.has('save-selection') };
  let inspection: ManagedSkillsInspection = inspectManagedSkills(skills);
  if (inspection.inputRequired && ask) {
    const choice = (await ask('Select skill hosts: 1. Codex  2. Claude Code  3. Both. Enter 1, 2, 3 or comma-separated host IDs:')).trim();
    skills.hosts = choice === '1' ? ['codex'] : choice === '2' ? ['claude-code'] : choice === '3' ? ['codex', 'claude-code'] : selectedHosts(choice);
    if (!skills.saveChoices) {
      const remember = (await ask('Remember this host selection in its scope? yes/no (default no):')).trim().toLowerCase();
      if (!['', 'yes', 'y', 'no', 'n'].includes(remember)) throw new Refused('remember-selection answer must be yes or no');
      skills.saveChoices = ['yes', 'y'].includes(remember);
    }
    inspection = inspectManagedSkills(skills);
  }
  const repositorySourceRoot = fileBytes(inspection.sourceRoot, 'config/assets.catalog.json') ? inspection.sourceRoot : path.join(inspection.sourceRoot, 'assets', 'framework');
  const blocked = inspection.recovery || inspection.installations.some(item => !['ready', 'missing'].includes(item.state));
  if (blocked) { out(jsonText({ state: 'incomplete', root, domain: 'skills', readiness: initializationReadiness({ root: root!, sourceRoot: repositorySourceRoot }), skills: inspection, questions: [], findings: ['Use explicit skills update, conflict resolution or the exact owning journal recovery before init; repository work was not applied.'] })); return 1; }
  const sessionReset = flags.has('reset-session') ? describeDecisionSessionReset({ root: root!, cache: request.cache }) : undefined;
  const prepared = await guidedInit({ target: root, sourceRoot: repositorySourceRoot, name: values.name, track: values.track as Track | undefined, mode: values.mode as 'bootstrap' | 'adopt' | 'migrate' | undefined, answers: request.answers, ask: inspection.inputRequired ? undefined : ask, cache: request.cache, persistSession: false, resetSession: flags.has('reset-session'), frameworkPath: values['framework-path'], configurationHome: values['configuration-home'] as 'root' | 'directory' | undefined, upgradeBaseline: flags.has('upgrade-baseline'), ...(values.instruction ? { alignment: { confirmed: true, instruction: values.instruction } } : {}) });
  if (inspection.inputRequired || prepared.state === 'input-required' || prepared.state === 'incomplete') {
    out(jsonText({ ...prepared, state: inspection.inputRequired || prepared.state === 'input-required' ? 'input-required' : 'incomplete', skills: inspection, questions: [...(inspection.inputRequired ? [{ id: 'skills.hosts', prompt: 'Select codex and/or claude-code using --agent.' }] : []), ...prepared.questions] }));
    return inspection.inputRequired || prepared.state === 'input-required' ? 2 : 1;
  }
  const repositoryPlan = prepared.plan && (request.reviewRepositoryPlan?.(prepared.plan) ?? prepared.plan);
  const result = planInitOrchestration({ root: root!, sourceRoot: values['source-root'], repositoryPlan, skills, sessionReset, alignment: { confirmed: true, instruction: values.instruction ?? repositoryPlan?.alignment.instruction ?? 'cli:requested-init-ensure-for-existing-selected-setup' } });
  if (!result.plan) { out(jsonText(result)); return result.state === 'input-required' ? 2 : 1; }
  return finish(result.plan, request);
}
