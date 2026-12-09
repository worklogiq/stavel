import { Refused, jsonText } from '../filesystem/filesystem.service.js';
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

const help =
  'stavel philosophies inspect --source-root PATH [--id DOCUMENT_ID] [--json]\n' +
  '  Validate a local manifest and declared Markdown closure, offline with no writes.\n' +
  'stavel philosophies adopt|update --target PATH --input FILE\n' +
  '  [--allow-downgrade] [--preview|--apply [--dry-run]] [--json]\n' +
  '  Input: packRoot, source {repository,ref,revision}, selections [{id,target,template?}],\n' +
  '  alignment {confirmed,instruction}, optional semanticReviews [{id,target,sha256,source}].\n' +
  '  Selection changes require selectionMigration {source,retainedRemovals:[{id,target}]}.\n' +
  '  Removed subjects retain their complete content as local documents; no deletion or retargeting.\n' +
  '  Source must be an explicit local Git checkout matching the immutable revision.\n' +
  '  Default stdout is a checked MigrationPlan; retain it for apply --plan FILE.\n' +
  '  Review-required output exits 2 without an apply-ready plan. No network acquisition.\n' +
  'stavel philosophies status --target PATH [--json]\n' +
  '  Offline pinned integrity only; intact is not upstream freshness. Damage exits 1.\n' +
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
  if (!command || !['inspect', 'adopt', 'update', 'status', 'resume', 'rollback'].includes(command))
    throw new Refused('philosophies requires inspect, adopt, update, status, resume or rollback');
  const planning = command === 'adopt' || command === 'update';
  const allowedFlags = planning
    ? ['json', 'preview', 'apply', 'dry-run', 'allow-downgrade']
    : ['json'];
  const allowedValues =
    command === 'inspect'
      ? ['source-root', 'id']
      : planning
        ? ['target', 'input']
        : command === 'status'
          ? ['target']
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
  if (command === 'inspect') {
    out(
      jsonText(
        inspectPhilosophyPack({
          root: required('source-root'),
          ...(values.id ? { selectedIds: [values.id] } : {}),
        }),
      ),
    );
    return 0;
  }
  const root = required('target');
  if (command === 'status') {
    const report = inspectPhilosophyStatus({ root });
    out(jsonText(report));
    return ['invalid', 'modified'].includes(report.state) ? 1 : 0;
  }
  if (planning) {
    if (flags.has('apply') && flags.has('preview'))
      throw new Refused('--apply conflicts with --preview');
    if (flags.has('dry-run') && !flags.has('apply'))
      throw new Refused('--dry-run requires --apply; omit both for a no-write preview');
    const input = readPhilosophyRequest(required('input'));
    const result = planPhilosophyPack({
      ...input,
      root,
      mode: command,
      ...(flags.has('allow-downgrade') ? { allowDowngrade: true } : {}),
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
