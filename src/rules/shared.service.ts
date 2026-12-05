import fs from 'node:fs';
import path from 'node:path';
import { repositoryFiles } from '../filesystem/filesystem.service.js';
import type { PolicyDiagnostic, RuleOptions } from './policy.types.js';

export const posix = (value: string): string => value.replace(/\\/g, '/');
export const inside = (root: string, target: string): boolean => {
  const relative = path.relative(root, target);
  return (
    relative === '' ||
    (!relative.startsWith('..' + path.sep) && relative !== '..' && !path.isAbsolute(relative))
  );
};

export function globToRegExp(glob: string): RegExp {
  const input = posix(glob);
  let pattern = '';
  for (let index = 0; index < input.length; index++) {
    if (input.slice(index, index + 3) === '**/') {
      pattern += '(?:.*/)?';
      index += 2;
    } else if (input.slice(index, index + 2) === '**') {
      pattern += '.*';
      index++;
    } else if (input[index] === '*') pattern += '[^/]*';
    else if (input[index] === '?') pattern += '[^/]';
    else pattern += input[index].replace(/[|\\{}()[\]^$+?.]/g, '\\$&');
  }
  return new RegExp(`^${pattern}$`);
}

export const matchesAny = (file: string, globs: string[]): boolean =>
  globs.some((glob) => globToRegExp(glob).test(posix(file)));
const ignored = new Set([
  '.git',
  '.stavel',
  '.venv',
  '__pycache__',
  'node_modules',
  'dist',
  '.generated',
  '.cache',
  '.next',
  '.turbo',
  '.terraform',
  '.runs',
  'coverage',
  'scratch',
  'vendor',
]);

export function collectFiles(root: string, roots: string[], exclusions: string[] = []): string[] {
  const selected = roots.map((item) => path.resolve(root, item));
  for (const item of selected) {
    if (!inside(root, item)) throw new Error(`Scan root leaves repository: ${item}`);
    if (
      fs.existsSync(item) &&
      (fs.lstatSync(item).isSymbolicLink() || !inside(fs.realpathSync(root), fs.realpathSync(item)))
    )
      throw new Error(`Scan crosses a symlink or junction: ${item}`);
  }

  let ancestor = path.resolve(root);
  while (!fs.existsSync(path.join(ancestor, '.git')) && path.dirname(ancestor) !== ancestor)
    ancestor = path.dirname(ancestor);
  if (fs.existsSync(path.join(ancestor, '.git'))) {
    return repositoryFiles(root)
      .filter((name) => {
        const absolute = path.resolve(root, name);
        return (
          selected.some((scope) => absolute === scope || inside(scope, absolute)) &&
          !name.split('/').some((part) => ignored.has(part)) &&
          !matchesAny(name, exclusions)
        );
      })
      .map((name) => path.resolve(root, name))
      .sort();
  }

  const result = new Set<string>();
  const pending = [...selected];
  while (pending.length) {
    const current = pending.pop()!;
    if (!fs.existsSync(current)) continue;
    const relative = posix(path.relative(root, current));
    if (matchesAny(relative, exclusions)) continue;
    const stat = fs.lstatSync(current);
    if (stat.isSymbolicLink() || !inside(fs.realpathSync(root), fs.realpathSync(current)))
      throw new Error(`Scan crosses a symlink or junction: ${current}`);
    if (stat.isFile()) {
      result.add(current);
      continue;
    }
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      if (ignored.has(entry.name)) continue;
      pending.push(path.join(current, entry.name));
    }
  }
  return [...result].sort();
}

export function diagnostic(
  ruleId: string,
  file: string,
  message: string,
  options: RuleOptions = {},
  line?: number,
): PolicyDiagnostic {
  return {
    ruleId,
    path: posix(file),
    message,
    severity: options.severity ?? 'error',
    ...(line ? { line } : {}),
  };
}

export function stringList(value: unknown, fallback: string[] = []): string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string') ? value : fallback;
}
