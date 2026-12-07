import type { SourceInventory } from '../framework.types.js';
import {
  Refused,
  contained,
  relativeName,
  repositoryFiles,
} from '../filesystem/filesystem.service.js';

const within = (name: string, roots: string[]): boolean =>
  roots.some((root) => root === '.' || name.startsWith(`${root}/`));

/** The same ignore-aware Markdown inventory used for native discovery and checked writes. */
export function sourceInventory(root: string, roots: string[]): string[] {
  for (const name of roots) if (name !== '.') contained(root, name);
  return repositoryFiles(root, roots.includes('.') ? undefined : roots)
    .filter((name) => name.toLowerCase().endsWith('.md') && within(name, roots))
    .sort();
}

export function validateSourceInventories(inventories: SourceInventory[]): void {
  if (!Array.isArray(inventories) || !inventories.length)
    throw new Refused('source inventories must be a nonempty array');
  for (const inventory of inventories) {
    if (
      !inventory ||
      typeof inventory !== 'object' ||
      Object.keys(inventory).some((key) => !['roots', 'files'].includes(key)) ||
      !Array.isArray(inventory.roots) ||
      !inventory.roots.length ||
      !Array.isArray(inventory.files)
    )
      throw new Refused('invalid source inventory roots/files');
    for (const names of [inventory.roots, inventory.files]) {
      names.forEach((name) => {
        if (name !== '.' || names === inventory.files) relativeName(name);
      });
      if (new Set(names).size !== names.length)
        throw new Refused('duplicate source inventory path');
    }
    if (
      inventory.files.some(
        (name) => !name.toLowerCase().endsWith('.md') || !within(name, inventory.roots),
      )
    )
      throw new Refused('source inventory file must be Markdown under its selected roots');
  }
}

export function preflightSourceInventories(
  root: string,
  inventories: SourceInventory[] | undefined,
  touched = new Set<string>(),
): void {
  if (!inventories) return;
  validateSourceInventories(inventories);
  for (const inventory of inventories) {
    const expected = inventory.files.filter((name) => !touched.has(name)).sort();
    const actual = sourceInventory(root, inventory.roots).filter((name) => !touched.has(name));
    if (JSON.stringify(expected) !== JSON.stringify(actual))
      throw new Refused(
        'stale source inventory; discovered Markdown records changed under: ' +
          inventory.roots.join(', '),
      );
  }
}
