#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';
import { listRules } from './rules/policy.service.js';
import { inspectRepository, getQuestions } from './decisions.service.js';
import { createPlan, validatePlan } from './planning.service.js';
import { applyPlan, preflightPlan, resumeMigration, rollbackMigration, verifyPlan } from './migration.service.js';
import { checkRepository } from './checking.service.js';
import { exportSkill } from './export.service.js';
import { jsonText, readJson, Refused, targetRoot } from './filesystem.service.js';
import type { AnswersDocument, MigrationPlan, Track } from './framework.types.js';
import { discoverScope } from './guided.service.js';
import { diagnoseRepository, previewRepairs } from './doctor.service.js';
import { annotateEffects, bindPlanInputs } from './effects.service.js';
import { resolveRepositoryConfiguration, packagedConfigurationDefinitions, plannedRepositoryConfiguration } from './configuration.service.js';
import { locateDistribution } from './distribution.service.js';
import { effectiveHelp } from './help.service.js';
import { loadArtifactCatalog, artifactBaselineDefinitions, previewArtifacts } from './artifact.service.js';
import { readWork, summarizeWork, workOptionsForConfiguration, bindWorkPlanInputs, planWorkCreate, planWorkUpdate, planWorkMigration, applyWorkPlan, recoverWork } from './work.service.js';
import type { WorkPlan, WorkCreateInput, WorkUpdateInput, WorkReport, WorkSummary } from './work.service.js';
import { planExecutionPacket, planPacketMigration, readExecutionPacket, planPacketArchive, planVibeCheckpoint, planSliceTransition } from './lifecycle.service.js';
import { planIdeaCapture } from './idea.service.js';
import { setLocalGitGuards, planRepositoryGitGuards, augmentGitGuardPlan, inspectGitGuards, recoverGitGuardInstallation } from './git-guard.service.js';
import { runManagedSkillsCli } from './managed-skills.cli.js';
import { runInitCli } from './init.cli.js';

const help = `Usage: stavel <command> [options]

Guided commands (detect project root; explicit --target always wins):
  init                     Align repository setup and ensure selected host skills.
  idea "short thought"     Capture and register an idea; --capability resolves its owner.
  hooks inspect|resume|rollback  Inspect local guard setup or recover its activation.
  hooks enable|disable --local|--repo  Select checkout-only or committed protection.
  git -c stavel.allow=true commit|push ...  Explicit exception for that invocation.
  doctor                   Report findings, then offer a repair preview.
  help --json [--target PATH] Explain available CLI and agent capabilities.
  config explain           Explain effective configuration and provenance.
  status                   Summarize open initiatives and ideas; --json includes source records.
  work list|create|update|migrate|apply|recover   Manage pointer-indexed work.
  artifacts list|plan       Inspect templates or preview owner-aware documents.
  packet plan|migrate|read|update|close|archive|vibe    Manage delivery records.
  Use --input FILE for structured work/artifact/packet input, --apply to apply
  a concrete preview, --preview or --dry-run to inspect without target writes.
  --json and --non-interactive never wait; unresolved input exits 2.
  --performed-by agent --instruction SOURCE warns about nondeterministic
  AI-authored migrations/repairs. A deterministic applicator does not prove
  that an AI-authored transformation is deterministic or correct.

Read-only discovery and planning:
  inspect --target PATH [--track greenfield|existing|research]
  questions --target PATH [--answers FILE] [--track TRACK]
  plan --target PATH --name NAME --track TRACK --mode bootstrap|adopt|migrate --answers FILE
  check --target PATH [--framework-path RELATIVE]
  verify --plan FILE

Applying an aligned plan:
  apply --plan FILE [--target PATH] [--dry-run]
  init --target PATH --name NAME --track TRACK --answers FILE [--dry-run]
  migrate plan <plan options>
  migrate apply --plan FILE [--dry-run]
  migrate resume --target PATH --journal FILE
  migrate rollback --target PATH --journal FILE

Packaging:
  export-skill --output PATH [--dry-run]
  skills inspect|install|ensure|update|remove|resume|rollback
    --agent codex,claude-code [--scope user|project] [--user-home PATH]
    [--target PATH] [--save-selection] [--preview|--dry-run] [--json]
  skills --help            Standalone setup, sealed plans and explicit recovery.

Agent workflows (through the skill; these are not CLI execution subcommands):
  EXPERIMENT   Standalone experiments, proofs of concept and bounded learning.
  EXPLORE      Discuss requirements and understand the codebase; capture recon.
  DESIGN       Turn exploration, experiments or VIBE output into design docs.
  PLAN         Turn a design into execution slices and optional story outputs.
  EXECUTE      Carry out ready slices using STRICT MODE automatically.
  VIBE         Combine the activities, documenting as you go and honoring philosophies.
  REVIEW       Check actual results and close the requested execution scope.
Stories can enter EXPLORE/DESIGN or be produced by PLAN; choose per task or repo.
PLAN asks about story generation by default; always/never repository policy
suppresses that question. Init seeds an editable repository story template.
Direct STRICT MODE remains available. The CLI plan command above prepares
adoption/migration operations; it does not run the agent PLAN workflow.

Packaged tools:
  rules list               List available versioned rule modules.
  docs <mdcomposer args>   Run the bundled Markdown CLI; use docs --help.

Options:
  --source-root PATH       Explicit package asset root (normally auto-detected).
  --framework-path REL     Relocate adopted internal framework docs within target.
  --scope ID_OR_PATH       Select declared capability/source policy for read/workflow commands.
  --skill-scope user|project  Select init skill placement (user by default).
  --upgrade-baseline       Explicit aligned migrate operation to selected package defaults.
  --configuration-home root|directory   Select the supported policy representation.
  --answers FILE           JSON answers plus alignment.confirmed=true and the actual instruction reference.
  --dry-run                Preflight without creating files or directories.
  --help, -h               Show help.

Discovery/questions/plan print JSON to stdout and never generate target files.
Generation requires all applicable required decisions and user alignment. Existing
authorization counts; silence and preselected UI options are not answers.
Tools do not run application code, install packages, commit, push or contact services.
Aligned selected hook setup may modify owned local hook assets and local hooks config.
Inspection reads bounded local Git history when available and reports its limits.
Checks validate structural properties; document acceptance and application semantics require review.
`;

function humanPreview(plan: MigrationPlan): string {
  const activation = plan.gitGuardActivation ? `Local Git activation after file application: core.hooksPath => ${plan.gitGuardActivation.hooksPath} (.git/config; no global/system changes).\n` : '';
  return `Preview ${plan.id.slice(0, 12)} for ${plan.root}\n${plan.operations.length} file operations; no changes applied. Use --json for the full serialized plan.\n${activation}\n${plan.operations.map(operation => `${operation.kind.padEnd(6)} ${operation.path} (${operation.reason})`).join('\n')}\n`;
}

function humanStatus(report: WorkReport, summary?: WorkSummary): string {
  const line = (value: string): string => value.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ');
  const output = [`Stavel status: ${report.state}`, `Repository: ${line(report.target)}`, `Registry: ${line(report.registryFile)}`];
  if (summary) {
    const { counts } = summary;
    output.push(`${counts.total} total; ${counts.open} open (${counts.initiatives} initiatives, ${counts.ideas} ideas); ${counts.completed} completed; ${counts.cancelled} cancelled.`);
    if (!counts.total) output.push('No work items are registered.');
    else if (!counts.open) output.push('No open work.');
    for (const [title, items] of [['Initiatives', summary.initiatives], ['Ideas', summary.ideas]] as const) {
      if (!items.length) continue;
      output.push('', `${title} (${items.length})`);
      for (const item of items) {
        output.push(`  ${item.capabilityId}/${item.id}: ${line(item.title)}`,
          `    Status: ${line(item.status)} | Phase: ${line(item.phase)} | Mode: ${line(item.mode)} | Implementation: ${line(item.implementationStatus)}`,
          `    Next: ${line(item.nextAction)}`);
        if (item.blockers.length) output.push(`    Blockers: ${item.blockers.map(line).join('; ')}`);
        output.push(`    Record: ${line(item.record)}`);
        if (item.tracker) output.push(`    Tracker: ${line(item.tracker)}`);
        output.push(`    Source: ${line(item.sourceFile)}`);
      }
    }
    output.push('', 'Declared work state; completion is not independently verified. Use --json for all records and source hashes.');
  }
  if (report.issues.length) output.push('', ...report.issues.map(issue => `Finding: ${line(issue)}`));
  return output.join('\n') + '\n';
}

interface Parsed { command: string; subcommand?: string; ideaText?: string; values: Record<string, string>; flags: Set<string> }
function parse(argv: string[]): Parsed {
  const tokens = [...argv];
  const command = tokens.shift() ?? 'help';
  const ideaText = command === 'idea' && tokens[0] && !tokens[0].startsWith('-') ? tokens.shift() : undefined;
  const subcommand = ['migrate', 'work', 'config', 'artifacts', 'packet', 'hooks', 'skills'].includes(command) && tokens[0] && !tokens[0].startsWith('-') ? tokens.shift() : undefined;
  const values: Record<string, string> = {};
  const flags = new Set<string>();
  const options = new Set(['target', 'name', 'track', 'mode', 'answers', 'plan', 'journal', 'output', 'framework-path', 'source-root', 'input', 'instruction', 'performed-by', 'configuration-home', 'registry', 'scope', 'capability', 'status-file', 'title', 'owner', 'request-id', 'agent', 'user-home', 'skill-scope']);
  while (tokens.length) {
    const token = tokens.shift()!;
    if (['--help', '-h', '--dry-run', '--json', '--non-interactive', '--preview', '--apply', '--repair', '--reset-session', '--upgrade-baseline', '--local', '--repo', '--save-selection', '--allow-downgrade'].includes(token)) { flags.add(token.replace(/^--?/, '')); continue; }
    if (!token.startsWith('--')) throw new Refused(`unexpected argument: ${token}`);
    const [name, ...equals] = token.slice(2).split('=');
    if (!options.has(name)) throw new Refused(`unknown option: --${name}`);
    const value = equals.length ? equals.join('=') : tokens.shift();
    if (!value || value.startsWith('--')) throw new Refused(`missing value for --${name}`);
    values[name] = value;
  }
  return { command, subcommand, ideaText, values, flags };
}

export async function runCli(argv: string[], io: { out?: (text: string) => void; error?: (text: string) => void; ask?: (prompt: string) => Promise<string> } = {}): Promise<number> {
  const out = io.out ?? ((text: string) => process.stdout.write(text));
  const error = io.error ?? ((text: string) => process.stderr.write(text));
  try {
    if (argv[0] === 'docs') {
      const candidates = [path.resolve(typeof __dirname === 'string' ? __dirname : path.dirname(process.argv[1] ?? '.'), 'mdcomposer.cli.cjs'), path.resolve(process.cwd(), 'dist/mdcomposer.cli.cjs')];
      const executable = candidates.find(candidate => fs.existsSync(candidate));
      if (!executable) throw new Refused('packaged mdcomposer CLI is missing; rebuild or reinstall the complete package');
      const result = spawnSync(process.execPath, [executable, ...argv.slice(1)], { encoding: 'utf8', shell: false });
      if (result.stdout) out(result.stdout);
      if (result.stderr) error(result.stderr);
      if (result.error) throw new Refused(`cannot run packaged mdcomposer: ${result.error.message}`);
      return result.status ?? 1;
    }
    if (argv[0] === 'rules' && argv[1] === 'list') {
      if (argv.length !== 2) throw new Refused('rules list takes no extra arguments');
      out(jsonText(listRules())); return 0;
    }
    const parsed = parse(argv);
    const { values, flags } = parsed;
    if (parsed.command === 'init' && (flags.has('help') || flags.has('h'))) return await runInitCli({ values, flags, out, error });
    if (parsed.command === 'skills') {
      const ask = flags.has('json') || flags.has('non-interactive') ? undefined : io.ask ?? (process.stdin.isTTY ? async (prompt: string): Promise<string> => { const terminal = createInterface({ input: process.stdin, output: process.stderr }); try { return await terminal.question(prompt + '\n> '); } finally { terminal.close(); } } : undefined);
      return await runManagedSkillsCli({ subcommand: parsed.subcommand, values, flags, out, error, ask });
    }
    if (['help', '--help', '-h'].includes(parsed.command) || flags.has('help') || flags.has('h')) {
      if (flags.has('json') || values.target || values.scope) {
        const context = values.target || values.scope ? discoverScope({ target: values.target }) : undefined;
        if (context?.state === 'ambiguous') { out(jsonText({ state: 'input-required', questions: [{ id: 'scope', prompt: 'Select a repository boundary with --target for contextual help.', candidates: context.candidates }] })); return 2; }
        out(jsonText(effectiveHelp({ root: context?.root, sourceRoot: values['source-root'], contextual: Boolean(context), scope: values.scope })));
      }
      else {
        const records = effectiveHelp({ sourceRoot: values['source-root'] });
        const start = help.indexOf('Agent workflows ('); const end = help.indexOf('Stories can enter');
        const modes = 'Agent workflows (through the skill; these are not CLI execution subcommands):\n' + records.modes.map(mode => `  ${mode.name.padEnd(12)} ${mode.summary}${mode.availability === 'unavailable' ? ` [unavailable: ${mode.reason}]` : ''}`).join('\n') + '\n';
        out(help.slice(0, start) + modes + help.slice(end) + '\nCommand summaries (shared capability records):\n' + records.commands.map(command => `  ${command.name.padEnd(14)} ${command.summary}${command.availability === 'unavailable' ? ` [unavailable: ${command.reason}]` : ''}`).join('\n') + '\n');
      }
      return 0;
    }
    const required = (name: string): string => { const value = values[name]; if (!value) throw new Refused(`--${name} is required`); return value; };
    const root = values.target ?? process.cwd();
    const sourceRoot = values['source-root'];
    if (values['configuration-home'] && !['root', 'directory'].includes(values['configuration-home'])) throw new Refused('--configuration-home must be root or directory');
    if (values.mode && !['bootstrap', 'adopt', 'migrate'].includes(values.mode)) throw new Refused('--mode must be bootstrap, adopt or migrate');
    if (flags.has('apply') && flags.has('preview')) throw new Refused('--apply conflicts with --preview');
    const track = (values.track ?? 'existing') as Track;
    if (!['greenfield', 'existing', 'research'].includes(track)) throw new Refused(`invalid track: ${track}`);
    if (parsed.command === 'status') {
      for (const flag of flags) if (!['json', 'non-interactive', 'preview', 'dry-run'].includes(flag)) throw new Refused(`status is read-only; --${flag} is not supported`);
      for (const name of Object.keys(values)) if (!['target', 'source-root', 'scope', 'registry'].includes(name)) throw new Refused(`status does not support --${name}`);
      const scope = discoverScope({ target: values.target });
      if (scope.state === 'ambiguous') {
        const result = { state: 'input-required', questions: [{ id: 'scope', prompt: 'Select a project root using --target.', candidates: scope.candidates }] };
        out(flags.has('json') ? jsonText(result) : `Project scope is ambiguous. Use --target to select a repository:\n${scope.candidates.map(candidate => `  ${candidate.path}`).join('\n')}\n`);
        return 2;
      }
      const distribution = locateDistribution(sourceRoot);
      const resolution = resolveRepositoryConfiguration({ root: scope.root!, packagedBaseline: distribution.config, packagedDefinitions: packagedConfigurationDefinitions(distribution), scope: values.scope });
      const report = readWork({ ...workOptionsForConfiguration(scope.root!, resolution.config), ...(values.registry ? { registryFile: values.registry } : {}) });
      const summary = report.state === 'missing' || report.state === 'invalid' ? undefined : summarizeWork(report);
      out(flags.has('json') ? jsonText({ ...report, ...(summary ? { summary } : {}), ...(values.scope ? { scope: values.scope } : {}), configurationSources: Object.entries(resolution.inputs).map(([path, sha256]) => ({ path, sha256 })) }) : humanStatus(report, summary));
      return summary ? 0 : 1;
    }
    const answers = values.answers ? readJson<AnswersDocument>(path.resolve(values.answers)) : undefined;
    const ask = flags.has('json') || flags.has('non-interactive') ? undefined : io.ask ?? (process.stdin.isTTY ? async (prompt: string): Promise<string> => { const terminal = createInterface({ input: process.stdin, output: process.stderr }); try { return await terminal.question(prompt + '\n> '); } finally { terminal.close(); } } : undefined);
    const authorKind = values['performed-by'] === 'agent' ? 'agent-assisted' as const : 'deterministic' as const;
    if (values['performed-by'] && !['agent', 'deterministic'].includes(values['performed-by'])) throw new Refused('--performed-by must be agent or deterministic');
    const reportProvenance = (plan: MigrationPlan): MigrationPlan => {
      const result = authorKind === 'agent-assisted' ? annotateEffects(plan, authorKind, values.instruction) : plan;
      for (const warning of result.execution?.warnings ?? []) error(`Warning: ${warning}\n`);
      return result;
    };
    if (parsed.command === 'init') return await runInitCli({ values, flags, answers, out, error, ask, reviewRepositoryPlan: reportProvenance });
    const selectedScope = async (): Promise<string | undefined> => {
      const scope = discoverScope({ target: values.target });
      if (scope.state === 'selected') return scope.root;
      if (ask) {
        const answer = await ask(`Select the project scope:\n${scope.candidates.map((candidate, index) => `${index + 1}. ${candidate.path} (${candidate.evidence.join(', ')})`).join('\n')}\nEnter its number:`);
        const index = Number(answer.trim()) - 1;
        if (!Number.isInteger(index) || index < 0 || index >= scope.candidates.length) throw new Refused('scope selection must match a listed candidate');
        return scope.candidates[index].path;
      }
      out(jsonText({ state: 'input-required', questions: [{ id: 'scope', prompt: 'Select a project root using --target.', candidates: scope.candidates }] }));
      return undefined;
    };
    const input = <T,>(): T => readJson<T>(path.resolve(required('input')));
    let configurationInputs: Record<string, string | null> = {};
    const applyOrPreview = (plan: MigrationPlan): void => { const reviewed = reportProvenance(bindPlanInputs(plan, configurationInputs)); out(jsonText(flags.has('apply') ? applyPlan(reviewed, { dryRun: flags.has('dry-run') }) : reviewed)); };
    if (parsed.command === 'hooks') {
      if (values.scope) throw new Refused('Git guards apply to the repository; select a project --target rather than a capability --scope');
      const selected = await selectedScope(); if (!selected) return 2;
      if (!parsed.subcommand || parsed.subcommand === 'inspect') { out(jsonText(inspectGitGuards({ root: selected, sourceRoot }))); return 0; }
      const dryRun = flags.has('dry-run') || flags.has('preview');
      if (['enable', 'disable'].includes(parsed.subcommand)) {
        if (flags.has('local') === flags.has('repo')) throw new Refused('choose exactly one scope: --local for this checkout or --repo for committed policy');
        const enabled = parsed.subcommand === 'enable';
        if (flags.has('local')) out(jsonText(setLocalGitGuards({ root: selected, enabled, dryRun })));
        else {
          const plan = reportProvenance(planRepositoryGitGuards({ root: selected, enabled, alignment: { confirmed: true, instruction: values.instruction ?? `cli:hooks ${parsed.subcommand} --repo` } }));
          out(jsonText(dryRun ? { state: 'preview', scope: 'repository', plan, preflight: applyPlan(plan, { dryRun: true }) } : { scope: 'repository', result: applyPlan(plan), policy: inspectGitGuards({ root: selected, sourceRoot }) }));
        }
        return 0;
      }
      if (!['resume', 'rollback'].includes(parsed.subcommand)) throw new Refused('use hooks inspect, enable/disable --local/--repo, resume or rollback');
      const selectedPlan = values.plan ? readJson<MigrationPlan>(path.resolve(values.plan)) : undefined;
      if (selectedPlan) { validatePlan(selectedPlan); if (targetRoot(selectedPlan.root) !== selected || !selectedPlan.gitGuardActivation) throw new Refused('guard recovery plan must select this target and an activation descriptor'); }
      out(jsonText(recoverGitGuardInstallation({ root: selected, mode: parsed.subcommand as 'resume' | 'rollback', dryRun: flags.has('dry-run'), ...(selectedPlan?.gitGuardActivation ? { activation: selectedPlan.gitGuardActivation } : {}) }))); return 0;
    }
    if (parsed.command === 'idea') {
      const selected = await selectedScope(); if (!selected) return 2;
      if (parsed.ideaText !== undefined && values.input) throw new Refused('idea text and --input cannot be combined; use one capture source');
      const supplied = values.input ? input<Record<string, unknown>>() : {};
      if (!supplied || typeof supplied !== 'object' || Array.isArray(supplied) || Object.keys(supplied).some(key => !['text', 'title', 'source', 'requestId', 'capabilityId', 'ownerId', 'contextPath'].includes(key))) throw new Refused('idea input must contain only text, title, source, requestId, capabilityId, ownerId or contextPath');
      for (const [key, value] of Object.entries(supplied)) if (typeof value !== 'string') throw new Refused(`idea ${key} must be text`);
      for (const [flag, key] of [['title', 'title'], ['capability', 'capabilityId'], ['owner', 'ownerId'], ['request-id', 'requestId'], ['instruction', 'source']]) if (values[flag] !== undefined && supplied[key] !== undefined && values[flag] !== supplied[key]) throw new Refused(`--${flag} conflicts with idea input ${key}`);
      const contextRelative = path.relative(selected, process.cwd());
      const localContext = contextRelative === '' || contextRelative !== '..' && !contextRelative.startsWith(`..${path.sep}`) && !path.isAbsolute(contextRelative) ? process.cwd() : undefined;
      const ideaDistribution = locateDistribution(sourceRoot);
      const resolution = resolveRepositoryConfiguration({ root: selected, packagedBaseline: ideaDistribution.config, packagedDefinitions: packagedConfigurationDefinitions(ideaDistribution), scope: values.scope });
      const capture = { root: selected, sourceRoot, resolution, text: parsed.ideaText ?? supplied.text as string | undefined, title: values.title ?? supplied.title as string | undefined, source: values.instruction ?? supplied.source as string | undefined, requestId: values['request-id'] ?? supplied.requestId as string | undefined, capabilityId: values.capability ?? supplied.capabilityId as string | undefined, ownerId: values.owner ?? supplied.ownerId as string | undefined, contextPath: supplied.contextPath as string | undefined ?? localContext };
      let result = planIdeaCapture(capture);
      let attempts = 0;
      while (result.state === 'input-required' && ask && result.questions.length) {
        if (++attempts > 8) throw new Refused('idea questions did not converge; select a valid owner and capture text');
        const question = result.questions[0];
        const reply = await ask(`${question.prompt}${question.options ? `\nOptions: ${JSON.stringify(question.options)}` : ''}`);
        if (/capability/i.test(question.id)) capture.capabilityId = reply.trim();
        else if (/owner/i.test(question.id)) capture.ownerId = reply.trim();
        else if (/text/i.test(question.id)) capture.text = reply;
        else { out(jsonText(result)); return 2; }
        result = planIdeaCapture(capture);
      }
      if (result.state === 'input-required' || result.state === 'setup-needed') { out(jsonText(result)); return 2; }
      if (!result.plan) { out(jsonText(result)); return 0; }
      const plan = reportProvenance(result.plan);
      if (flags.has('preview') || flags.has('dry-run')) { out(jsonText({ ...result, plan, ...(flags.has('dry-run') ? { preflight: applyPlan(plan, { dryRun: true }) } : {}) })); return 0; }
      const effect = applyPlan(plan); const { plan: ignoredPlan, ...summary } = result;
      out(jsonText({ ...summary, state: 'captured', result: effect })); return 0;
    }
    if (values.scope && ['init', 'bootstrap', 'adopt', 'plan', 'migrate'].includes(parsed.command)) throw new Refused('--scope selects workflow/check views; adoption writes repository policy and require a project --target instead');
    if (parsed.command === 'doctor') {
      const selected = await selectedScope(); if (!selected) return 2;
      const report = await diagnoseRepository({ root: selected, sourceRoot, scope: values.scope });
      if (ask) error(jsonText(report));
      if (!report.repairable.length || !flags.has('repair') && !flags.has('preview') && (!ask || (await ask('Show a repair preview? Type preview to continue.')).trim() !== 'preview')) { out(jsonText(report)); return report.mechanicalPassed ? 0 : 1; }
      const plan = reportProvenance(previewRepairs({ root: selected, sourceRoot, report, alignment: { confirmed: true, instruction: values.instruction ?? 'terminal:requested-doctor-repair-preview' }, kind: authorKind, source: values.instruction }));
      if (flags.has('dry-run')) { out(jsonText({ report, repair: { plan, preflight: applyPlan(plan, { dryRun: true }) } })); return 0; }
      if (ask) error(humanPreview(plan));
      if (flags.has('apply') && !values.instruction) throw new Refused('headless repair application requires --instruction SOURCE for the accepted concrete scope');
      if (flags.has('apply') || ask && !flags.has('preview') && (await ask('Apply this exact repair preview? Type apply to continue.')).trim() === 'apply') { const result = applyPlan(plan); const verification = await diagnoseRepository({ root: selected, sourceRoot, scope: values.scope }); out(jsonText({ report, repair: { plan, result }, verification })); return verification.mechanicalPassed ? 0 : 1; }
      out(jsonText({ report, repair: { plan } }));
      return report.mechanicalPassed ? 0 : 1;
    }
    if (['config', 'work', 'artifacts', 'packet'].includes(parsed.command)) {
      const selected = await selectedScope(); if (!selected) return 2;
      const distribution = locateDistribution(sourceRoot);
      const resolution = resolveRepositoryConfiguration({ root: selected, packagedBaseline: distribution.config, packagedDefinitions: packagedConfigurationDefinitions(distribution), scope: values.scope });
      configurationInputs = resolution.inputs;
      if (parsed.command === 'config') { if (parsed.subcommand !== 'explain') throw new Refused('use config explain'); out(jsonText(resolution)); return 0; }
      if (parsed.command === 'work') {
        const workOptions = { ...workOptionsForConfiguration(selected, resolution.config), ...(values.registry ? { registryFile: values.registry } : {}) };
        if (authorKind === 'agent-assisted' && parsed.subcommand !== 'list') throw new Refused('work writers accept supported deterministic operations; AI-authored semantic changes need an agent-assisted migration/repair preview with a warning');
        if (parsed.subcommand === 'list' || !parsed.subcommand) { const report = readWork(workOptions); out(jsonText(report)); return report.state === 'invalid' ? 1 : 0; }
        if (parsed.subcommand === 'recover') { out(jsonText(recoverWork(workOptions, { dryRun: flags.has('dry-run') }))); return 0; }
        if (parsed.subcommand === 'apply') { const plan = readJson<WorkPlan>(path.resolve(required('plan'))); if (targetRoot(plan.target) !== selected || plan.registryFile !== workOptions.registryFile) throw new Refused('work plan target or registry conflicts with selected scope/policy'); out(jsonText(applyWorkPlan(plan, { dryRun: flags.has('dry-run') }))); return 0; }
        const plan = parsed.subcommand === 'create' ? planWorkCreate(workOptions, values.input ? input<WorkCreateInput>() : { capabilityId: required('capability'), statusFile: required('status-file'), title: required('title'), owner: required('owner') }) : parsed.subcommand === 'update' ? planWorkUpdate(workOptions, input<WorkUpdateInput>()) : parsed.subcommand === 'migrate' ? planWorkMigration(workOptions) : undefined;
        if (!plan) throw new Refused('unknown work operation');
        const bound = bindWorkPlanInputs(plan, resolution.inputs);
        out(jsonText(flags.has('apply') ? applyWorkPlan(bound, { dryRun: flags.has('dry-run') }) : bound)); return 0;

      }
      if (parsed.command === 'artifacts') {
        if (parsed.subcommand === 'list' || !parsed.subcommand) { out(jsonText(loadArtifactCatalog(sourceRoot))); return 0; }
        if (parsed.subcommand !== 'plan') throw new Refused('unknown artifacts operation');
        const result = previewArtifacts({ ...input<Parameters<typeof previewArtifacts>[0]>(), root: selected, resolution, sourceRoot });
        if (result.plan && flags.has('apply')) applyOrPreview(result.plan); else out(jsonText(result)); return result.ready ? 0 : 2;
      }
      const operation = parsed.subcommand;
      if (operation === 'migrate') { applyOrPreview(planPacketMigration({ ...input<Parameters<typeof planPacketMigration>[0]>(), root: selected })); return 0; }
      if (operation === 'close') {
        const packet = readExecutionPacket(selected, required('input'));
        const verification = await diagnoseRepository({ root: selected, sourceRoot, scope: values.scope });
        out(jsonText({ state: packet.closed && verification.mechanicalPassed ? 'scope-closed' : 'incomplete', packet, verification, note: 'Closure validates recorded result/check/review evidence and runs packaged checks; it does not grant PR, merge or publication permission.' }));
        return packet.closed && verification.mechanicalPassed ? 0 : 1;
      }
      if (operation === 'read') { out(jsonText(readExecutionPacket(selected, required('input')))); return 0; }
      if (operation === 'plan') { const result = planExecutionPacket({ ...input<Parameters<typeof planExecutionPacket>[0]>(), root: selected, config: resolution.config, resolution, sourceRoot }); if (result.plan) applyOrPreview(result.plan); else out(jsonText(result)); return result.state === 'input-required' ? 2 : 0; }
      if (operation === 'update') {
        const selectedInput = input<Parameters<typeof planSliceTransition>[0]>();
        if (selectedInput.status === 'complete') { const checks = await checkRepository({ root: selected, sourceRoot, scope: values.scope }); if (!checks.ok) { out(jsonText({ state: 'verification-failed', checks })); return 1; } }
        applyOrPreview(planSliceTransition({ ...selectedInput, root: selected }));
      }
      else if (operation === 'archive') applyOrPreview(planPacketArchive({ ...input<Parameters<typeof planPacketArchive>[0]>(), root: selected, config: resolution.config, sourceRoot }));
      else if (operation === 'vibe') applyOrPreview(planVibeCheckpoint({ ...input<Parameters<typeof planVibeCheckpoint>[0]>(), root: selected }));
      else throw new Refused('unknown packet operation');
      return 0;
    }
    const command = parsed.command === 'migrate' ? parsed.subcommand ?? 'plan' : parsed.command;
    if (command === 'inspect') out(jsonText(inspectRepository({ root, track, sourceRoot, scope: values.scope })));
    else if (command === 'questions') out(jsonText(getQuestions({ root, track, sourceRoot, answers, scope: values.scope })));
    else if (command === 'plan' || command === 'bootstrap' || command === 'adopt') {
      if (!answers) throw new Refused('--answers FILE with complete aligned decisions is required; run inspect and questions first');
      const mode = parsed.command === 'migrate' ? 'migrate' : command === 'bootstrap' ? 'bootstrap' : command === 'adopt' ? 'adopt' : (values.mode ?? (track === 'greenfield' ? 'bootstrap' : 'adopt'));
      if (!['bootstrap', 'adopt', 'migrate'].includes(mode)) throw new Refused(`invalid mode: ${mode}`);
      const basePlan = createPlan({ root, name: required('name'), track, mode: mode as 'bootstrap' | 'adopt' | 'migrate', answers, sourceRoot, frameworkPath: values['framework-path'], configurationHome: values['configuration-home'] as 'root' | 'directory' | undefined, upgradeBaseline: flags.has('upgrade-baseline') });
      const distribution = locateDistribution(sourceRoot);
      const plan = reportProvenance(augmentGitGuardPlan(basePlan, { config: plannedRepositoryConfiguration(basePlan, distribution.config), sourceRoot, upgradeRuntime: flags.has('upgrade-baseline') }).plan);
      out(jsonText(plan));
    } else if (command === 'apply') {
      const plan = readJson<MigrationPlan>(path.resolve(required('plan')));
      if (values.target && targetRoot(values.target) !== targetRoot(plan.root)) throw new Refused('--target conflicts with the plan repository');
      out(jsonText(applyPlan(reportProvenance(plan), { dryRun: flags.has('dry-run') })));
    } else if (command === 'resume' || command === 'rollback') out(jsonText(command === 'resume' ? resumeMigration({ root, journal: required('journal') }) : rollbackMigration({ root, journal: required('journal') })));
    else if (command === 'verify') {
      const result = verifyPlan(readJson<MigrationPlan>(path.resolve(required('plan')))); out(jsonText(result)); return result.ok ? 0 : 1;
    } else if (command === 'check') {
      const result = await checkRepository({ root, sourceRoot, frameworkPath: values['framework-path'], scope: values.scope }); out(jsonText(result)); return result.ok ? 0 : 1;
    } else if (command === 'export-skill') out(jsonText(exportSkill({ output: required('output'), sourceRoot, dryRun: flags.has('dry-run') })));
    else throw new Refused(`unknown command: ${command}`);
    return 0;
  } catch (failure) { error(`Refused: ${(failure as Error).message}\n`); return 1; }
}

void runCli(process.argv.slice(2)).then(code => { process.exitCode = code; });
