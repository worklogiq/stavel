import path from 'node:path';
import { assembleManagedSkillExport } from '../export/managed-export.service.js';
import { Refused, jsonText, readJson, targetRoot } from '../filesystem/filesystem.service.js';
import { inspectManagedSkills } from './inspection.service.js';
import type { ManagedSkillsCliRequest } from './managed-cli.types.js';
import { applyManagedSkills } from './managed-skills.service.js';
import type {
  ManagedSkillHost,
  ManagedSkillScope,
  ManagedSkillsInspection,
  ManagedSkillsOptions,
  ManagedSkillsPlan,
} from './managed-skills.types.js';
import { planManagedSkills } from './planning.service.js';
import { readManagedSkillsRecovery, recoverManagedSkills } from './recovery.service.js';

export const actions = [
  'inspect',
  'install',
  'ensure',
  'update',
  'remove',
  'resume',
  'rollback',
] as const;

export const supportedHosts: ManagedSkillHost[] = ['codex', 'claude-code'];

export const help =
  'Usage: stavel skills <inspect|install|ensure|update|remove|resume' +
  '|rollback> [options]\n\n  --agent codex,claude-code   Explicit ' +
  'hosts; no implicit both-host selection.\n  --scope user|project    ' +
  '   User scope is the default; project requires --target.\n  ' +
  '--user-home PATH           Select an isolated/alternate user home ' +
  '(user scope only).\n  --target PATH              Project root for ' +
  'explicit project scope.\n  --save-selection           Remember ' +
  'selected hosts in this scope for later commands.\n  --preview      ' +
  '            Emit a sealed managed plan without writes.\n  ' +
  '--dry-run                  Preflight that plan without writes.\n  ' +
  '--json                     Structured output; never prompt.\n  ' +
  '--non-interactive          Never prompt; unresolved selection ' +
  'exits 2.\n  --plan FILE                Apply a retained sealed ' +
  'preview for the matching operation.\n  --journal RELATIVE         ' +
  'Exact recovery journal for resume/rollback; without a plan,\n      ' +
  '                       require explicit --user-home or project ' +
  '--scope/--target.\n  --allow-downgrade          Explicitly allow ' +
  'an older selected package during update.\n  --source-root PATH     ' +
  '    Select complete package or standalone-export source.\n\nInspect ' +
  'is read-only. Install/ensure install missing skills; stale skills ' +
  'require\nexplicit update. Mutations apply by default; ' +
  'preview/dry-run write nothing, including\nsaved choices. ' +
  'Resume/rollback require the original managed wrapper, not its ' +
  'inner\ngeneric plan. Removal preserves modified files and custom ' +
  'additions and reports them.\nRecovery can load the exact sealed ' +
  'wrapper durably retained in its managed journal;\nolder journals ' +
  'require the retained --plan. If removal deletes the selected ' +
  'runtime,\nuse another compatible Stavel CLI for recovery. Skill ' +
  'bytes do not prove host discovery\nor invocation. Other ' +
  'plugin/enterprise copies\nand their precedence remain unverified. ' +
  'No agent download, npm lifecycle hook or\nrepository adoption is ' +
  'required. Missing input exits 2; refusal/failure exits 1.\n';

export function hosts(value: string): ManagedSkillHost[] {
  const selected = value.split(',').map((host) => host.trim());
  if (
    !selected.length ||
    selected.some((host) => !supportedHosts.includes(host as ManagedSkillHost)) ||
    new Set(selected).size !== selected.length
  )
    throw new Refused(
      '--agent must select codex and/or claude-code once each, separated by commas',
    );
  return selected as ManagedSkillHost[];
}

export function line(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ');
}

export function humanInspection(report: ManagedSkillsInspection): string {
  const output = [`Stavel skills (${report.scope}): ${line(report.root)}`];
  if (report.inputRequired)
    output.push(
      'Host selection is required. Use --agent codex,claude-code to ' + 'select one or both hosts.',
    );
  for (const item of report.installations) {
    output.push(`${item.host}: ${item.state} — ${line(item.absoluteDestination)}`);
    for (const finding of item.findings) output.push(`  Finding: ${line(finding)}`);
    if (item.additions.length) output.push(`  Unowned additions: ${item.additions.length}`);
    if (item.state === 'stale')
      output.push('  Use skills update explicitly to refresh this installation.');
  }
  if (report.recovery) {
    output.push(
      'Recovery required: ' +
        line(report.recovery.journal) +
        '; ' +
        (report.recovery.managedPlanAvailable
          ? 'the original managed plan is available in the journal. Use skills ' +
            'resume or skills rollback with --journal and an explicit ' +
            '--user-home or project --scope/--target.'
          : 'use the retained original --plan with skills resume or skills rollback.'),
    );
    if (report.recovery.finding)
      output.push(`  Recovery finding: ${line(report.recovery.finding)}`);
  }
  output.push(...report.notes);
  return output.join('\n') + '\n';
}

export function verifySelection(wrapper: ManagedSkillsPlan, values: Record<string, string>): void {
  if (
    wrapper?.kind !== 'stavel-managed-skills-plan' ||
    !wrapper.request ||
    !wrapper.root ||
    !wrapper.sourceRoot
  )
    throw new Refused('--plan requires a complete sealed managed skill wrapper');
  if (values.scope && values.scope !== wrapper.request.scope)
    throw new Refused('--scope conflicts with the managed plan');
  if (
    values.target &&
    (wrapper.request.scope !== 'project' || targetRoot(values.target) !== wrapper.root)
  )
    throw new Refused('--target conflicts with the managed plan');
  if (
    values['user-home'] &&
    (wrapper.request.scope !== 'user' || targetRoot(values['user-home']) !== wrapper.root)
  )
    throw new Refused('--user-home conflicts with the managed plan');
  if (
    values['source-root'] &&
    assembleManagedSkillExport({ sourceRoot: values['source-root'] }).root !== wrapper.sourceRoot
  )
    throw new Refused('--source-root conflicts with the managed plan');
  if (
    values.agent &&
    hosts(values.agent).sort().join(',') !== [...wrapper.request.hosts].sort().join(',')
  )
    throw new Refused('--agent conflicts with the managed plan');
}

export function readManagedPlan(filename: string): ManagedSkillsPlan {
  const document = readJson<
    ManagedSkillsPlan | { kind: 'stavel-managed-skills-failure'; managedPlan: ManagedSkillsPlan }
  >(path.resolve(filename));
  return document?.kind === 'stavel-managed-skills-failure'
    ? document.managedPlan
    : (document as ManagedSkillsPlan);
}

export function recover(
  action: 'resume' | 'rollback',
  wrapper: ManagedSkillsPlan,
  request: ManagedSkillsCliRequest,
  preview: boolean,
): number {
  const result = recoverManagedSkills(wrapper, {
    mode: action,
    journal: request.values.journal,
    dryRun: preview,
  });
  const note =
    'Recovery preview checks wrapper/journal identity only; actual ' +
    'snapshots and transitions are validated during recovery.';
  request.out(
    request.flags.has('json')
      ? jsonText({ ...result, ...(preview ? { notes: [note] } : {}) })
      : 'Managed skills ' +
          action +
          ': ' +
          (preview ? `${result.state}; no changes applied. ${note}` : result.state) +
          '.\n',
  );
  return 0;
}

export function applyMutation(
  action: string,
  wrapper: ManagedSkillsPlan,
  request: ManagedSkillsCliRequest,
): number {
  try {
    renderMutation(
      action,
      wrapper,
      applyManagedSkills(wrapper),
      request.out,
      request.flags.has('json'),
    );
    return 0;
  } catch (failure) {
    const message = (failure as Error).message,
      journal = `.stavel/journals/${wrapper.plan.id}.json`;
    request.out(
      jsonText({
        kind: 'stavel-managed-skills-failure',
        schemaVersion: 1,
        state: 'failed',
        message,
        journal,
        managedPlan: wrapper,
      }),
    );
    (request.error ?? ((text) => process.stderr.write(text)))(
      'Refused: ' +
        message +
        '\nThe complete sealed managed plan is retained in stdout, ' +
        'including human mode. Save that JSON as a file. If application ' +
        'was interrupted, inspect the reported journal and use skills ' +
        'resume|rollback --plan FILE --journal ' +
        journal +
        '. This failure document is accepted by --plan. Preflight refusals ' +
        'may have no journal or effects.\n',
    );
    return 1;
  }
}

/** Terminal/agent adapter only. Filesystem ownership and sealed-plan validation stay in the service. */
export async function runManagedSkillsCli(request: ManagedSkillsCliRequest): Promise<number> {
  const { values, flags, out } = request;
  if (flags.has('help') || flags.has('h')) {
    out(
      flags.has('json')
        ? jsonText({
            command: 'skills',
            subcommands: actions,
            hosts: supportedHosts,
            defaultScope: 'user',
            help,
          })
        : help,
    );
    return 0;
  }
  const action = request.subcommand ?? 'inspect';
  if (!(actions as readonly string[]).includes(action))
    throw new Refused(`unknown skills operation: ${action}`);
  for (const name of Object.keys(values))
    if (
      ![
        'agent',
        'scope',
        'user-home',
        'target',
        'source-root',
        'plan',
        'journal',
        'instruction',
      ].includes(name)
    )
      throw new Refused(`skills does not support --${name}`);
  for (const flag of flags)
    if (
      ![
        'json',
        'non-interactive',
        'preview',
        'dry-run',
        'apply',
        'save-selection',
        'allow-downgrade',
      ].includes(flag)
    )
      throw new Refused(`skills does not support --${flag}`);
  if (flags.has('apply') && (flags.has('preview') || flags.has('dry-run')))
    throw new Refused('--apply conflicts with --preview/--dry-run');
  if (values.scope && !['user', 'project'].includes(values.scope))
    throw new Refused('--scope must be user or project for skills');
  if (flags.has('allow-downgrade') && action !== 'update')
    throw new Refused('--allow-downgrade is only supported by skills update');
  if (flags.has('save-selection') && !['install', 'ensure', 'update'].includes(action))
    throw new Refused('--save-selection is only supported by skills install/ensure/update');
  if (action === 'inspect' && (values.plan || values.journal || flags.has('apply')))
    throw new Refused('skills inspect is read-only and does not apply plans or recover journals');
  if (values.journal && !['resume', 'rollback'].includes(action))
    throw new Refused('--journal is only supported by skills resume/rollback');
  const preview = flags.has('preview') || flags.has('dry-run');
  const ask = flags.has('json') || flags.has('non-interactive') ? undefined : request.ask;
  if (values.plan) {
    if (flags.has('save-selection') || flags.has('allow-downgrade'))
      throw new Refused(
        'saved managed plans already bind save-selection and downgrade ' +
          'choices; regenerate to change them',
      );
    const wrapper = readManagedPlan(values.plan);
    verifySelection(wrapper, values);
    if (action === 'resume' || action === 'rollback') {
      return recover(action, wrapper, request, preview);
    }
    if (wrapper.request.operation !== (action === 'ensure' ? 'install' : action))
      throw new Refused('skills operation conflicts with the retained managed plan');
    if (!preview) return applyMutation(action, wrapper, request);
    applyManagedSkills(wrapper, { dryRun: true });
    if (preview)
      out(
        flags.has('json')
          ? jsonText(wrapper)
          : 'Managed skills ' +
              action +
              ' preview: ' +
              `${wrapper.plan.operations.length}` +
              ' file operations; no changes applied. Use --json to retain the ' +
              'sealed wrapper.\n',
      );
    return 0;
  }
  const scope = (values.scope ?? 'user') as ManagedSkillScope;
  if (scope === 'project' && !values.target)
    throw new Refused('project-scoped skills require explicit --target PATH');
  if (scope === 'project' && values['user-home'])
    throw new Refused('--user-home is only valid for user-scoped skills');
  if (scope === 'user' && values.target)
    throw new Refused('use --scope project with --target, or --user-home for user scope');
  if (action === 'resume' || action === 'rollback') {
    if (!values.journal || (scope === 'user' && !values['user-home']))
      throw new Refused(
        'skills ' +
          action +
          ' requires the original --plan FILE or an exact --journal with ' +
          'explicit --user-home or project --scope/--target',
      );
    const wrapper = readManagedSkillsRecovery({
      root: targetRoot(scope === 'user' ? values['user-home'] : values.target),
      journal: values.journal,
    });
    verifySelection(wrapper, values);
    return recover(action, wrapper, request, preview);
  }
  const options: ManagedSkillsOptions = {
    sourceRoot: values['source-root'],
    userHome: values['user-home'],
    projectRoot: values.target,
    scope,
    hosts: values.agent === undefined ? undefined : hosts(values.agent),
  };
  let inspection = inspectManagedSkills(options);
  let saveChoices = flags.has('save-selection');
  if (inspection.inputRequired && action !== 'inspect' && ask) {
    const choice = (
      await ask(
        'Select skill hosts: 1. Codex  2. Claude Code  3. Both. Enter 1, ' +
          '2, 3 or comma-separated host IDs:',
      )
    ).trim();
    options.hosts =
      choice === '1'
        ? ['codex']
        : choice === '2'
          ? ['claude-code']
          : choice === '3'
            ? ['codex', 'claude-code']
            : hosts(choice);
    if (!saveChoices) {
      const answer = (
        await ask(
          'Remember this host selection for later skills commands in this ' +
            'scope? yes/no (default no):',
        )
      )
        .trim()
        .toLowerCase();
      if (!['', 'no', 'n', 'yes', 'y'].includes(answer))
        throw new Refused('remember-selection answer must be yes or no');
      saveChoices = ['yes', 'y'].includes(answer);
    }
    inspection = inspectManagedSkills(options);
  }
  if (action === 'inspect' || inspection.inputRequired) {
    out(
      flags.has('json')
        ? jsonText({
            state: inspection.inputRequired ? 'input-required' : 'inspected',
            ...inspection,
            ...(inspection.inputRequired
              ? {
                  questions: [
                    {
                      id: 'skills.hosts',
                      prompt: 'Select codex and/or claude-code using --agent.',
                    },
                  ],
                }
              : {}),
          })
        : humanInspection(inspection),
    );
    return inspection.inputRequired ? 2 : 0;
  }
  const wrapper = planManagedSkills({
    ...options,
    operation: action === 'ensure' ? 'install' : (action as 'install' | 'update' | 'remove'),
    saveChoices,
    allowDowngrade: flags.has('allow-downgrade'),
    alignment: {
      confirmed: true,
      instruction:
        values.instruction ??
        'cli:stavel skills ' +
          action +
          '; scope=' +
          scope +
          '; agents=' +
          inspection.hosts.join(',') +
          '; save-selection=' +
          `${saveChoices}`,
    },
  });
  if (preview) {
    if (flags.has('dry-run')) applyManagedSkills(wrapper, { dryRun: true });
    out(
      flags.has('json')
        ? jsonText(wrapper)
        : 'Managed skills ' +
            action +
            ' preview (' +
            scope +
            '): ' +
            `${wrapper.plan.operations.length}` +
            ' file operations; no changes applied. Use --json to retain the ' +
            'sealed wrapper.\n',
    );
    return 0;
  }
  return applyMutation(action, wrapper, request);
}

export function renderMutation(
  action: string,
  wrapper: ManagedSkillsPlan,
  result: ReturnType<typeof applyManagedSkills>,
  out: (text: string) => void,
  json: boolean,
): void {
  const state = wrapper.residuals.length
    ? 'completed-with-residuals'
    : result.changed
      ? 'complete'
      : 'unchanged';
  if (json)
    out(
      jsonText({
        state,
        operation: action,
        root: wrapper.root,
        scope: wrapper.request.scope,
        hosts: wrapper.request.hosts,
        residuals: wrapper.residuals,
        result,
      }),
    );
  else
    out(
      'Managed skills ' +
        action +
        ': ' +
        state +
        ' (' +
        wrapper.request.scope +
        '); ' +
        `${result.changed}` +
        ' file changes.\n' +
        wrapper.request.hosts.join(', ') +
        ': ' +
        line(wrapper.root) +
        '\n' +
        (wrapper.residuals.length
          ? `Preserved residuals:\n${wrapper.residuals.map(line).join('\n')}\n`
          : '') +
        'Host discovery and invocation remain unverified.\n',
    );
}

export type { ManagedSkillsCliRequest } from './managed-cli.types.js';
