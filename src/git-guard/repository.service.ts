import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  Refused,
  canonicalPath,
  contained,
  fileHash,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import type { GitGuardInspection } from './git-guard.types.js';

export function git(
  root: string,
  args: string[],
  allowFailure = false,
): { status: number; stdout: string; stderr: string } {
  const result = spawnSync('git', ['-C', root, ...args], {
    encoding: 'utf8',
    shell: false,
    windowsHide: true,
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
  });
  const output = {
    status: result.status ?? 1,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? result.error?.message ?? '',
  };
  if (!allowFailure && output.status !== 0)
    throw new Refused(
      `cannot inspect Git ${args[0]}: ${output.stderr.trim() || 'Git is unavailable'}`,
    );
  return output;
}

function readPointer(filename: string, prefix = '') {
  const file = canonicalPath(filename);
  if (!fs.lstatSync(file).isFile()) throw new Refused('invalid Git metadata pointer');
  const value = fs.readFileSync(file, 'utf8').replace(/\r?\n$/, '');
  if (!value.startsWith(prefix) || !value.slice(prefix.length) || /[\r\n\0]/.test(value))
    throw new Refused('ambiguous Git metadata pointer');
  return canonicalPath(path.resolve(path.dirname(file), value.slice(prefix.length)));
}

function linkedFacts(
  root: string,
  administrative: string,
  common: string,
): GitGuardInspection['git'] {
  const marker = contained(root, '.git');
  const admin = targetRoot(administrative);
  const shared = targetRoot(common);
  const registration = git(root, ['worktree', 'list', '--porcelain', '-z'])
    .stdout.split('\0\0')
    .map((record) => record.split('\0')[0]);
  const registered = (directory: string) =>
    registration.filter(
      (entry) => entry?.startsWith('worktree ') && path.resolve(entry.slice(9)) === directory,
    ).length === 1;
  if (
    path.basename(shared) !== '.git' ||
    path.dirname(admin) !== path.join(shared, 'worktrees') ||
    !registered(root) ||
    !registered(path.dirname(shared)) ||
    readPointer(marker, 'gitdir: ') !== admin ||
    readPointer(path.join(admin, 'gitdir')) !== marker ||
    readPointer(path.join(admin, 'commondir')) !== shared
  )
    return { state: 'unsupported' };

  const origin = git(root, ['config', '--show-origin', '-z', '--get-all', 'core.hooksPath'], true);
  if (origin.status === 1) return { state: 'worktree', effectiveHooksPath: null };
  const [file, value, end, extra] = origin.stdout.split('\0');
  if (
    origin.status !== 0 ||
    !file?.startsWith('file:') ||
    !value ||
    end !== '' ||
    extra !== undefined ||
    canonicalPath(path.resolve(root, file.slice(5))) !==
      canonicalPath(path.join(shared, 'config')) ||
    path.isAbsolute(value) ||
    path.resolve(root, git(root, ['rev-parse', '--git-path', 'hooks']).stdout.trimEnd()) !==
      path.resolve(root, value)
  )
    return { state: 'unsupported' };
  return { state: 'worktree', effectiveHooksPath: value };
}

export function gitFacts(root: string): GitGuardInspection['git'] {
  if (!fs.existsSync(root)) return { state: 'non-git' };
  const bare = git(root, ['rev-parse', '--is-bare-repository'], true);
  if (bare.status !== 0)
    return { state: fs.existsSync(contained(root, '.git')) ? 'unsupported' : 'non-git' };
  if (bare.stdout.trim() === 'true') return { state: 'bare' };
  const gitDirectory = path.resolve(root, git(root, ['rev-parse', '--git-dir']).stdout.trim());
  const common = path.resolve(root, git(root, ['rev-parse', '--git-common-dir']).stdout.trim());
  const top = targetRoot(git(root, ['rev-parse', '--show-toplevel']).stdout.trim());
  const marker = contained(root, '.git');
  if (top !== root || !fs.existsSync(marker)) return { state: 'unsupported' };
  if (gitDirectory !== common && !fs.lstatSync(marker).isFile()) return { state: 'unsupported' };
  if (gitDirectory !== common) return linkedFacts(root, gitDirectory, common);
  if (!fs.statSync(marker).isDirectory()) return { state: 'unsupported' };
  if (gitDirectory !== marker || common !== marker) return { state: 'unsupported' };
  const active = git(root, ['config', '--get', 'core.hooksPath'], true);
  if (![0, 1].includes(active.status)) throw new Refused('cannot inspect effective core.hooksPath');
  return {
    state: 'ordinary',
    configPath: '.git/config',
    configHash: fileHash(root, '.git/config') ?? undefined,
    effectiveHooksPath: active.status === 0 ? active.stdout.replace(/\r?\n$/, '') : null,
  };
}

export function directoryEntries(root: string, relative: string): string[] {
  const absolute = contained(root, relative);
  if (!fs.existsSync(absolute)) return [];
  if (!fs.statSync(absolute).isDirectory())
    throw new Refused(`expected hook directory: ${relative}`);
  return fs.readdirSync(absolute).sort();
}

export function sameHookPath(
  root: string,
  value: string | null | undefined,
  selected: string,
): boolean {
  return value != null && path.resolve(root, value) === contained(root, selected);
}

export function executable(root: string, filename: string): boolean {
  if (process.platform === 'win32') return true;
  try {
    fs.accessSync(contained(root, filename), fs.constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

export function nodeAvailable(): void {
  const node = spawnSync('node', ['--version'], {
    encoding: 'utf8',
    windowsHide: true,
    shell: false,
  });
  if (node.error || node.status !== 0)
    throw new Refused(
      'Node is missing from PATH; activation remains incomplete and hooks must fail closed',
    );
}
