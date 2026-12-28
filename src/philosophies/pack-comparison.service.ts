import path from 'node:path';
import { extractMarkdownLinks, splitLink } from '@worklogiq/mdcomposer';
import { fileBytes, Refused } from '../filesystem/filesystem.service.js';
import {
  capturePhilosophySource,
  checkPublisher,
  readPhilosophySourceManifest,
} from './philosophy-source.service.js';
import { philosophyCacheRoot, pinFor } from './philosophy-lock.service.js';
import {
  readAcceptedPhilosophyCache,
  readAcceptedPhilosophyProfile,
} from './philosophy-cache.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { checkRequirements } from './subject-pins.service.js';
import type {
  LockedPhilosophyPack,
  PhilosophyPackSource,
  PhilosophyStatusReport,
} from './philosophy-planning.types.js';
import { resolvePhilosophies } from './concept-resolution.service.js';

export interface ComparisonInput {
  packRoot: string;
  source: PhilosophyPackSource;
}

// The explicit upstream is a local checkout. A published candidate is evidence for review,
// never a replacement for either the accepted pin or the consumer's authorization.
export function comparePack(root: string, packs: LockedPhilosophyPack[], input: ComparisonInput) {
  const { manifest } = readPhilosophySourceManifest(input.packRoot, input.source.directory);
  const pack = packs.find((p) => p.id === manifest.id);
  if (!pack) throw new Refused('No selected pack for this candidate');
  checkPublisher(pack.source, input.source);
  const { source, inspection } = capturePhilosophySource(
    input.packRoot,
    input.source,
    manifest.documents.map((d) => d.id),
    [],
    pack.kindMappings,
  );
  const accepted = readAcceptedPhilosophyCache(root, pack);
  const changes = manifest.guidance?.changes ?? [];
  const subjects = pack.selections.map((s) => {
    const pin = pinFor(pack, s.id);
    const old = accepted.manifest.documents.find((d) => d.id === s.id)!;
    const rename = changes.find((c) => c.route === 'pack' && c.renamedFrom === s.id)?.subject;
    const next = manifest.documents.find((d) => d.id === s.id || d.id === rename);
    const changed =
      next &&
      [next.path, ...next.supportingDocuments].some(
        (p) => pin.contentHashes[p] !== inspection.contentHashes[p],
      );
    if (
      next &&
      manifest.version === pin.version &&
      (changed || pin.manifestSha256 !== inspection.manifestSha256)
    )
      throw new Refused('Immutable pack version reuse');
    const state = !next
      ? 'removed'
      : next.id !== s.id
        ? 'renamed'
        : changed
          ? 'changed'
          : pin.manifestSha256 !== inspection.manifestSha256 ||
              pin.source.revision !== source.revision
            ? 'revision-changed'
            : 'unchanged';
    let incompatible: string | undefined;
    if (next)
      try {
        checkRequirements(
          [...accepted.manifest.documents.filter((d) => d.id !== s.id), next],
          (pack.profiles ?? []).map((p) => ({
            id: p.id,
            ...readAcceptedPhilosophyProfile(root, pack.id, p),
          })),
        );
      } catch (err) {
        incompatible = err instanceof Error ? err.message : 'Unresolved dependencies';
      }
    return {
      id: s.id,
      target: s.target,
      prior: pin.source,
      version: pin.version,
      state,
      incompatible,
      proposed: next?.id,
      governingCandidate: !!(old.governing || next?.governing),
      changes: changes.filter((c) => c.route === 'pack' && c.subject === next?.id),
    };
  });
  const additions = manifest.documents
    .filter((d) => !subjects.some((s) => s.proposed === d.id))
    .map((d) => ({
      id: d.id,
      selected: false,
      omissions: pack.omissions?.filter((o) => o.id === d.id) ?? [],
    }));
  const profiles = (pack.profiles ?? []).map((p) => ({
    id: p.id,
    prior: p.source,
    version: p.version,
    state: !manifest.profiles?.some((c) => c.id === p.id)
      ? 'removed'
      : p.manifestSha256 === inspection.manifestSha256
        ? 'unchanged'
        : 'review-required',
    changes: changes.filter((c) => c.route === 'configuration' && c.subject === p.id),
  }));
  const config = resolveRepositoryConfiguration({
    root,
    packagedBaseline: locateDistribution().config,
  }).config;
  const policy = config.philosophies?.packs.find((x) => x.id === pack.id);
  checkPublisher(policy?.source, source);
  const context = resolvePhilosophies({ root, list: true });
  const impacts = (config.philosophies?.concepts?.bindings ?? [])
    .filter(
      (b) => b.disposition !== 'proposed' && b.source?.kind === 'pack' && b.source.lock === pack.id,
    )
    .map((b) => ({
      binding: b.id,
      role: b.role,
      scope: b.scope,
      reassess: b.source?.kind === 'pack' && b.source.revision !== source.revision,
    }));
  const scopes = [
    ...new Set(impacts.filter((i) => i.role === 'governing').map((i) => i.scope)),
  ].map((scope) => {
    const { governing, alignmentFindings } =
      scope === 'repository' ? context : resolvePhilosophies({ root, scope });
    return {
      scope,
      state: governing.state,
      revision: governing.revision,
      head: governing.head,
      findings: governing.findings,
      alignmentFindings,
    };
  });
  return {
    id: pack.id,
    source,
    version: manifest.version,
    manifestSha256: inspection.manifestSha256,
    scopes,
    basis: manifest.guidance ? 'publisher' : 'derived',
    subjects,
    additions,
    profiles,
    omissions: pack.omissions ?? [],
    governing: {
      head: context.governing.head,
      state: context.governing.state,
      revision: context.governing.revision,
      findings: context.governing.findings,
    },
    impacts,
    activation: 'unchanged',
    nextAction:
      'Review exact selected targets, governing lineage, supplements and dependencies before update.',
  };
}

// Check live orientation only. Historical documents and dated archives are not current declarations.
export function inspectOrientation(root: string, pack: LockedPhilosophyPack) {
  const files = new Set(['README.md', 'index.md']);
  for (const s of pack.selections) {
    const dir = path.posix.dirname(s.target);
    for (const name of ['index.md', 'README.md', 'overview.md'])
      files.add(path.posix.join(dir, name));
  }
  const rows: NonNullable<PhilosophyStatusReport['provenance']> = [];
  for (const file of files) {
    const bytes = fileBytes(root, file);
    if (!bytes) continue;
    if (bytes.length > 1024 * 1024) throw new Refused('Orientation file exceeds byte limit');
    const body = bytes.toString('utf8');
    for (const link of extractMarkdownLinks(body)) {
      const name = decodeURIComponent(splitLink(link.destination).pathname);
      const target = name.startsWith('/')
        ? name.slice(1)
        : path.posix.join(path.posix.dirname(file), name);
      if (target.startsWith(philosophyCacheRoot + '/' + pack.id + '/'))
        rows.push({ path: file, target, state: 'stale' });
      else if (pack.selections.some((s) => s.target === target))
        rows.push({ path: file, target, state: 'current' });
    }
    for (const [, id, subject, version] of body.matchAll(
      /<!-- stavel:current-pack ([\w.-]+) ([\w.-]+) ([^\s]+) -->/g,
    )) {
      if (id !== pack.id) continue;
      const selected = pack.selections.find((s) => s.id === subject);
      const pin = selected ? pinFor(pack, subject) : pack.profiles?.find((p) => p.id === subject);
      rows.push({
        path: file,
        target: selected?.target ?? subject,
        state: pin?.version === version ? 'current' : 'stale',
      });
    }
  }
  return rows;
}
