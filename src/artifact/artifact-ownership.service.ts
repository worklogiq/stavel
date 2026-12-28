import fs from 'node:fs';

import {
  Refused,
  contained,
  fileBytes,
  relativeName,
  targetRoot,
  validateDestinations,
} from '../filesystem/filesystem.service.js';

import { stableId } from './artifact-catalog.service.js';
import type { ArtifactOwner, ArtifactPreview } from './artifact.types.js';

export function ownerMap(raw: ArtifactOwner[], validated = false): Map<string, ArtifactOwner> {
  const result = new Map<string, ArtifactOwner>();
  for (const owner of raw) {
    if (
      !stableId.test(owner.id) ||
      result.has(owner.id) ||
      !['product', 'capability', 'feature', 'contract-topic', 'grouping'].includes(owner.role)
    )
      throw new Refused(`invalid or duplicate semantic owner: ${owner.id}`);
    relativeName(owner.path);
    result.set(owner.id, owner);
  }
  // Several explicitly configured feature owners may share one document home.
  // Validate distinct physical paths for aliases; actual artifact destinations
  // are checked by the preview rather than inventing exclusive .owner files.
  validateDestinations([...new Set(raw.map((item) => `${item.path}/.owner`))]);
  for (const owner of raw) {
    if (
      owner.role === 'feature' &&
      (!owner.parent || result.get(owner.parent)?.role !== 'capability')
    )
      throw new Refused('feature requires a capability parent ' + owner.id);
    const seen = new Set([owner.id]);
    let current = owner;
    while (current.parent) {
      if (seen.has(current.parent)) throw new Refused(`cyclic semantic owner: ${owner.id}`);
      seen.add(current.parent);
      const parent = result.get(current.parent);
      if (!parent) throw new Refused(`unknown parent owner: ${current.parent}`);
      const distinctCanonical =
        current.path === parent.path &&
        Object.values(current.canonical ?? {}).some(
          (name) => !Object.values(parent.canonical ?? {}).includes(name),
        );
      if (
        !current.path.startsWith(`${parent.path}/`) &&
        !distinctCanonical &&
        !(
          validated &&
          current.role === 'feature' &&
          (current.declaration ||
            current.manifest ||
            parent.alternateRoots?.some(
              (p) => current.path === p || current.path.startsWith(p + '/'),
            ))
        )
      )
        throw new Refused(`owner path is outside its semantic parent: ${current.id}`);
      current = parent;
    }
  }
  return result;
}

export function suggestArtifactOwners(
  rootValue: string,
  owners: ArtifactOwner[] = [],
): ArtifactPreview['suggestions'] {
  const root = targetRoot(rootValue),
    suggestions: ArtifactPreview['suggestions'] = [];
  const bytes = fileBytes(root, 'package.json');
  if (bytes) {
    let manifest: Record<string, unknown>;
    try {
      manifest = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, '')) as Record<
        string,
        unknown
      >;
    } catch {
      throw new Refused('cannot inspect ownership: package.json is invalid JSON');
    }
    if (manifest.bin && !owners.some((item) => item.id === 'cli' || /(?:^|\/)cli$/.test(item.path)))
      suggestions.push({
        surface: 'cli',
        evidence: ['package.json#bin'],
        message:
          'An executable CLI is present; map its capability owner before creating CLI feature documents.',
      });
  }
  const skills = contained(root, 'skills');
  if (fs.existsSync(skills) && fs.statSync(skills).isDirectory()) {
    const evidence: string[] = [];
    for (const entry of fs.readdirSync(skills, { withFileTypes: true }))
      if (entry.isDirectory() && fileBytes(root, `skills/${entry.name}/SKILL.md`))
        evidence.push(`skills/${entry.name}/SKILL.md`);
    if (
      evidence.length &&
      !owners.some((item) => item.id === 'skill' || /(?:^|\/)skill$/.test(item.path))
    )
      suggestions.push({
        surface: 'skill',
        evidence,
        message:
          'Agent skill entrypoints are present; map their capability owner. ' +
          'A source file alone does not establish a separate feature.',
      });
  }
  return suggestions;
}
