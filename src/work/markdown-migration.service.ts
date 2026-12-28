import path from 'node:path';
import { verifyInventory } from './inventory.service.js';
import { sourceInventory } from '../effects/source-inventory.service.js';
import {
  Refused,
  fileBytes,
  fileHash,
  jsonText,
  repositoryFiles,
} from '../filesystem/filesystem.service.js';
import { readExecutionPacket } from '../lifecycle/packet-reading.service.js';
import { markdownRecordFromItem } from './markdown-mutation.service.js';
import { markdownWorkPlan } from './markdown-plan.service.js';
import {
  markdownRoots,
  readMarkdownWork,
  WORK_MIGRATION_RECORD,
} from './markdown-reader.service.js';
import { parseMarkdownWork, replaceMarkdownWork } from './markdown-record.service.js';
import { readWork } from './reader.service.js';
import { ownerReference } from './references.service.js';
import type { WorkOptions, WorkPlan } from './work.types.js';
import type { MutationChange } from '../effects/effects.types.js';
import { validateMarkdownProjection } from './markdown-projection.service.js';

/** Explicit authority transition; frozen history remains original evidence, never dual-written. */
export function migrateMarkdownWork(options: WorkOptions): WorkPlan {
  if (fileBytes(options.target, WORK_MIGRATION_RECORD)) {
    const current = readMarkdownWork(options);
    if (!['ready', 'empty'].includes(current.state)) throw new Refused(current.issues.join('; '));
    return markdownWorkPlan(options, current, 'migrate', []);
  }
  const legacy = readWork({ ...options, backend: 'legacy-json' });
  if (!['ready', 'empty', 'migration-needed'].includes(legacy.state) || !legacy.registry)
    throw new Refused(
      `native migration requires readable legacy records: ${legacy.issues.join('; ')}`,
    );
  const roots = markdownRoots(options),
    files = sourceInventory(legacy.target, roots);
  verifyInventory(legacy.target, roots, true);
  const protectedFiles = new Set<string>();
  // Validate existing packet proofs before touching a potentially pinned canonical document.
  for (const name of repositoryFiles(legacy.target).filter((name) =>
    name.endsWith('/packet.manifest.json'),
  )) {
    const packet = readExecutionPacket(legacy.target, name);
    if (packet.sourceReferences.length)
      legacy.sourceReferences = [...(legacy.sourceReferences ?? []), ...packet.sourceReferences];
    if (packet.manifest.schemaVersion === 1) {
      packet.manifest.designs.forEach((source) => protectedFiles.add(source.path));
      if (packet.manifest.review.sha256) protectedFiles.add(packet.manifest.review.source);
      packet.states.forEach((state) =>
        Object.keys(state.sourceHashes ?? {}).forEach((name) => protectedFiles.add(name)),
      );
      Object.keys(packet.manifest.archive?.sourceHashes ?? {}).forEach((name) =>
        protectedFiles.add(name),
      );
    }
    for (const [path, sha256] of Object.entries(packet.inputs))
      if (!legacy.sources.some((source) => source.path === path))
        legacy.sources.push({ path, sha256 });
  }
  legacy.sourceInventories = [{ roots, files }];
  for (const path of files)
    if (!legacy.sources.some((source) => source.path === path))
      legacy.sources.push({ path, sha256: fileHash(legacy.target, path) });
  const changes: MutationChange[] = [],
    destinations = new Set<string>(),
    historicalItems: string[] = [];
  const mappings: Array<{
    id: string;
    ownerId: string;
    sourceFile: string;
    record: string;
    historical: boolean;
  }> = [];
  const identities = new Set<string>();
  for (const entry of legacy.items) {
    const identity = entry.item.id.normalize('NFC').toLowerCase();
    if (identities.has(identity))
      throw new Refused(`native migration needs globally unique work identity: ${entry.item.id}`);
    identities.add(identity);
    const original = ownerReference(legacy.target, entry.sourceFile, entry.item.record);
    const historical = ['completed', 'cancelled'].includes(entry.item.status);
    mappings.push({
      id: entry.item.id,
      ownerId: entry.capabilityId,
      sourceFile: entry.sourceFile,
      record: original,
      historical,
    });
    if (historical) {
      historicalItems.push(entry.item.id);
      continue;
    }
    if (
      !roots.some((root) => original.startsWith(`${root}/`)) ||
      !original.toLowerCase().endsWith('.md')
    )
      throw new Refused(
        `unmappable canonical native record outside selected Markdown roots: ${entry.item.id}`,
      );
    if (protectedFiles.has(original))
      throw new Refused(
        'canonical record is pinned by historical proof; ' +
          `choose a new explicit owner record before migration: ${original}`,
      );
    const key = original.normalize('NFC').toLowerCase();
    if (destinations.has(key))
      throw new Refused(
        `multiple work items share one canonical record; resolve ownership explicitly: ${original}`,
      );
    destinations.add(key);
    if (options.owners?.length && !options.owners.some((owner) => owner.id === entry.capabilityId))
      throw new Refused(
        `legacy owner needs an explicit actual owner mapping: ${entry.capabilityId}`,
      );
    const bytes = fileBytes(legacy.target, original)!;
    if (parseMarkdownWork(bytes.toString('utf8'), original))
      throw new Refused(`native identity already exists before migration: ${original}`);
    const value = markdownRecordFromItem(
      entry.item,
      entry.capabilityId,
      entry.sourceFile,
      legacy.target,
    );
    value.legacyOrigin = {
      statusFile: entry.sourceFile,
      id: entry.item.id,
      sha256: fileHash(legacy.target, entry.sourceFile),
    };
    const packetFile = `${path.posix.dirname(original)}/packet.manifest.json`;
    if (fileBytes(legacy.target, packetFile)) {
      const packet = readExecutionPacket(legacy.target, packetFile);
      if (packet.manifest.plan !== original)
        throw new Refused(
          'work points to a derived delivery record; ' +
            `explicitly select its execution plan before migration: ${original}`,
        );
      value.packetFile = packetFile;
      value.recordType = 'initiative';
      if (!['active', 'planned'].includes(entry.item.status))
        value.coordinationStatus = entry.item.status;
      delete value.status;
      delete value.phase;
      delete value.implementationStatus;
      delete value.tracker;
      delete value.completedSlices;
      delete value.totalSlices;
      delete value.blockedBy;
    }
    changes.push({
      path: original,
      content: replaceMarkdownWork(bytes.toString('utf8'), value, original),
      reason: 'move active coordination authority into its existing canonical Markdown record',
    });
  }
  validateMarkdownProjection(options, legacy, changes, historicalItems);
  const legacySources = Object.fromEntries(
    [legacy.registryFile, ...legacy.capabilities.map((entry) => entry.sourceFile)].map((name) => [
      name,
      fileHash(legacy.target, name),
    ]),
  );
  changes.push({
    path: WORK_MIGRATION_RECORD,
    content: jsonText({
      schemaVersion: 1,
      backend: 'markdown',
      legacySources,
      historicalItems,
      mappings,
      mechanism: 'deterministic',
      description:
        'Historical JSON is frozen provenance; active current authority is discovered Markdown.',
    }),
    reason:
      'retain source identity and explicit migration mappings without another lifecycle authority',
  });
  return markdownWorkPlan(options, legacy, 'migrate', changes);
}
