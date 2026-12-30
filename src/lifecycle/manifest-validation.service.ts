import path from 'node:path';

import {
  Refused,
  contained,
  relativeName,
  validateDestinations,
} from '../filesystem/filesystem.service.js';

import {
  meaningful,
  plain,
  safeId,
  sha256,
  validateReferenceHistory,
} from './execution-validation.service.js';
import type { PacketManifest } from './lifecycle.types.js';
import { evidenceLocator, validateSourceReference } from './source-reference.service.js';

export function validateManifest(
  root: string,
  manifestFile: string,
  manifest: PacketManifest,
): void {
  if (
    !plain(manifest) ||
    ![1, 2].includes(manifest.schemaVersion) ||
    !meaningful(manifest.id) ||
    !Array.isArray(manifest.slices) ||
    !manifest.slices.length ||
    !Array.isArray(manifest.designs) ||
    !manifest.designs.length ||
    !plain(manifest.review) ||
    !['accepted-design', 'task-exception', 'design-selection'].includes(manifest.review.kind) ||
    !meaningful(manifest.review.source) ||
    !Array.isArray(manifest.stories) ||
    !plain(manifest.prerequisiteEvidence)
  )
    throw new Refused('unsupported or incomplete packet manifest');
  safeId(manifest.id);
  if (manifest.proposalRef !== undefined) safeId(manifest.proposalRef);
  if (manifest.schemaVersion === 2 && !manifest.plan)
    throw new Refused('versioned packet requires its canonical execution plan');
  relativeName(manifest.ownerPath);
  relativeName(manifestFile);
  validateReferenceHistory(manifest.referenceHistory);
  if (manifest.archive !== undefined) {
    if (!plain(manifest.archive) || !plain(manifest.archive.sourceHashes))
      throw new Refused('invalid archive source provenance');
    relativeName(manifest.archive.sourceHome);
    for (const [name, hash] of Object.entries(manifest.archive.sourceHashes)) {
      relativeName(name);
      if (hash !== null && !sha256(hash)) throw new Refused('invalid archived source checksum');
    }
  }
  const home = path.posix.dirname(manifestFile);
  if (manifest.migration !== undefined) {
    if (
      !plain(manifest.migration) ||
      manifest.migration.schemaVersion !== 1 ||
      manifest.migration.from !== 'provisional-execution-fields' ||
      !plain(manifest.migration.sources) ||
      !meaningful(manifest.migration.source)
    )
      throw new Refused('unsupported provisional migration provenance');
    const originalName = (name: string) =>
      manifest.archive ? manifest.archive.sourceHome + name.slice(home.length) : name;
    const sources = new Set(
      [
        manifest.macro,
        ...(manifest.plan ? [manifest.plan] : []),
        ...manifest.slices.map((slice) => slice.path),
      ].map(originalName),
    );
    if (
      Object.keys(manifest.migration.sources).length !== sources.size ||
      Object.entries(manifest.migration.sources).some(
        ([name, hash]) => !sources.has(name) || !sha256(hash),
      )
    )
      throw new Refused('invalid provisional source hash set');
  }
  if (
    path.posix.basename(manifestFile) !== 'packet.manifest.json' ||
    path.posix.basename(home) !== manifest.id ||
    path.posix.basename(path.posix.dirname(home)) !== 'execution'
  )
    throw new Refused('packet manifest does not belong to its execution identity/home');
  const owned = (name: string) => {
    relativeName(name);
    contained(root, name);
    if (!name.startsWith(`${home}/`) || name === manifestFile)
      throw new Refused(`manifest artifact leaves owning packet: ${name}`);
  };
  owned(manifest.macro);
  if (manifest.plan !== undefined) owned(manifest.plan);
  for (const story of manifest.stories) owned(story);
  const ids = new Set<string>();
  for (const slice of manifest.slices) {
    if (
      !plain(slice) ||
      !meaningful(slice.id) ||
      !Array.isArray(slice.dependencies) ||
      slice.dependencies.some((dependency) => !meaningful(dependency)) ||
      new Set(slice.dependencies).size !== slice.dependencies.length
    )
      throw new Refused('invalid manifest slice/dependency');
    safeId(slice.id);
    owned(slice.path);
    if (ids.has(slice.id)) throw new Refused('duplicate manifest slice identity');
    ids.add(slice.id);
  }
  validateDestinations([
    manifestFile,
    manifest.macro,
    ...(manifest.plan ? [manifest.plan] : []),
    ...manifest.slices.map((slice) => slice.path),
    ...manifest.stories,
  ]);
  for (const source of manifest.designs) {
    if (!plain(source) || !sha256(source.sha256))
      throw new Refused('invalid manifest design source checksum');
    relativeName(source.path);
    contained(root, source.path);
    if (source.reference) {
      if (manifest.schemaVersion !== 2)
        throw new Refused('legacy packet cannot change pin semantics');
      validateSourceReference(source.reference);
      if (source.reference.path !== source.path || source.reference.sha256 !== source.sha256)
        throw new Refused('design source and versioned identity disagree');
    } else if (manifest.schemaVersion === 2)
      throw new Refused('versioned design source lacks identity');
  }
  validateDestinations(manifest.designs.map((source) => source.path));
  if (/^(?:chat:|user:|https?:\/\/)/i.test(manifest.review.source)) {
    if (manifest.review.kind !== 'task-exception' || manifest.review.sha256 !== undefined)
      throw new Refused('external review requires an explicit task exception');
  } else {
    relativeName(manifest.review.source);
    if (!sha256(manifest.review.sha256)) throw new Refused('review source lacks pinned checksum');
    if (manifest.review.reference) {
      if (manifest.schemaVersion !== 2)
        throw new Refused('legacy review cannot change pin semantics');
      validateSourceReference(manifest.review.reference);
      const location = evidenceLocator(manifest.review.source);
      if (
        manifest.review.reference.path !== location.path ||
        (manifest.review.reference.kind === 'section'
          ? manifest.review.reference.section !== location.section
          : location.section !== undefined) ||
        manifest.review.reference.sha256 !== manifest.review.sha256
      )
        throw new Refused('review source and versioned identity disagree');
    } else if (manifest.schemaVersion === 2)
      throw new Refused('versioned review source lacks identity');
  }
  if (
    manifest.review.kind === 'design-selection' &&
    ((manifest.schemaVersion === 2
      ? evidenceLocator(manifest.review.source).path
      : manifest.review.source) !== manifest.designs[0]!.path ||
      manifest.review.sha256 !== manifest.designs[0]!.sha256)
  )
    throw new Refused(
      'design selection must identify the first explicit design ' +
        'baseline; it is not accepted review evidence',
    );
  for (const [identity, evidence] of Object.entries(manifest.prerequisiteEvidence)) {
    if (
      identity.split('/').length !== 2 ||
      !identity.split('/').every((part) => /^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(part)) ||
      !plain(evidence) ||
      !sha256(evidence.sha256)
    )
      throw new Refused('invalid qualified prerequisite/checksum');
    if (
      evidence.scope !== undefined &&
      (manifest.schemaVersion !== 2 || evidence.scope !== 'execution-state')
    )
      throw new Refused('unsupported prerequisite source scope');
    relativeName(evidence.path);
    if (evidence.path.startsWith(`${home}/`))
      throw new Refused('external prerequisite points inside its dependent packet');
  }
  validateDependencies(manifest, ids);
}

export function validateDependencies(manifest: PacketManifest, ids: Set<string>): void {
  const visiting = new Set<string>(),
    seen = new Set<string>();
  const visit = (id: string): void => {
    if (visiting.has(id)) throw new Refused('execution dependency cycle');
    if (seen.has(id)) return;
    visiting.add(id);
    for (const dependency of manifest.slices.find((slice) => slice.id === id)!.dependencies) {
      if (ids.has(dependency)) visit(dependency);
      else if (!(dependency in manifest.prerequisiteEvidence))
        throw new Refused(`unknown or unverified prerequisite: ${dependency}`);
    }
    visiting.delete(id);
    seen.add(id);
  };
  for (const id of ids) visit(id);
}
