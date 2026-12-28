import {
  requireAuthority,
  resolveDocumentMetadata,
} from '../markdown/document-metadata.service.js';
import { sealDesignReview } from './review-policy.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import {
  Refused,
  digest,
  fileBytes,
  jsonText,
  relativeName,
  targetRoot,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import type { PacketMigrationOptions } from './lifecycle.types.js';

import { executionSources, requireFile } from './execution-evidence.service.js';
import { meaningful, safeId, validateExecution } from './execution-validation.service.js';
import type {
  PacketManifest,
  ProvisionalPacketMapping,
  ProvisionalSliceMapping,
  SliceExecution,
} from './lifecycle.types.js';
import { validateManifest } from './manifest-validation.service.js';
import { executionBlock, migrationNote, trackerBlock } from './packet-rendering.service.js';

/** Explicit one-time batch conversion. Agent-selected mappings retain their nondeterministic provenance. */
export function planPacketMigration(options: PacketMigrationOptions): MigrationPlan {
  const root = targetRoot(options.root);
  if (!options.alignment?.confirmed || !meaningful(options.alignment.instruction))
    throw new Refused('provisional packet migration requires actual aligned mappings');
  if (!Array.isArray(options.packets) || !options.packets.length)
    throw new Refused('provisional packet migration needs a nonempty explicit batch');
  const inputs: Record<string, string | null> = {},
    originals = new Map<string, string>(),
    contents = new Map<string, string>();
  const batch = new Map<
    string,
    { packet: ProvisionalPacketMapping; mapping: ProvisionalSliceMapping; state: SliceExecution }
  >();
  const packetIds = new Set<string>(),
    destinations: string[] = [];
  const manifests = new Map<string, PacketManifest>();
  const readOriginal = (name: string): string => {
    relativeName(name);
    const bytes = fileBytes(root, name);
    if (!bytes) throw new Refused(`provisional migration source missing: ${name}`);
    inputs[name] = digest(bytes);
    const text = bytes.toString('utf8');
    if (!Buffer.from(text).equals(bytes)) throw new Refused('invalid UTF-8 provisional source');
    requireAuthority(resolveDocumentMetadata(text, name, options.documentation));
    originals.set(name, text);
    return text;
  };
  for (const packet of options.packets) {
    safeId(packet.packetId);
    relativeName(packet.manifestFile);
    relativeName(packet.ownerPath);
    relativeName(packet.macro);
    if (packetIds.has(packet.packetId.toLowerCase()))
      throw new Refused(`duplicate provisional packet identity: ${packet.packetId}`);
    packetIds.add(packet.packetId.toLowerCase());
    if (fileBytes(root, packet.manifestFile) !== null)
      throw new Refused(
        'packet manifest already exists; one-time migration refuses ' +
          'overwrite: ' +
          packet.manifestFile,
      );
    if (
      !Array.isArray(packet.slices) ||
      !packet.slices.length ||
      !Array.isArray(packet.designs) ||
      !packet.designs.length
    )
      throw new Refused('provisional packet requires explicit slice and design mappings');
    if (
      !packet.review ||
      !['accepted-design', 'task-exception'].includes(packet.review.kind) ||
      !meaningful(packet.review.source)
    )
      throw new Refused('provisional packet needs actual reviewed design/exception source');
    const review = structuredClone(packet.review);
    // A one-time migration is agent-mapped; keep an inspectable repository record
    // for its actual design/review source instead of inventing chat acceptance.
    const reviewHash = requireFile(root, review.source);
    if (review.sha256 !== undefined && review.sha256 !== reviewHash)
      throw new Refused('review source changed since the explicit migration mapping');
    review.sha256 = inputs[review.source] = reviewHash;
    const manifest: PacketManifest = {
      schemaVersion: 1,
      id: packet.packetId,
      ownerPath: packet.ownerPath,
      macro: packet.macro,
      ...(packet.plan ? { plan: relativeName(packet.plan) } : {}),
      designs: packet.designs.map((name) => ({
        path: relativeName(name),
        sha256: (inputs[name] = requireFile(root, name)),
      })),
      review,
      slices: [],
      prerequisiteEvidence: {},
      stories: [],
      migration: {
        schemaVersion: 1,
        from: 'provisional-execution-fields',
        source: review.source,
        sources: {},
      },
    };
    readOriginal(packet.macro);
    manifest.migration!.sources[packet.macro] = inputs[packet.macro]!;
    if (packet.plan) {
      readOriginal(packet.plan);
      manifest.migration!.sources[packet.plan] = inputs[packet.plan]!;
    }
    destinations.push(packet.manifestFile, packet.macro);
    const localIds = new Set(packet.slices.map((slice) => slice.id));
    if (
      localIds.size !== packet.slices.length ||
      new Set(packet.slices.map((slice) => slice.id.toLowerCase())).size !== packet.slices.length
    )
      throw new Refused('duplicate provisional slice identity');
    for (const mapping of packet.slices) {
      safeId(mapping.id);
      relativeName(mapping.path);
      if (
        !Array.isArray(mapping.dependencies) ||
        mapping.dependencies.some((dependency) => !meaningful(dependency))
      )
        throw new Refused(`explicit dependencies required for ${mapping.id}`);
      const original = readOriginal(mapping.path);
      if (/<!--\s*stavel:(?:execution|migration)\b/.test(original))
        throw new Refused(
          `slice already contains canonical/migrated state; refusing overwrite: ${mapping.path}`,
        );
      const oldIds = [...original.matchAll(/^slice-id:[ \t]*([^\r\n]+)[ \t]*$/gm)],
        oldStatuses = [...original.matchAll(/^execution-status:[ \t]*([^\r\n]+)[ \t]*$/gm)];
      if (oldIds.length !== 1 || oldStatuses.length !== 1 || oldIds[0]![1]!.trim() !== mapping.id)
        throw new Refused(
          'provisional slice identity/status source is absent, ambiguous or ' +
            'differs from explicit mapping: ' +
            mapping.path,
        );
      const legacyStatus = oldStatuses[0]![1]!.trim();
      const normalized: Record<string, SliceExecution['status']> = {
        planned: 'planned',
        'in-progress': 'in-progress',
        active: 'in-progress',
        partial: 'in-progress',
        complete: 'complete',
        cancelled: 'cancelled',
      };
      if (normalized[legacyStatus] !== mapping.status)
        throw new Refused(
          'provisional status differs from explicit mapping; no inferred ' +
            'completion or reset: ' +
            mapping.path +
            ' (' +
            legacyStatus +
            ' -> ' +
            mapping.status +
            ')',
        );
      const state: SliceExecution = {
        schemaVersion: 1,
        packetId: packet.packetId,
        sliceId: mapping.id,
        status: mapping.status,
        evidence: structuredClone(mapping.evidence),
        checks: structuredClone(mapping.checks),
        ...(mapping.review ? { review: structuredClone(mapping.review) } : {}),
        ...(mapping.result !== undefined ? { result: mapping.result } : {}),
      };
      validateExecution(state, packet.packetId, mapping.id);
      const sourceHashes = executionSources(root, state);
      Object.assign(inputs, sourceHashes);
      if (state.status === 'complete') state.sourceHashes = sourceHashes;
      const dependencies = mapping.dependencies.map((dependency) =>
        dependency.startsWith(`${packet.packetId}/`)
          ? dependency.slice(packet.packetId.length + 1)
          : dependency,
      );
      manifest.slices.push({ id: mapping.id, path: mapping.path, dependencies });
      const qualified = `${packet.packetId}/${mapping.id}`;
      batch.set(qualified, { packet, mapping, state });
      destinations.push(mapping.path);
      const hash = (manifest.migration!.sources[mapping.path] = inputs[mapping.path]!);
      const body = original.replace(/^execution-status:[^\r\n]*(?:\r?\n|$)/m, '');
      contents.set(
        mapping.path,
        body +
          (body.endsWith('\n') ? '' : '\n') +
          '\n' +
          executionBlock(state) +
          '\n\n' +
          migrationNote(mapping.path, hash, review.source, {
            legacySliceId: mapping.id,
            legacyExecutionStatus: legacyStatus,
            mappedStatus: mapping.status,
          }) +
          '\n',
      );
    }
    manifests.set(packet.packetId, manifest);
  }
  validateDestinations(destinations);
  const generated = new Set([
    ...destinations,
    ...options.packets.flatMap((packet) => (packet.plan ? [packet.plan] : [])),
  ]);
  for (const entry of batch.values())
    for (const source of Object.keys(executionSources(root, entry.state)))
      if (generated.has(source))
        throw new Refused(
          'migration proof must be a durable existing result/review record, ' +
            'not rewritten packet state: ' +
            source,
        );
  for (const manifest of manifests.values())
    for (const source of [...manifest.designs.map((source) => source.path), manifest.review.source])
      if (generated.has(source))
        throw new Refused(
          `design/review source cannot be rewritten by the same migration: ${source}`,
        );
  const graph = new Map<string, string[]>();
  for (const [qualified, entry] of batch) {
    const manifest = manifests.get(entry.packet.packetId)!,
      slice = manifest.slices.find((slice) => slice.id === entry.mapping.id)!;
    const edges = slice.dependencies.map((dependency) =>
      dependency.includes('/') ? dependency : `${entry.packet.packetId}/${dependency}`,
    );
    if (new Set(edges).size !== edges.length || edges.some((edge) => !batch.has(edge)))
      throw new Refused(`unknown or duplicate explicitly mapped batch prerequisite: ${qualified}`);
    if (
      ['in-progress', 'complete'].includes(entry.state.status) &&
      edges.some((edge) => batch.get(edge)!.state.status !== 'complete')
    )
      throw new Refused(`mapped execution contradicts incomplete prerequisites: ${qualified}`);
    graph.set(qualified, edges);
    for (const dependency of slice.dependencies.filter((dependency) => dependency.includes('/'))) {
      const prerequisite = batch.get(dependency)!;
      manifest.prerequisiteEvidence[dependency] = {
        path: prerequisite.mapping.path,
        sha256: digest(contents.get(prerequisite.mapping.path)!),
      };
    }
  }
  const visiting = new Set<string>(),
    seen = new Set<string>();
  const visit = (identity: string): void => {
    if (visiting.has(identity))
      throw new Refused(`execution dependency cycle across provisional packets: ${identity}`);
    if (seen.has(identity)) return;
    visiting.add(identity);
    for (const dependency of graph.get(identity)!) visit(dependency);
    visiting.delete(identity);
    seen.add(identity);
  };
  for (const identity of graph.keys()) visit(identity);
  for (const packet of options.packets) {
    const manifest = manifests.get(packet.packetId)!;
    validateManifest(root, packet.manifestFile, manifest);
    const original = originals.get(packet.macro)!;
    if (/<!--\s*stavel:(?:migration|generated execution-tracker)\b/.test(original))
      throw new Refused(
        `tracker is already migrated or has ambiguous owned content: ${packet.macro}`,
      );
    const record = resolveDocumentMetadata(original, packet.macro, options.documentation);
    const metadata =
        record.format === 'comment' ? /<!--\s*mdcomposer:meta\b[\s\S]*?-->/.exec(original) : null,
      prefixEnd = metadata
        ? metadata.index + metadata[0].length
        : (/^\uFEFF?---\r?\n[\s\S]*?\r?\n---/.exec(original)?.[0].length ?? 0);
    if (record.hasMetadata && !prefixEnd)
      throw new Refused('unsupported tracker header serialization');
    const prefix = original.slice(0, prefixEnd),
      snapshot = original.slice(prefixEnd).replace(/^execution-status:[^\r\n]*(?:\r?\n|$)/m, '');
    const states = manifest.slices.map(
      (slice) => batch.get(`${packet.packetId}/${slice.id}`)!.state,
    );
    contents.set(
      packet.macro,
      prefix +
        '\n\n' +
        trackerBlock(manifest, states) +
        '\n\n## Provisional tracker snapshot\n\nThe following original ' +
        'material is migration-time history, not the current execution ' +
        'status authority. Current status comes from the canonical slice ' +
        'blocks above.\n\n<details>\n<summary>Original provisional tracker ' +
        'context</summary>\n\n' +
        snapshot +
        '\n\n</details>\n\n' +
        migrationNote(packet.macro, inputs[packet.macro]!, manifest.review.source) +
        '\n',
    );
    sealDesignReview(root, manifest, contents);
    contents.set(packet.manifestFile, jsonText(manifest));
    inputs[packet.manifestFile] = null;
  }
  return mutationPlan({
    root,
    alignment: options.alignment,
    changes: [...contents].map(([path, content]) => ({
      path,
      content,
      reason:
        'explicit one-time provisional packet migration; preserve source ' +
        'identity, body and factual evidence',
    })),
    inputs,
    kind: 'agent-assisted',
    source: [...new Set(options.packets.map((packet) => packet.review.source))].join('; '),
  });
}
