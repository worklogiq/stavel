import path from 'node:path';
import { Refused, fileBytes, jsonText } from '../filesystem/filesystem.service.js';
import type { Track } from '../framework.types.js';
import { readPhilosophyRequest } from '../philosophies/philosophy-request.service.js';
import { describeDecisionSessionReset } from '../guided/decision-session.service.js';
import { prepareGuidedInit as guidedInit } from '../guided/guided.service.js';
import { discoverScope } from '../guided/scope.service.js';
import { inspectManagedSkills } from '../managed-skills/inspection.service.js';
import type {
  ManagedSkillScope,
  ManagedSkillsInspection,
  ManagedSkillsOptions,
} from '../managed-skills/managed-skills.types.js';
import type { InitCliRequest } from './init-cli.types.js';
import { help } from './init-help.defaults.js';
import { retainedPlan, selectedHosts, validateRetainedSelection } from './init-options.cli.js';
import { finish } from './init-rendering.cli.js';
import { composeInitOrchestration } from './orchestration-planning.service.js';
import { initializationReadiness } from './readiness.service.js';

/** Command decisions only; the coordinator owns checked cross-domain effects. */
export async function runInitCli(request: InitCliRequest): Promise<number> {
  const { values, flags, out } = request;
  if (flags.has('help') || flags.has('h')) {
    out(flags.has('json') ? jsonText({ command: 'init', help }) : help);
    return 0;
  }
  for (const name of Object.keys(values))
    if (
      ![
        'target',
        'name',
        'track',
        'mode',
        'answers',
        'plan',
        'source-root',
        'framework-path',
        'instruction',
        'performed-by',
        'configuration-home',
        'agent',
        'user-home',
        'skill-scope',
        'scope',
        'with',
        'profile',
      ].includes(name)
    )
      throw new Refused(`init does not support --${name}`);
  for (const flag of flags)
    if (
      ![
        'json',
        'non-interactive',
        'preview',
        'dry-run',
        'apply',
        'reset-session',
        'upgrade-baseline',
        'save-selection',
        'worklogiq-defaults',
      ].includes(flag)
    )
      throw new Refused(`init does not support --${flag}`);
  if (values.scope)
    throw new Refused(
      '--scope selects workflow/check views; adoption writes repository ' +
        'policy and requires a project --target instead. Use --skill-scope ' +
        'for skill placement.',
    );
  if (flags.has('apply') && flags.has('preview'))
    throw new Refused('--apply conflicts with --preview');
  if (values['skill-scope'] && !['user', 'project'].includes(values['skill-scope']))
    throw new Refused('--skill-scope must be user or project');
  const ask = flags.has('json') || flags.has('non-interactive') ? undefined : request.ask;
  if (values.plan) {
    const plan = retainedPlan(values.plan);
    validateRetainedSelection(plan, request);
    return finish(plan, request);
  }
  if (
    (values.profile || flags.has('worklogiq-defaults')) &&
    !flags.has('preview') &&
    !flags.has('dry-run')
  )
    throw new Refused('Preview the preset first, then use the retained init envelope');
  const scope = discoverScope({ target: values.target });
  let root = scope.root;
  if (scope.state === 'ambiguous') {
    if (!ask) {
      out(
        jsonText({
          state: 'input-required',
          questions: [
            {
              id: 'scope',
              prompt: 'Select the project root using --target.',
              options: scope.candidates.map((candidate) => candidate.path),
            },
          ],
          scope,
        }),
      );
      return 2;
    }
    const answer = (
      await ask(
        'Select one exact project root:\n' +
          scope.candidates.map((candidate) => candidate.path).join('\n'),
      )
    ).trim();
    if (!scope.candidates.some((candidate) => candidate.path === answer))
      throw new Refused(
        'project scope must select an observed candidate; use --target for another path',
      );
    root = answer;
  }
  const skillScope = (values['skill-scope'] ?? 'user') as ManagedSkillScope;
  if (skillScope === 'project' && values['user-home'])
    throw new Refused('--user-home is only valid for user-scoped skill placement');
  const skills: ManagedSkillsOptions & { saveChoices?: boolean } = {
    sourceRoot: values['source-root'],
    projectRoot: root,
    scope: skillScope,
    userHome: values['user-home'],
    hosts: values.agent === undefined ? undefined : selectedHosts(values.agent),
    saveChoices: flags.has('save-selection'),
  };
  let inspection: ManagedSkillsInspection = inspectManagedSkills(skills);
  if (inspection.inputRequired && ask) {
    const choice = (
      await ask(
        'Select skill hosts: 1. Codex  2. Claude Code  3. Both. Enter 1, ' +
          '2, 3 or comma-separated host IDs:',
      )
    ).trim();
    skills.hosts =
      choice === '1'
        ? ['codex']
        : choice === '2'
          ? ['claude-code']
          : choice === '3'
            ? ['codex', 'claude-code']
            : selectedHosts(choice);
    if (!skills.saveChoices) {
      const remember = (
        await ask('Remember this host selection in its scope? yes/no (default no):')
      )
        .trim()
        .toLowerCase();
      if (!['', 'yes', 'y', 'no', 'n'].includes(remember))
        throw new Refused('remember-selection answer must be yes or no');
      skills.saveChoices = ['yes', 'y'].includes(remember);
    }
    inspection = inspectManagedSkills(skills);
  }
  const repositorySourceRoot = fileBytes(inspection.sourceRoot, 'config/assets.catalog.json')
    ? inspection.sourceRoot
    : path.join(inspection.sourceRoot, 'assets', 'framework');
  const blocked =
    inspection.recovery ||
    inspection.installations.some((item) => !['ready', 'missing'].includes(item.state));
  if (blocked) {
    out(
      jsonText({
        state: 'incomplete',
        root,
        domain: 'skills',
        readiness: initializationReadiness({ root: root!, sourceRoot: repositorySourceRoot }),
        skills: inspection,
        questions: [],
        findings: [
          'Use stavel update, conflict resolution or the exact ' +
            'owning journal recovery before init; repository work was not ' +
            'applied.',
        ],
      }),
    );
    return 1;
  }
  const sessionReset = flags.has('reset-session')
    ? describeDecisionSessionReset({ root: root!, cache: request.cache })
    : undefined;
  const prepared = await guidedInit({
    target: root,
    sourceRoot: repositorySourceRoot,
    name: values.name,
    track: values.track as Track | undefined,
    mode: values.mode as 'bootstrap' | 'adopt' | 'migrate' | undefined,
    answers: request.answers,
    ask: inspection.inputRequired ? undefined : ask,
    cache: request.cache,
    persistSession: false,
    resetSession: flags.has('reset-session'),
    frameworkPath: values['framework-path'],
    configurationHome: values['configuration-home'] as 'root' | 'directory' | undefined,
    upgradeBaseline: flags.has('upgrade-baseline'),
    profile: values.profile,
    worklogiqDefaults: flags.has('worklogiq-defaults'),
    philosophyPack: values.with ? readPhilosophyRequest(values.with) : undefined,
    ...(values.instruction
      ? { alignment: { confirmed: true, instruction: values.instruction } }
      : {}),
  });
  if (
    inspection.inputRequired ||
    prepared.state === 'input-required' ||
    prepared.state === 'incomplete'
  ) {
    out(
      jsonText({
        ...prepared,
        state:
          inspection.inputRequired || prepared.state === 'input-required'
            ? 'input-required'
            : 'incomplete',
        skills: inspection,
        questions: [
          ...(inspection.inputRequired
            ? [{ id: 'skills.hosts', prompt: 'Select codex and/or claude-code using --agent.' }]
            : []),
          ...prepared.questions,
        ],
      }),
    );
    return inspection.inputRequired || prepared.state === 'input-required' ? 2 : 1;
  }
  const repositoryPlan =
    prepared.plan && (request.reviewRepositoryPlan?.(prepared.plan) ?? prepared.plan);
  const result = composeInitOrchestration({
    root: root!,
    sourceRoot: values['source-root'],
    repositoryPlan,
    skills,
    sessionReset,
    alignment: {
      confirmed: true,
      instruction:
        values.instruction ??
        repositoryPlan?.alignment.instruction ??
        'cli:requested-init-ensure-for-existing-selected-setup',
    },
  });
  if (!result.plan) {
    out(jsonText(result));
    return result.state === 'input-required' ? 2 : 1;
  }
  return finish(result.plan, request, prepared.preset);
}

export type { InitCliRequest } from './init-cli.types.js';
