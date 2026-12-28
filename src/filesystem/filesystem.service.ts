import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { WalkFilesOptions } from './filesystem.types.js';

export class Refused extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'Refused';
  }
}
export const digest = (content: string | Uint8Array): string =>
  crypto.createHash('sha256').update(content).digest('hex');
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b, 'en'))
        .map(([key, item]) => [key, canonical(item)]),
    );
  return value;
}
export const jsonText = (value: unknown): string =>
  `${JSON.stringify(canonical(value), null, 2)}\n`;
export const posix = (value: string): string => value.replace(/\\/g, '/');

export function relativeName(value: string): string {
  if (
    typeof value !== 'string' ||
    !value ||
    value.includes('\0') ||
    /[\r\n:]/.test(value) ||
    path.win32.isAbsolute(value) ||
    /^[\\/]/.test(value)
  )
    throw new Refused(`expected a contained relative path: ${value}`);
  const normalized = posix(value);
  const pieces = normalized.split('/');
  if (pieces.some((piece) => !piece || piece === '.' || piece === '..'))
    throw new Refused(`expected a contained relative path: ${value}`);
  return pieces.join('/');
}

export function assertNoLinks(absolute: string): void {
  const parsed = path.parse(absolute);
  let current = parsed.root;
  const pieces = absolute.slice(parsed.root.length).split(path.sep).filter(Boolean);
  for (const [index, piece] of pieces.entries()) {
    current = path.join(current, piece);
    try {
      const stat = fs.lstatSync(current);
      if (stat.isSymbolicLink())
        throw new Refused(`path passes through a symlink or junction: ${current}`);
      if (index < pieces.length - 1 && !stat.isDirectory())
        throw new Refused(`parent is a file: ${current}`);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
      throw error;
    }
  }
}

/** Resolve existing ancestors too, so an uncreated path retains identity after creation. */
export function canonicalPath(value: string): string {
  const absolute = path.resolve(value);
  assertNoLinks(absolute);
  let ancestor = absolute;
  const suffix: string[] = [];
  while (!fs.existsSync(ancestor)) {
    suffix.unshift(path.basename(ancestor));
    const parent = path.dirname(ancestor);
    if (parent === ancestor) throw new Refused(`cannot resolve filesystem ancestor: ${absolute}`);
    ancestor = parent;
  }
  return path.join(fs.realpathSync.native(ancestor), ...suffix);
}

export function targetRoot(value: string): string {
  const expanded =
    value === '~'
      ? os.homedir()
      : /^~[\\/]/.test(value)
        ? path.join(os.homedir(), value.slice(2))
        : value;
  const absolute = canonicalPath(expanded);
  if (fs.existsSync(absolute) && !fs.statSync(absolute).isDirectory())
    throw new Refused(`target is not a directory: ${absolute}`);
  return absolute;
}

export function contained(root: string, name: string): string {
  const relative = relativeName(name);
  const target = path.resolve(root, ...relative.split('/'));
  const relation = path.relative(root, target);
  if (relation === '..' || relation.startsWith(`..${path.sep}`) || path.isAbsolute(relation))
    throw new Refused(`destination leaves target: ${name}`);
  // This ancestor walk checks both links and non-directory parents. Repeating
  // exists/stat over the same parents adds filesystem work to every read/write
  // without closing the filesystem race between validation and use.
  assertNoLinks(target);
  return target;
}

export function fileBytes(root: string, name: string): Buffer | null {
  const target = contained(root, name);
  if (!fs.existsSync(target)) return null;
  if (!fs.statSync(target).isFile())
    throw new Refused(`expected a file; destination is a directory: ${name}`);
  try {
    return fs.readFileSync(target);
  } catch (error) {
    throw new Refused(`cannot read file ${name}: ${(error as Error).message}`);
  }
}
export const fileHash = (root: string, name: string): string | null => {
  const bytes = fileBytes(root, name);
  return bytes === null ? null : digest(bytes);
};

export function readJson<T>(file: string): T {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) as T;
  } catch (error) {
    throw new Refused(`cannot read JSON ${file}: ${(error as Error).message}`);
  }
}

const ignoredDirectories = new Set([
  '.git',
  'node_modules',
  'dist',
  '.generated',
  '.stavel',
  '.venv',
  '__pycache__',
  '.cache',
  'coverage',
]);
export function walkFiles(root: string, relative = '', options: WalkFilesOptions = {}): string[] {
  const directory = relative ? contained(root, relative) : root;
  if (!fs.existsSync(directory)) return [];
  if (!fs.statSync(directory).isDirectory()) throw new Refused(`expected directory: ${relative}`);
  const output: string[] = [];
  const pending = [relative];
  while (pending.length) {
    const current = pending.pop()!;
    const absolute = current ? contained(root, current) : root;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(absolute, { withFileTypes: true });
    } catch (error) {
      throw new Refused(`cannot scan directory ${current || '.'}: ${(error as Error).message}`);
    }
    for (const entry of entries) {
      const name = current ? `${current}/${entry.name}` : entry.name;
      if (entry.isSymbolicLink())
        throw new Refused(`source asset is a symlink or junction: ${name}`);
      if (entry.isDirectory()) {
        if (
          ignoredDirectories.has(entry.name) ||
          (!options.includeHidden && entry.name.startsWith('.') && entry.name !== '.github')
        )
          continue;
        pending.push(name);
      } else if (entry.isFile()) output.push(name);
    }
  }
  return output.sort((a, b) => a.localeCompare(b, 'en'));
}

/** Whether a path can participate in the standard repository inventory. */
export function repositoryPathVisible(name: string): boolean {
  return !relativeName(name)
    .split('/')
    .slice(0, -1)
    .some(
      (piece) => ignoredDirectories.has(piece) || (piece.startsWith('.') && piece !== '.github'),
    );
}

/** Read the working tree, including untracked files, without entering Git-ignored trees. */
export function repositoryFiles(
  root: string,
  roots?: string[],
  requireComplete = false,
  requireFile?: (name: string) => boolean,
): string[] {
  const scopes = roots?.map(relativeName);
  if (scopes?.length === 0) return [];
  let ancestor = path.resolve(root);
  while (!fs.existsSync(path.join(ancestor, '.git'))) {
    const parent = path.dirname(ancestor);
    if (parent === ancestor)
      return scopes
        ? [...new Set(scopes.flatMap((scope) => walkFiles(root, scope)))].sort()
        : walkFiles(root);
    ancestor = parent;
  }
  const git = spawnSync('git', ['-C', root, 'rev-parse', '--show-toplevel'], {
    encoding: 'utf8',
    timeout: 5000,
    windowsHide: true,
  });
  if (git.error || git.status !== 0)
    throw new Refused(
      `cannot identify repository ${root}: ${git.error?.message ?? git.stderr.trim()}`,
    );

  const inventory = spawnSync(
    'git',
    [
      '-C',
      root,
      '--literal-pathspecs',
      'ls-files',
      ...(requireComplete ? ['-t'] : []),
      '--cached',
      '--others',
      '--exclude-standard',
      '-z',
      '--',
      ...(scopes ?? ['.']),
    ],
    {
      encoding: 'utf8',
      timeout: 30000,
      maxBuffer: 64 * 1024 * 1024,
      windowsHide: true,
    },
  );
  if (inventory.error || inventory.status !== 0)
    throw new Refused(
      'cannot inventory repository ' +
        root +
        ': ' +
        (inventory.error?.message ?? inventory.stderr.trim()),
    );

  const output: string[] = [];
  for (const row of new Set(inventory.stdout.split('\0').filter(Boolean))) {
    const name = requireComplete ? row.slice(2) : row;
    if (!repositoryPathVisible(name)) continue;
    if (requireComplete && !/^[H?] /.test(row))
      throw new Refused('Incomplete repository inventory (sparse or unmerged): ' + name);
    const absolute = contained(root, name);
    let stat: fs.Stats;
    try {
      stat = fs.lstatSync(absolute);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        if (requireFile?.(name))
          throw new Refused('Incomplete repository inventory (missing tracked source): ' + name);
        continue;
      }
      throw new Refused(`cannot inspect file ${name}: ${(error as Error).message}`);
    }
    if (stat.isSymbolicLink()) throw new Refused(`source asset is a symlink or junction: ${name}`);
    if (stat.isFile()) output.push(name);
    else if (requireFile?.(name))
      throw new Refused('Incomplete repository inventory (expected file): ' + name);
  }
  return output.sort((a, b) => a.localeCompare(b, 'en'));
}

export function validateDestinations(paths: string[]): void {
  const seen = new Map<string, string>();
  for (const raw of paths) {
    const name = relativeName(raw);
    const key = name.normalize('NFC').toLowerCase();
    const previous = seen.get(key);
    if (previous && previous !== name)
      throw new Refused(`case-insensitive destination collision: ${previous} and ${name}`);
    if (previous === name) throw new Refused(`duplicate planned file: ${name}`);
    seen.set(key, name);
  }
  for (const [key, name] of seen) {
    let parent = path.posix.dirname(key);
    while (parent !== '.') {
      if (seen.has(parent))
        throw new Refused(
          `planned file is parent of another planned file: ${seen.get(parent)} and ${name}`,
        );
      parent = path.posix.dirname(parent);
    }
  }
}

export function writeExclusive(root: string, name: string, content: Buffer): void {
  const target = contained(root, name);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  assertNoLinks(target);
  fs.writeFileSync(target, content, { flag: 'wx' });
}
