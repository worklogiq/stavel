import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { Refused, contained, fileHash, targetRoot } from '../filesystem/filesystem.service.js';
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

export function gitFacts(root: string): GitGuardInspection['git'] {
  if (!fs.existsSync(root)) return { state: 'non-git' };
  const bare = git(root, ['rev-parse', '--is-bare-repository'], true);
  if (bare.status !== 0) return { state: 'non-git' };
  if (bare.stdout.trim() === 'true') return { state: 'bare' };
  const gitDirectory = path.resolve(root, git(root, ['rev-parse', '--git-dir']).stdout.trim());
  const common = path.resolve(root, git(root, ['rev-parse', '--git-common-dir']).stdout.trim());
  const top = targetRoot(git(root, ['rev-parse', '--show-toplevel']).stdout.trim());
  const marker = contained(root, '.git');
  if (gitDirectory !== common || (fs.existsSync(marker) && !fs.statSync(marker).isDirectory()))
    return { state: 'worktree' };
  if (top !== root || gitDirectory !== marker || common !== marker) return { state: 'unsupported' };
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
