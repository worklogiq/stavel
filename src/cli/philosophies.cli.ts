import { resolvePhilosophies } from '../philosophies/concept-resolution.service.js';
import { Refused, jsonText, readJson } from '../filesystem/filesystem.service.js';
import {
  applyPlan,
  readMigrationRecoveryContext,
  resumeMigration,
  rollbackMigration,
} from '../migration/migration.service.js';
import { philosophyLockPath } from '../philosophies/philosophy-lock.service.js';
import { inspectPhilosophyPack } from '../philosophies/philosophy-packs.service.js';
import { planPhilosophyPack } from '../philosophies/philosophy-planning.service.js';
import { readPhilosophyRequest } from '../philosophies/philosophy-request.service.js';
import { inspectPhilosophyStatus } from '../philosophies/philosophy-status.service.js';
import type { Parsed } from './cli.types.js';
import fs from 'node:fs';
import { assertNoLinks } from '../filesystem/filesystem.service.js';
import { acquirePhilosophySource } from '../philosophies/philosophy-acquisition.service.js';
import { readPhilosophyLock } from '../philosophies/philosophy-lock.service.js';
import { readPhilosophySourceManifest } from '../philosophies/philosophy-source.service.js';
import type { PhilosophyAdoptionRequest } from '../philosophies/philosophy-planning.types.js';
import {
  philosophyMarkdownPath,
  validatePhilosophyIdentity,
} from '../philosophies/manifest-validation.service.js';

const help =
  'stavel philosophies resolve|list [--target PATH] [--scope PATH] [--stage NAME] [--json]\n' +
  '  [--intent FILE | --intent-ref ID] [--concept ID] [--text ID --at DIGEST] [--limit 1..100 --cursor TOKEN]\n' +
  '  Read applicable guidance, governing source and revision, omissions and conflicts without acquiring packs.\n' +
  'stavel philosophies inspect --source-root PATH [--pack-dir DIR] [--id DOCUMENT_ID] [--json]\n' +
  '  Validate a local manifest and declared Markdown closure, offline with no writes.\n' +
  '  Optional --profiles ID,ID selects declared configuration profiles.\n' +
  'stavel philosophies inspect --acquire --repository OWNER/REPO --ref REF --cache-root PATH\n' +
  '  [--remote HTTPS_OR_SSH_OR_LOCAL_GIT] [--id DOCUMENT_ID] [--profiles ID,ID]\n' +
  '  Explicit acquisition contacts Git using existing authentication and writes an external cache.\n' +
  '  Only bounded declarative pack content is materialized; no source scripts run.\n' +
  'stavel philosophies adopt|update --target PATH --input FILE\n' +
  '  [--allow-downgrade] [--preview|--apply [--dry-run]] [--json]\n' +
  '  Input: packRoot, source {repository,ref,revision}, selections [{id,target,template?}],\n' +
  '  optional profiles [ID],\n' +
  '  alignment {confirmed,instruction}, optional semanticReviews [{id,target,sha256,source}].\n' +
  '  Selection changes require selectionMigration {source,retainedRemovals:[{id,target}]}.\n' +
  '  Removed subjects retain their complete content as local documents; no deletion or retargeting.\n' +
  '  Source is an explicit verified local checkout, or the explicit --acquire cache.\n' +
  '  Update --only SUBJECT refreshes one compatible subject. Use --pack-dir DIR for sibling packs.\n' +
  '  --provider HOST selects the declared source host. No implicit acquisition.\n' +
  '  Without --input: --source-root PATH --repository OWNER/REPO --ref REF --revision SHA\n' +
  '  --instruction SOURCE [--select ID=TARGET,ID=TARGET --template AUTHORED_FILE]\n' +
  '  [--profiles ID,ID]. Update can reuse existing document targets; profile-only adoption is supported.\n' +
  '  Update --profiles-only preserves written document pins and bytes while changing profiles.\n' +
  '  Alternatively --acquire --repository OWNER/REPO --ref REF --cache-root PATH [--remote ...].\n' +
  '  Default stdout is a checked MigrationPlan; retain it for apply --plan FILE.\n' +
  '  Review-required output exits 2 without an apply-ready plan; use structured receipts for review.\n' +
  '  --acquire conflicts with --preview and --dry-run. Use inspect --acquire separately,\n' +
  '  then preview offline with --source-root and --revision from the acquired source.\n' +
  'stavel philosophies status --target PATH [--upstream --input FILE] [--json]\n' +
  '  Compare with an explicit local upstream {packRoot,source}. Offline intact is not upstream freshness.\n' +
  '  Modified or invalid local pins and unavailable requested comparisons exit 1.\n' +
  'stavel philosophies resume|rollback --target PATH --journal RELATIVE_PATH [--json]\n' +
  '  Explicit recovery mutates through the existing checked migration journal.\n';

export function runPhilosophiesCommand(context: {
  parsed: Parsed;
  values: Record<string, string>;
  flags: Set<string>;
  out: (text: string) => void;
  error: (text: string) => void;
}): number {
  const { parsed, values, flags, out, error } = context;
  if (flags.has('help') || flags.has('h')) {
    out(help);
    return 0;
  }
  const command = parsed.subcommand;
  if (command === 'resolve' || command === 'list') {
    const allowed = [
      'target',
      'source-root',
      'scope',
      'stage',
      'intent',
      'intent-ref',
      'concept',
      'text',
      'at',
      'limit',
      'cursor',
    ];
    if (
      [...flags].some((f) => !['json', 'non-interactive', 'preview', 'dry-run'].includes(f)) ||
      Object.keys(values).some((k) => !allowed.includes(k))
    )
      throw new Refused('philosophy resolution only accepts read-only filters');
    if (values.intent && values['intent-ref']) throw new Refused('select one intent source');
    const report = resolvePhilosophies({
      root: values.target ?? process.cwd(),
      sourceRoot: values['source-root'],
      scope: values.scope,
      stage: values.stage,
      intent: values.intent,
      intentRef: values['intent-ref'],
      concept: values.concept,
      text: values.text,
      at: values.at,
      limit: values.limit ? Number(values.limit) : undefined,
      cursor: values.cursor,
      list: command === 'list',
    });
    out(jsonText(report));
    return report.ok ? 0 : 1;
  }
  if (!command || !['inspect', 'adopt', 'update', 'status', 'resume', 'rollback'].includes(command))
    throw new Refused(
      'philosophies requires resolve, list, inspect, adopt, update, status, resume or rollback',
    );
  const planning = command === 'adopt' || command === 'update';
  if (planning && flags.has('apply') && flags.has('preview'))
    throw new Refused('--apply conflicts with --preview');
  if (planning && flags.has('acquire') && (flags.has('preview') || flags.has('dry-run')))
    throw new Refused(
      `--acquire conflicts with ${flags.has('preview') ? '--preview' : '--dry-run'}; ` +
        'acquire explicitly first, then preview the verified local source',
    );
  const sourceValues = [
    'provider',
    'pack-dir',
    'repository',
    'ref',
    'revision',
    'cache-root',
    'remote',
    'profiles',
  ];
  const allowedFlags = planning
    ? ['json', 'preview', 'apply', 'dry-run', 'allow-downgrade', 'acquire', 'profiles-only']
    : command === 'inspect'
      ? ['json', 'acquire']
      : command === 'status'
        ? ['json', 'upstream']
        : ['json'];
  const allowedValues =
    command === 'inspect'
      ? ['source-root', 'id', ...sourceValues]
      : planning
        ? [
            'target',
            'input',
            'source-root',
            'instruction',
            'select',
            'template',
            ...(command === 'update' ? ['only'] : []),
            ...sourceValues,
          ]
        : command === 'status'
          ? ['target', 'input']
          : ['target', 'journal'];
  for (const flag of flags)
    if (!allowedFlags.includes(flag))
      throw new Refused(`philosophies ${command} does not support --${flag}`);
  for (const key of Object.keys(values))
    if (!allowedValues.includes(key))
      throw new Refused(`philosophies ${command} does not support --${key}`);
  const required = (name: string): string => {
    if (!values[name]) throw new Refused(`--${name} is required`);
    return values[name];
  };
  const profiles =
    values.profiles === undefined ? undefined : values.profiles.split(',').filter(Boolean);
  for (const id of profiles ?? []) validatePhilosophyIdentity(id, 'selected profile id');
  if (
    !flags.has('acquire') &&
    (values['cache-root'] ||
      values.remote ||
      (command === 'inspect' &&
        (values.repository || values.ref || values.revision || values.provider)))
  )
    throw new Refused('remote/cache source options require explicit --acquire');
  const acquired = () => {
    if (values['source-root'] || values.revision)
      throw new Refused('--acquire conflicts with --source-root/--revision');
    error(
      'Acquiring philosophy source through Git; network and external cache writes are explicit.\n',
    );
    return acquirePhilosophySource({
      repository: required('repository'),
      ref: required('ref'),
      cacheRoot: required('cache-root'),
      provider: values.provider,
      directory: values['pack-dir'],
      remote: values.remote,
      target: values.target,
    });
  };
  if (command === 'inspect') {
    const source = flags.has('acquire') ? acquired() : undefined;
    out(
      jsonText({
        ...inspectPhilosophyPack({
          root: source?.packRoot ?? required('source-root'),
          directory: values['pack-dir'],
          ...(values.id ? { selectedIds: [values.id] } : {}),
          ...(profiles === undefined ? {} : { selectedProfiles: profiles }),
        }),
        ...(source ? { acquired: source } : {}),
      }),
    );
    return 0;
  }
  const root = required('target');
  if (command === 'status') {
    if (flags.has('upstream') !== Boolean(values.input))
      throw new Refused('use --upstream and --input FILE together');
    type Upstream = NonNullable<Parameters<typeof inspectPhilosophyStatus>[0]['upstream']>;
    if (values.input) {
      assertNoLinks(values.input);
      const stat = fs.statSync(values.input);
      if (!stat.isFile() || stat.size > 1024 * 1024)
        throw new Refused('upstream input must be a file at most 1 MiB');
    }
    const upstream = values.input ? readJson<Upstream>(values.input) : undefined;
    if (
      values.input &&
      (!upstream ||
        typeof upstream !== 'object' ||
        typeof upstream.packRoot !== 'string' ||
        !upstream.source ||
        Object.keys(upstream).some((k) => !['packRoot', 'source'].includes(k)))
    )
      throw new Refused('upstream input requires only packRoot and source');
    const report = inspectPhilosophyStatus({ root, upstream });
    out(jsonText(report));
    return ['invalid', 'modified'].includes(report.state) ||
      (flags.has('upstream') && report.upstream?.state !== 'compared')
      ? 1
      : 0;
  }
  if (planning) {
    if (flags.has('dry-run') && !flags.has('apply'))
      throw new Refused('--dry-run requires --apply; omit both for a no-write preview');
    let input: PhilosophyAdoptionRequest;
    if (values.input) {
      if (
        flags.has('acquire') ||
        Object.keys(values).some((key) =>
          [
            'source-root',
            'provider',
            'pack-dir',
            'repository',
            'ref',
            'revision',
            'remote',
            'cache-root',
            'profiles',
            'select',
            'template',
            'instruction',
          ].includes(key),
        )
      )
        throw new Refused('--input conflicts with direct source/selection flags');
      input = readPhilosophyRequest(values.input);
    } else {
      const instruction = required('instruction');
      let template: string | undefined;
      if (values.template) {
        assertNoLinks(values.template);
        if (fs.statSync(values.template).size > 1024 * 1024)
          throw new Refused('authored template exceeds byte limit');
        const bytes = fs.readFileSync(values.template);
        template = bytes.toString('utf8');
        if (!Buffer.from(template).equals(bytes))
          throw new Refused('authored template is not valid UTF-8');
      }
      const requestedSelections = values.select?.split(',').map((item) => {
        const split = item.indexOf('=');
        if (split < 1 || split === item.length - 1)
          throw new Refused('--select requires ID=TARGET pairs');
        return {
          id: validatePhilosophyIdentity(item.slice(0, split), 'selected document id'),
          target: philosophyMarkdownPath(item.slice(split + 1), 'selected document target'),
          ...(template === undefined ? {} : { template }),
        };
      });
      const source = flags.has('acquire')
        ? acquired()
        : {
            packRoot: required('source-root'),
            source: {
              repository: required('repository'),
              ref: required('ref'),
              revision: required('revision'),
              ...(values.provider ? { provider: values.provider } : {}),
              ...(values['pack-dir'] ? { directory: values['pack-dir'] } : {}),
            },
          };
      const packId = readPhilosophySourceManifest(source.packRoot, source.source.directory).manifest
        .id;
      const selections =
        requestedSelections ??
        (command === 'update'
          ? (readPhilosophyLock(root)
              .packs.find((pack) => pack.id === packId)
              ?.selections.map(({ id, target }) => ({ id, target })) ?? [])
          : []);
      input = {
        ...source,
        selections,
        ...(profiles === undefined ? {} : { profiles }),
        alignment: { confirmed: true, instruction },
      };
    }
    if (values.only && input.only && values.only !== input.only)
      throw new Refused('--only conflicts with input selection');
    const result = planPhilosophyPack({
      ...input,
      root,
      mode: command,
      ...(values.only ? { only: values.only } : {}),
      ...(flags.has('allow-downgrade') ? { allowDowngrade: true } : {}),
      ...(flags.has('profiles-only') ? { profilesOnly: true } : {}),
    });
    if (result.state === 'review-required') {
      out(jsonText(result));
      return 2;
    }
    for (const warning of result.plan.execution?.warnings ?? []) error(`Warning: ${warning}\n`);
    out(
      jsonText(
        flags.has('apply') ? applyPlan(result.plan, { dryRun: flags.has('dry-run') }) : result.plan,
      ),
    );
    return 0;
  }
  const options = { root, journal: required('journal') };
  const { plan } = readMigrationRecoveryContext(options);
  if (!plan.operations.some((operation) => operation.path === philosophyLockPath))
    throw new Refused(
      'journal does not contain a philosophy lock transition; use migrate recovery',
    );
  out(jsonText(command === 'resume' ? resumeMigration(options) : rollbackMigration(options)));
  return 0;
}
