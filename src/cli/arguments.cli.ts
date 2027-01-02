import { Refused } from '../filesystem/filesystem.service.js';
import type { Parsed } from './cli.types.js';

export function readOnlyRequested(flags: ReadonlySet<string>): boolean {
  return flags.has('preview') || flags.has('dry-run');
}

// Admission to an adapter is explicit. Its narrower option checks and the
// distinction between displaying a plan and preflighting it still apply.
const readOnlyRoutes = new Set([
  'context',
  // Keep query-specific validation and selection errors (exit 2).
  'capabilities list',
  'capabilities inspect',
  'changes',
  'changes history',
  'changes explain',
  'changes review',
  'changes adopt',
  'philosophies list',
  'philosophies resolve',
  'init',
  'plan',
  'adopt',
  'bootstrap',
  'navigation',
  'apply',
  'export-skill',
  'inspect',
  'questions',
  'verify',
  'check',
  'status',
  'doctor',
  'lint',
  'lint baseline',
  'migrate',
  'migrate plan',
  'migrate adopt',
  'migrate bootstrap',
  'migrate navigation',
  'migrate apply',
  'migrate export-skill',
  'migrate inspect',
  'migrate questions',
  'migrate verify',
  'migrate check',
  'hooks',
  'hooks inspect',
  'hooks enable',
  'hooks disable',
  'hooks resume',
  'hooks rollback',
  'skills',
  'skills inspect',
  'skills install',
  'skills ensure',
  'skills update',
  'update',
  'skills remove',
  'skills resume',
  'skills rollback',
  'philosophies adopt',
  'philosophies update',
  'config activate',
  'config explain',
  'idea',
  'task',
  'task promote',
  'defect',
  'work',
  'work list',
  'work review',
  'work archive',
  'work associate',
  'work associations',
  'work create',
  'work update',
  'work migrate',
  'work apply',
  'work recover',
  'work complete',
  'work legacy-inventory',
  'work legacy-preview',
  'artifacts',
  'artifacts list',
  'artifacts plan',
  'packet plan',
  'packet update',
  'packet archive',
  'packet vibe',
  'packet migrate',
  'packet supersede',
  'packet read',
  'packet close',
  'tracking',
  'tracking prepare',
  'tracking references',
  'tracking reconcile',
]);
const previewOnlyRoutes = new Set([
  'config edit',
  'work legacy-interpret',
  'tracking import',
  'tracking export',
  'tracking recover',
  'review close',
]);

export function readOnlyRefusal({ command, subcommand, flags, values }: Parsed) {
  if (!readOnlyRequested(flags)) return;
  const route = subcommand === undefined ? command : command + ' ' + subcommand;
  const recovery = ['resume', 'rollback', 'migrate resume', 'migrate rollback'].includes(route);
  const prepareExport = route === 'tracking prepare' && (values.operation || flags.has('apply'));
  const directCompletion = route === 'work complete' && flags.has('apply');
  if (
    !directCompletion &&
    !prepareExport &&
    (readOnlyRoutes.has(route) || (!flags.has('dry-run') && previewOnlyRoutes.has(route)))
  )
    return;
  const options = ['preview', 'dry-run'].filter((f) => flags.has(f)).map((f) => '--' + f);
  const reason = recovery
    ? 'migration recovery has no read-only mode. Inspect the target and retain the journal.'
    : 'this operation does not support the requested mode. Check stavel help for supported options.';
  return {
    code: 'unsupported-read-only-mode',
    command: route,
    flags: options,
    message: route + ' refuses ' + options.join(' ') + ': ' + reason,
  };
}

export function parse(argv: string[]): Parsed {
  const tokens = [...argv];
  const command = tokens.shift() ?? 'help';
  let subcommand = command === 'task' && tokens[0] === 'promote' ? tokens.shift() : undefined;
  const ideaText =
    ['idea', 'task'].includes(command) && tokens[0] && !tokens[0].startsWith('-')
      ? tokens.shift()
      : undefined;
  subcommand ??=
    [
      'lint',
      'tracking',
      'changes',
      'review',
      'capabilities',
      'migrate',
      'work',
      'config',
      'artifacts',
      'packet',
      'hooks',
      'skills',
      'philosophies',
    ].includes(command) &&
    tokens[0] &&
    !tokens[0].startsWith('-')
      ? tokens.shift()
      : undefined;
  const values: Record<string, string> = {};
  const flags = new Set<string>();
  const options = new Set([
    'target',
    'name',
    'track',
    'mode',
    'answers',
    'plan',
    'journal',
    'output',
    'framework-path',
    'source-root',
    'input',
    'instruction',
    'performed-by',
    'configuration-home',
    'registry',
    'scope',
    'capability',
    'status-file',
    'title',
    'owner',
    'request-id',
    'agent',
    'user-home',
    'skill-scope',
    'id',
    'companion',
    'replacement',
    'with',
    'repository',
    'provider',
    'pack-dir',
    'only',
    'work-query',
    'ref',
    'revision',
    'cache-root',
    'remote',
    'profiles',
    'profile',
    'view',
    'decision',
    'select',
    'template',
    'limit',
    'cursor',
    'work-type',
    'archive',
    'status',
    'intent',
    'intent-ref',
    'proposal-ref',
    'operation',
    'approve',
    'base',
    'concept',
    'stage',
    'text',
    'at',
  ]);
  while (tokens.length) {
    const token = tokens.shift()!;
    if (
      [
        '--help',
        '-h',
        '--dry-run',
        '--navigation',
        '--json',
        '--non-interactive',
        '--preview',
        ...(command === 'review' && subcommand === 'pr' ? ['--requested'] : []),
        ...(command === 'changes' && subcommand === 'adopt' ? ['--all'] : []),
        '--apply',
        '--repair',
        '--reset-session',
        '--upgrade-baseline',
        '--local',
        '--repo',
        '--save-selection',
        '--allow-downgrade',
        '--managed-only',
        '--progress',
        '--tighten',
        '--diagnose',
        '--staged',
        '--acquire',
        '--profiles-only',
        '--upstream',
        '--changed',
        '--context',
        '--decisions-v2',
        '--worklogiq-defaults',
        '--quiet',
        ...(command === 'capabilities' ? ['--status'] : []),
        '--explain',
      ].includes(token)
    ) {
      flags.add(token.replace(/^--?/, ''));
      continue;
    }
    if (!token.startsWith('--')) throw new Refused(`unexpected argument: ${token}`);
    const [name, ...equals] = token.slice(2).split('=');
    if (!options.has(name)) throw new Refused(`unknown option: --${name}`);
    const value = equals.length ? equals.join('=') : tokens.shift();
    if (!value || value.startsWith('--')) throw new Refused(`missing value for --${name}`);
    if (
      (['limit', 'cursor', 'approve'].includes(name) ||
        [
          'defect',
          'context',
          'check',
          'tracking',
          'changes',
          'review',
          'capabilities',
          'config',
        ].includes(command) ||
        (command === 'work' &&
          (!subcommand ||
            [
              'list',
              'complete',
              'review',
              'legacy-preview',
              'legacy-interpret',
              'apply',
              'recover',
              'legacy-inventory',
              'associations',
              'associate',
            ].includes(subcommand))) ||
        (command === 'task' && subcommand === 'promote')) &&
      values[name] !== undefined
    )
      throw new Refused('duplicate --' + name);
    if (command === 'philosophies' && values[name] !== undefined)
      throw new Refused(`duplicate --${name}; use --input for structured selections`);
    if (command === 'work' && subcommand === 'archive' && values[name] !== undefined)
      throw new Refused(
        `duplicate --${name}; use --input with companions array for multiple documents`,
      );
    values[name] = value;
  }
  const concepts = command === 'philosophies' && ['resolve', 'list'].includes(subcommand ?? '');
  const contextQuery = command === 'context' || command === 'review';
  const work = command === 'work' && (subcommand === 'list' || subcommand === 'review');
  const has = (...names: string[]) => names.some((k) => values[k] !== undefined);
  const changes = command === 'changes';
  const configEdit = command === 'config' && subcommand === 'edit';
  if ((flags.has('worklogiq-defaults') || has('profile')) && command !== 'init' && !configEdit)
    throw new Refused('profile selection requires init or config edit');
  if (flags.has('decisions-v2') && !configEdit)
    throw new Refused('use config edit for decision schema selection');
  if (!changes && has('view', 'decision')) throw new Refused('use changes for release selections');
  if (flags.has('quiet') && !changes && command !== 'status')
    throw new Refused('unsupported quiet command');
  if ((flags.has('status') || flags.has('explain')) && command !== 'capabilities')
    throw new Refused('use capabilities for this view');
  if (concepts && values.limit && Number(values.limit) > 100)
    throw new Refused('philosophy --limit must be 1 to 100');
  if (command !== 'philosophies' && (has('provider', 'pack-dir', 'only') || flags.has('upstream')))
    throw new Refused('use philosophies for pack options');
  if (values['work-query'] && (command !== 'check' || flags.has('managed-only')))
    throw new Refused('use check --work-query FILE without --managed-only');
  if (
    has('operation') &&
    !(command === 'tracking' && ['prepare', 'recover'].includes(subcommand ?? ''))
  )
    throw new Refused('use --operation with tracking prepare or recover');
  if (
    has('approve') &&
    !(command === 'review' && subcommand === 'close') &&
    !(command === 'config' && subcommand === 'activate') &&
    !configEdit &&
    !(
      command === 'tracking' && ['import', 'reserve', 'apply', 'recover'].includes(subcommand ?? '')
    ) &&
    !(command === 'migrate' && ['resume', 'rollback'].includes(subcommand ?? ''))
  )
    throw new Refused('use --approve with reviewed tracking operations or import recovery');
  if (flags.has('context') && command !== 'check') throw new Refused('use check --context');
  if (!contextQuery && command !== 'check' && (flags.has('changed') || has('base', 'proposal-ref')))
    throw new Refused('use context or check for changed scope or proposal selection');
  if (
    !contextQuery &&
    !changes &&
    command !== 'config' &&
    command !== 'capabilities' &&
    !concepts &&
    (has('concept', 'text') ||
      (command !== 'check' &&
        (has('intent', 'stage', 'at') || (command !== 'questions' && has('intent-ref')))))
  )
    throw new Refused('use context or philosophies resolve or list with concept filters');
  if (!work && has('work-type', 'archive', 'status'))
    throw new Refused('use work list with work filters');
  if (flags.has('navigation') && command !== 'check') throw new Refused('use check --navigation');
  if ((work || concepts) && values.limit && !/^(?:[1-9]\d?|1\d\d|200)$/.test(values.limit))
    throw new Refused('page --limit must be 1 to 200');
  if (
    flags.has('diagnose') ||
    (!concepts &&
      !contextQuery &&
      !work &&
      !changes &&
      command !== 'capabilities' &&
      (values.limit || values.cursor))
  ) {
    if (
      command !== 'packet' ||
      subcommand !== 'read' ||
      !flags.has('diagnose') ||
      [...flags].some((f) => !['diagnose', 'json', 'help', 'h', 'non-interactive'].includes(f)) ||
      Object.keys(values).some(
        (k) => !['input', 'target', 'source-root', 'scope', 'limit', 'cursor'].includes(k),
      )
    )
      throw new Refused('use packet read --diagnose with read-only options');
    if (values.limit && !/^(?:[1-9]\d?|1\d\d|200)$/.test(values.limit))
      throw new Refused('diagnostic --limit must be 1 to 200');
  }
  return { command, subcommand, ideaText, values, flags };
}
