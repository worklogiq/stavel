import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import {
  Refused,
  digest,
  jsonText,
  fileHash,
  contained,
  relativeName,
  repositoryFiles,
  repositoryPathVisible,
} from '../filesystem/filesystem.service.js';
import { inGit } from '../work/inventory-git.service.js';
import { ContextSelectionError } from '../configuration/context-policy.service.js';
import type { ContextChange } from './engineering-context.types.js';
import { reviewGuardChanges } from './guard-changes.service.js';

// No checkout, index refresh, external diff, text conversion or lazy object acquisition.
function gitBytes(root: string, ...args: string[]) {
  const run = spawnSync(
    'git',
    ['--no-optional-locks', '-c', 'core.fsmonitor=false', '-C', root, ...args],
    {
      timeout: 15000,
      maxBuffer: 32 * 1024 * 1024,
      windowsHide: true,
      env: {
        ...process.env,
        GIT_NO_LAZY_FETCH: '1',
        GIT_TERMINAL_PROMPT: '0',
        GIT_NO_REPLACE_OBJECTS: '1',
      },
    },
  );
  if (run.error || run.status !== 0)
    throw new Refused('Incomplete local history or inventory for ' + args[0]);
  return run.stdout;
}

export function git(root: string, ...args: string[]) {
  const bytes = gitBytes(root, ...args);
  try {
    return new TextDecoder('utf8', { fatal: true }).decode(bytes);
  } catch {
    throw new Refused('Invalid local inventory encoding');
  }
}

// Configuration entrypoints can be the only file beneath a nested project.
// Inspect names without opening unrelated hidden trees or ignored Git contents.
export function modularProjects(root: string) {
  const marker = '/.stavel-config/stavel.config.json';
  if (inGit(root))
    return git(root, 'ls-files', '--cached', '--others', '--exclude-standard', '-z')
      .split('\0')
      .filter((name) => name.endsWith(marker))
      .map((name) => relativeName(name.slice(0, -marker.length)))
      .filter((home) => repositoryPathVisible(home + '/project'));
  const homes: string[] = [];
  const pending = fs.existsSync(root) ? [''] : [];
  while (pending.length) {
    const dir = pending.pop()!;
    for (const entry of fs.readdirSync(dir ? contained(root, dir) : root, {
      withFileTypes: true,
    })) {
      if (!entry.isDirectory() || entry.isSymbolicLink()) continue;
      if (entry.name === '.stavel-config' && dir && fs.existsSync(contained(root, dir + marker)))
        homes.push(dir);
      const child = dir ? dir + '/' + entry.name : entry.name;
      if (repositoryPathVisible(child + '/project')) pending.push(child);
    }
  }
  return homes;
}

export function contextChanges(
  root: string,
  changed: boolean,
  base?: string,
  sourceRoot?: string,
): ContextChange | undefined {
  if (
    changed !== (base !== undefined) ||
    (base !== undefined && (!/^[a-z0-9][a-z0-9._/-]*$/i.test(base) || base.includes('..')))
  )
    throw new ContextSelectionError('Use --changed with a specific local --base revision');
  if (!inGit(root)) {
    if (changed) throw new Refused('Changed context requires a complete local repository');
    return;
  }
  if (changed && git(root, 'rev-parse', '--show-prefix').trim())
    throw new ContextSelectionError('Select the checkout root and a separate path scope');
  if (git(root, 'rev-parse', '--is-shallow-repository').trim() !== 'false')
    throw new Refused('Shallow checkout cannot establish full context');
  const index = git(root, 'ls-files', '-v', '--stage', '-z');
  if (index.split('\0').some((row) => row && !/^H (?:100644|100755) [a-f0-9]+ 0\t/.test(row)))
    throw new Refused('Incomplete checkout, unsupported subtree or unresolved conflict');
  repositoryFiles(root, undefined, true);
  if (!changed || !base) return;
  const commit = (ref: string) =>
    git(root, 'rev-parse', '--verify', '--end-of-options', ref + '^{commit}').trim();
  const selected = commit(base),
    head = commit('HEAD');
  const mergeBase = git(root, 'merge-base', '--all', selected, head).trim();
  if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(mergeBase)) throw new Refused('Ambiguous merge base');
  const names = (...args: string[]) =>
    git(root, ...args)
      .split('\0')
      .filter(Boolean)
      .map((name) => {
        if (relativeName(name) !== name) throw new Refused('Unsafe changed path');
        return name;
      })
      .sort();
  // Reporting moves as deletion + addition preserves both ends even below Git's similarity threshold.
  const diff = (...refs: string[]) =>
    names(
      'diff',
      '--no-ext-diff',
      '--no-textconv',
      '--no-renames',
      '--name-only',
      '-z',
      ...refs,
      '--',
    );
  const committed = diff(mergeBase, head);
  const staged = diff('--cached', head);
  const unstaged = diff();
  const untracked = names('ls-files', '--others', '--exclude-standard', '-z');
  const paths = [...new Set([...committed, ...staged, ...unstaged, ...untracked])].sort();
  const guard = reviewGuardChanges(
    root,
    mergeBase,
    head,
    paths,
    (...args) => gitBytes(root, ...args),
    sourceRoot,
  );
  const contents = paths.map((name) => {
    if (
      !repositoryPathVisible(name) &&
      !name.startsWith('.stavel-config/') &&
      !guard?.paths.includes(name)
    )
      throw new Refused('Restricted changed path needs separate coverage');
    return [name, fileHash(root, name)];
  });
  return {
    base: selected,
    head,
    mergeBase,
    committed,
    staged,
    unstaged,
    untracked,
    paths,
    ...(guard ? { guard } : {}),
    candidate: digest(jsonText({ head, index: digest(index), contents, guard })),
  };
}
