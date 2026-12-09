import { Refused } from '../filesystem/filesystem.service.js';
import type { Parsed } from './cli.types.js';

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
    'ref',
    'revision',
    'cache-root',
    'remote',
    'profiles',
    'select',
    'template',
  ]);
  while (tokens.length) {
    const token = tokens.shift()!;
    if (
      [
        '--help',
        '-h',
        '--dry-run',
        '--json',
        '--non-interactive',
        '--preview',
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
        '--staged',
        '--acquire',
        '--profiles-only',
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
    if (command === 'philosophies' && values[name] !== undefined)
      throw new Refused(`duplicate --${name}; use --input for structured selections`);
    if (command === 'work' && subcommand === 'archive' && values[name] !== undefined)
      throw new Refused(
        `duplicate --${name}; use --input with companions array for multiple documents`,
      );
    values[name] = value;
  }
  return { command, subcommand, ideaText, values, flags };
}
