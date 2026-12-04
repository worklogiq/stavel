import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  Refused,
  contained,
  digest,
  jsonText,
  relativeName,
  targetRoot,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import { defaults, hosts } from './managed-skills.defaults.js';
import type {
  ManagedSkillChoices,
  ManagedSkillHost,
  ManagedSkillReceipt,
  ManagedSkillScope,
  ManagedSkillsOptions,
  ManagedSkillsPlan,
} from './managed-skills.types.js';

export const hashPattern = /^[0-9a-f]{64}$/;

export function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

export function keys(
  value: unknown,
  expected: string[],
  label: string,
): asserts value is Record<string, unknown> {
  if (!object(value) || Object.keys(value).sort().join('|') !== [...expected].sort().join('|'))
    throw new Refused(`invalid ${label} schema/fields`);
}

export function selectedHosts(value: unknown): ManagedSkillHost[] {
  if (
    !Array.isArray(value) ||
    value.some((host) => !hosts.includes(host)) ||
    new Set(value).size !== value.length
  )
    throw new Refused('invalid or duplicate managed skill hosts');
  return [...value] as ManagedSkillHost[];
}

export function destinations(
  value: unknown,
): asserts value is Partial<Record<ManagedSkillHost, string>> {
  if (
    !object(value) ||
    Object.entries(value).some(
      ([host, name]) => !hosts.includes(host as ManagedSkillHost) || typeof name !== 'string',
    )
  )
    throw new Refused('invalid managed skill destinations');
}

export function assertExactCase(root: string, name: string): void {
  let current = root;
  for (const piece of name.split('/')) {
    if (!fs.existsSync(current)) return;
    const matches = fs
      .readdirSync(current)
      .filter(
        (entry) => entry.normalize('NFC').toLowerCase() === piece.normalize('NFC').toLowerCase(),
      );
    if (matches.length > 1 || (matches.length === 1 && matches[0] !== piece))
      throw new Refused(`ambiguous or differing destination casing: ${name}`);
    current = path.join(current, piece);
  }
}

export function destination(root: string, host: ManagedSkillHost, custom?: string): string {
  const name =
    custom === undefined
      ? defaults[host]
      : path.isAbsolute(custom)
        ? path.relative(root, custom).replace(/\\/g, '/')
        : custom;
  const relative = relativeName(name);
  contained(root, relative);
  assertExactCase(root, relative);
  if (relative.toLowerCase() === '.stavel' || relative.toLowerCase().startsWith('.stavel/'))
    throw new Refused('skill destination collides with Stavel configuration/runtime');
  return relative;
}

export function validateChoices(value: unknown, scope: ManagedSkillScope): ManagedSkillChoices {
  keys(
    value,
    ['product', 'schemaVersion', 'scope', 'hosts', 'destinations'],
    'managed skill choices',
  );
  if (value.product !== 'stavel' || value.schemaVersion !== 1 || value.scope !== scope)
    throw new Refused('unsupported managed skill choices schema/scope');
  selectedHosts(value.hosts);
  destinations(value.destinations);
  return value as unknown as ManagedSkillChoices;
}

export function parse(bytes: Buffer, label: string): unknown {
  try {
    return JSON.parse(bytes.toString('utf8'));
  } catch {
    throw new Refused(`invalid JSON in ${label}`);
  }
}

export function anchor(
  options: Pick<ManagedSkillsOptions, 'userHome' | 'projectRoot' | 'root' | 'scope'>,
): { root: string; scope: ManagedSkillScope } {
  const scope = options.scope ?? 'user';
  if (!['user', 'project'].includes(scope)) throw new Refused('unsupported managed skill scope');
  const value =
    scope === 'user'
      ? (options.userHome ?? options.root ?? os.homedir())
      : (options.projectRoot ?? options.root);
  if (!value)
    throw new Refused('project-scoped skill installation requires an explicit projectRoot');
  return { root: targetRoot(value), scope };
}

export function receiptPath(host: ManagedSkillHost): string {
  return `.stavel/skills/${host}.receipt.json`;
}

export function validateReceipt(
  value: unknown,
  root: string,
  scope: ManagedSkillScope,
  host: ManagedSkillHost,
  name: string,
): ManagedSkillReceipt {
  keys(
    value,
    [
      'product',
      'schemaVersion',
      'adapterVersion',
      'host',
      'scope',
      'root',
      'destination',
      'frameworkVersion',
      'profileVersion',
      'sourceRoot',
      'sourceFingerprint',
      'exportManifestHash',
      'runtime',
      'operationId',
      'files',
    ],
    'managed skill receipt',
  );
  if (
    value.product !== 'stavel' ||
    value.schemaVersion !== 1 ||
    value.adapterVersion !== 1 ||
    value.host !== host ||
    value.scope !== scope ||
    value.root !== (scope === 'project' ? '.' : root) ||
    value.destination !== name ||
    value.runtime !== 'bundled'
  )
    throw new Refused('unsupported or foreign managed skill receipt identity');
  for (const key of ['frameworkVersion', 'profileVersion', 'sourceRoot'])
    if (typeof value[key] !== 'string' || !value[key]) throw new Refused(`invalid receipt ${key}`);
  for (const key of ['sourceFingerprint', 'exportManifestHash', 'operationId'])
    if (typeof value[key] !== 'string' || !hashPattern.test(value[key]))
      throw new Refused(`invalid receipt ${key}`);
  if (
    !object(value.files) ||
    !Object.keys(value.files).length ||
    Object.entries(value.files).some(([file, hash]) => {
      relativeName(file);
      return typeof hash !== 'string' || !hashPattern.test(hash);
    })
  )
    throw new Refused('invalid receipt owned-file hashes');
  validateDestinations(Object.keys(value.files));
  if (digest(jsonText({ files: value.files })) !== value.sourceFingerprint)
    throw new Refused('receipt file inventory does not match its export content fingerprint');
  if (
    value.files['assets/manifest.json'] !== value.exportManifestHash ||
    !value.files['SKILL.md'] ||
    !value.files['scripts/stavel.cli.cjs'] ||
    !value.files['scripts/mdcomposer.cli.cjs'] ||
    !value.files.LICENSE
  )
    throw new Refused('receipt lacks the complete skill/runtime identity');
  return value as unknown as ManagedSkillReceipt;
}

/** Destination ownership must observe every addition, including source-walker exclusions. */
export function inventory(root: string, name: string): string[] {
  const result: string[] = [];
  const visit = (directory: string): void => {
    const absolute = contained(root, directory);
    if (!fs.existsSync(absolute)) return;
    if (!fs.statSync(absolute).isDirectory())
      throw new Refused(`expected skill destination directory: ${directory}`);
    const seen = new Set<string>();
    for (const entry of fs
      .readdirSync(absolute, { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
      const key = entry.name.normalize('NFC').toLowerCase();
      if (seen.has(key))
        throw new Refused(
          `case-insensitive destination inventory collision: ${directory}/${entry.name}`,
        );
      seen.add(key);
      const child = `${directory}/${entry.name}`;
      contained(root, child); // Checks every ancestor and the entry for links/junctions.
      if (entry.isSymbolicLink())
        throw new Refused(`skill destination is a symlink or junction: ${child}`);
      if (entry.isDirectory()) visit(child);
      else if (entry.isFile()) result.push(child.slice(name.length + 1));
      else throw new Refused(`unsupported skill destination entry: ${child}`);
    }
  };
  visit(name);
  return result;
}

export function seal(plan: ManagedSkillsPlan): string {
  return digest(jsonText({ ...plan, id: '' }));
}
