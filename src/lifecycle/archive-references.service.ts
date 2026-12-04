import path from 'node:path';

import {
  Refused,
  digest,
  fileBytes,
  jsonText,
  walkFiles,
} from '../filesystem/filesystem.service.js';

import { executionSources } from './execution-evidence.service.js';
import { plain } from './execution-validation.service.js';
import type { ArchiveReferenceEvent } from './lifecycle.types.js';
import { readExecutionPacket } from './packet-reading.service.js';
import { executionBlock } from './packet-rendering.service.js';

export function renderArchiveReferences(
  root: string,
  manifestFile: string,
  current: ReturnType<typeof readExecutionPacket>,
  mapping: Record<string, string>,
  contents: Map<string, Buffer>,
  inputs: Record<string, string | null>,
): void {
  const records = new Map<string, ReturnType<typeof readExecutionPacket>>([
    [manifestFile, current],
  ]);
  for (const name of walkFiles(root).filter(
    (name) => path.posix.basename(name) === 'packet.manifest.json' && name !== manifestFile,
  )) {
    const bytes = fileBytes(root, name)!;
    let value: unknown;
    try {
      value = JSON.parse(bytes.toString('utf8'));
    } catch {
      if (Object.keys(mapping).some((source) => bytes.toString('utf8').includes(source)))
        throw new Refused(`unsupported dependent manifest references this packet: ${name}`);
      continue;
    }
    if (!plain(value) || !('slices' in value) || !('prerequisiteEvidence' in value)) {
      if (Object.keys(mapping).some((source) => bytes.toString('utf8').includes(source)))
        throw new Refused(`unsupported dependent manifest references this packet: ${name}`);
      continue;
    }
    try {
      records.set(name, readExecutionPacket(root, name));
    } catch (error) {
      throw new Refused(
        'cannot safely refresh dependent packet ' +
          name +
          '; resolve its unsupported/stale evidence first: ' +
          (error as Error).message,
      );
    }
  }
  for (const record of records.values()) Object.assign(inputs, record.inputs);
  const originalBytes = new Map<string, Buffer>(),
    nodes = new Map<string, { dependencies: string[]; render: () => Buffer }>();
  const original = (name: string) => {
    if (!originalBytes.has(name)) originalBytes.set(name, fileBytes(root, name)!);
    return originalBytes.get(name)!;
  };
  const hashAfter = (name: string): string => digest(contents.get(name) ?? original(name));
  const rebase = (name: string) => mapping[name] ?? name;
  const reference = (
    event: ArchiveReferenceEvent,
    name: string,
    beforeHash: string,
  ): { path: string; sha256: string } => {
    const after = { path: rebase(name), sha256: hashAfter(name) };
    if (after.path !== name || after.sha256 !== beforeHash)
      event.changes.push({ from: { path: name, sha256: beforeHash }, to: after });
    return after;
  };
  for (const [filename, record] of records) {
    for (const state of record.states) {
      const name = record.manifest.slices.find((slice) => slice.id === state.sliceId)!.path;
      nodes.set(name, {
        dependencies: Object.keys(executionSources(root, state)),
        render: () => {
          const next = structuredClone(state),
            event: ArchiveReferenceEvent = {
              kind: 'archive-reference-rebase',
              packetId: current.manifest.id,
              changes: [],
            };
          next.evidence = next.evidence.map(rebase);
          next.checks.forEach((check) => {
            check.evidence = rebase(check.evidence);
          });
          if (next.review) next.review.source = rebase(next.review.source);
          if (next.sourceHashes)
            next.sourceHashes = Object.fromEntries(
              Object.entries(next.sourceHashes).map(([source, hash]) => {
                const after = reference(event, source, hash);
                return [after.path, after.sha256];
              }),
            );
          if (event.changes.length)
            next.referenceHistory = [...(next.referenceHistory ?? []), event];
          const base = contents.get(name) ?? original(name);
          return jsonText(next) === jsonText(state)
            ? base
            : Buffer.from(
                base
                  .toString('utf8')
                  .replace(/<!-- stavel:execution\s*\n[\s\S]*?\n-->/, executionBlock(next)),
              );
        },
      });
    }
    nodes.set(filename, {
      dependencies: [
        ...record.manifest.designs.map((source) => source.path),
        ...(record.manifest.review.sha256 ? [record.manifest.review.source] : []),
        ...Object.values(record.manifest.prerequisiteEvidence).map((source) => source.path),
      ],
      render: () => {
        const manifest = structuredClone(record.manifest),
          event: ArchiveReferenceEvent = {
            kind: 'archive-reference-rebase',
            packetId: current.manifest.id,
            changes: [],
          };
        manifest.designs.forEach((source) => {
          const after = reference(event, source.path, source.sha256);
          source.path = after.path;
          source.sha256 = after.sha256;
        });
        if (manifest.review.sha256) {
          const after = reference(event, manifest.review.source, manifest.review.sha256);
          manifest.review.source = after.path;
          manifest.review.sha256 = after.sha256;
        }
        Object.values(manifest.prerequisiteEvidence).forEach((source) => {
          const after = reference(event, source.path, source.sha256);
          source.path = after.path;
          source.sha256 = after.sha256;
        });
        if (filename === manifestFile) {
          manifest.archive = {
            sourceHome: path.posix.dirname(manifestFile),
            sourceHashes: { ...inputs },
          };
          manifest.slices.forEach((slice) => {
            slice.path = rebase(slice.path);
          });
          manifest.macro = rebase(manifest.macro);
          if (manifest.plan) manifest.plan = rebase(manifest.plan);
          manifest.stories = manifest.stories.map(rebase);
        }
        if (event.changes.length)
          manifest.referenceHistory = [...(manifest.referenceHistory ?? []), event];
        if (filename !== manifestFile && !event.changes.length)
          return contents.get(filename) ?? original(filename);
        return Buffer.from(jsonText(manifest));
      },
    });
  }
  const visiting = new Set<string>(),
    done = new Set<string>();
  const visit = (name: string): void => {
    if (visiting.has(name))
      throw new Refused(
        'archive evidence-hash cycle cannot be safely refreshed; prepare ' +
          'an explicit independent proof/batch before archival: ' +
          name,
      );
    if (done.has(name) || !nodes.has(name)) return;
    visiting.add(name);
    const node = nodes.get(name)!;
    for (const dependency of node.dependencies) visit(dependency);
    const bytes = node.render();
    if (mapping[name] || !bytes.equals(original(name))) contents.set(name, bytes);
    visiting.delete(name);
    done.add(name);
  };
  for (const name of nodes.keys()) visit(name);
}
