import { verifyInventory } from './inventory-git.service.js';
export { verifyInventory, inGit } from './inventory-git.service.js';
import { Refused, digest, fileBytes } from '../filesystem/filesystem.service.js';
import { resolveDocumentMetadata } from '../markdown/document-metadata.service.js';
import { requireTaskIntent } from './task-intent.service.js';
import { validateClaims } from './assessment.service.js';
import { archiveCaptureSource } from './archive-capture.service.js';
import { ownerReference, validateReferences } from './references.service.js';
import { bindWorkSources } from './source-bindings.service.js';
import { plain } from './work.schema.js';
import type { LegacyLink, WorkReport, ProjectedWorkFiles } from './work.types.js';

/** Validate references and original capture against the same prospective item the reader will see. */
export function verifyProjectedEntry(
  report: WorkReport,
  entry: WorkReport['items'][number],
  projected?: ProjectedWorkFiles,
) {
  const inputs = validateReferences(report.target, entry.sourceFile, entry.item, projected);
  verifyInventory(
    report.target,
    Object.keys(inputs).filter((name) => inputs[name] !== null),
  );
  bindWorkSources(report, inputs);
  const capture: Record<string, string | null> = {};
  archiveCaptureSource(report, entry, capture, projected);
  bindWorkSources(report, capture);
  const evidence: Record<string, string | null> = {};
  const prior = report.items.find(
    (e) => e.item.id === entry.item.id && e.capabilityId === entry.capabilityId,
  );
  requireTaskIntent(report.target, entry.sourceFile, prior?.item, entry.item, report);
  validateClaims(report.target, entry.capabilityId, prior?.item, entry.item, evidence);
  bindWorkSources(report, evidence);
}

function legacyLinks(report: WorkReport, name: string): LegacyLink[] {
  const bytes = fileBytes(report.target, name);
  if (!bytes) throw new Refused('missing linked work source: ' + name);
  const sha256 = digest(bytes);
  bindWorkSources(report, { [name]: sha256 });
  if (!bytes.includes('externalIssues')) return [];
  const metadata = resolveDocumentMetadata(bytes.toString('utf8'), name);
  const refs = metadata.data.externalIssues;
  const unresolved = { source: name, sha256, state: 'unresolved' as const };
  if (metadata.issues.length || !Array.isArray(refs)) return [unresolved];
  return refs.map((ref): LegacyLink => {
    if (
      !plain(ref) ||
      typeof ref.id !== 'string' ||
      typeof ref.provider !== 'string' ||
      typeof ref.url !== 'string'
    )
      return unresolved;
    try {
      const url = new URL(ref.url);
      if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash)
        return unresolved;
      return {
        source: name,
        sha256,
        provider: ref.provider,
        id: ref.id,
        url: ref.url,
        state: 'unverified',
      };
    } catch {
      return unresolved;
    }
  });
}

export function verifyCaptures(report: WorkReport) {
  const cache = new Map<string, LegacyLink[]>();
  for (const e of report.items) {
    const inputs: Record<string, string | null> = {};
    archiveCaptureSource(report, e, inputs);
    bindWorkSources(report, inputs);
    const refs = new Set([e.item.record]);
    if (typeof e.item.sourceIdea === 'string') refs.add(e.item.sourceIdea);
    const links: LegacyLink[] = [];
    for (const ref of refs) {
      const name = ownerReference(report.target, e.sourceFile, ref);
      if (!cache.has(name)) cache.set(name, legacyLinks(report, name));
      links.push(...cache.get(name)!);
    }
    if (links.length) e.links = links;
  }
}
