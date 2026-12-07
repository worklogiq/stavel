import path from 'node:path';

import {
  Refused,
  digest,
  fileBytes,
  jsonText,
  repositoryFiles,
} from '../filesystem/filesystem.service.js';

import { executionSources } from './execution-evidence.service.js';
import { parseExecution, plain } from './execution-validation.service.js';
import type { ArchiveOrigin, ArchiveReferenceEvent, SourceReference } from './lifecycle.types.js';
import { readExecutionPacket } from './packet-reading.service.js';
import { executionBlock } from './packet-rendering.service.js';
import { evidenceLocator } from './source-reference.service.js';
import { manifestContent } from './packet-graph.service.js';

export function renderArchiveReferences(
  root: string,
  manifestFile: string | undefined,
  current: ReturnType<typeof readExecutionPacket> | undefined,
  mapping: Record<string, string>,
  contents: Map<string, Buffer>,
  inputs: Record<string, string | null>,
  sourceReferences: SourceReference[] = [],
  origin?: ArchiveOrigin,
): void {
  const selectedOrigin = origin ?? (current ? { packetId: current.manifest.id } : undefined);
  if (!selectedOrigin)
    throw new Refused(
      'archive reference rendering requires an actual packet or qualified work origin',
    );
  const records = new Map<string, ReturnType<typeof readExecutionPacket>>([
    ...(manifestFile && current ? [[manifestFile, current] as const] : []),
  ]);
  for (const name of repositoryFiles(root).filter(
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
    if (
      !plain(value) ||
      (!('slices' in value) && !(value.schemaVersion === 2 && typeof value.plan === 'string')) ||
      !('prerequisiteEvidence' in value)
    ) {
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
  for (const record of records.values()) {
    if (
      !manifestFile &&
      [
        record.manifest.macro,
        record.manifest.plan,
        ...record.manifest.stories,
        ...record.manifest.slices.map((slice) => slice.path),
      ].some((name) => name && mapping[name])
    )
      throw new Refused(
        'standalone archive would split packet authority; use packet archive for its delivery documents',
      );
    Object.assign(inputs, record.inputs);
    sourceReferences.push(...record.sourceReferences);
  }
  const originalBytes = new Map<string, Buffer>(),
    nodes = new Map<string, { dependencies: string[]; render: () => Buffer }>();
  const original = (name: string) => {
    if (!originalBytes.has(name)) originalBytes.set(name, fileBytes(root, name)!);
    return originalBytes.get(name)!;
  };
  const hashAfter = (name: string): string => digest(contents.get(name) ?? original(name));
  const rebase = (name: string) => mapping[name] ?? name;
  const rebaseEvidence = (name: string) => {
    const locator = evidenceLocator(name);
    return rebase(locator.path) + (locator.section ? `#stavel-evidence=${locator.section}` : '');
  };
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
              ...selectedOrigin,
              changes: [],
            };
          const proofName = (source: string) =>
            next.sourceReferences?.[source]?.kind === 'git'
              ? source
              : next.schemaVersion === 2
                ? rebaseEvidence(source)
                : rebase(source);
          next.evidence = next.evidence.map(proofName);
          next.checks.forEach((check) => {
            if (check.state === 'passed') check.evidence = proofName(check.evidence);
          });
          if (next.review?.state === 'passed') next.review.source = proofName(next.review.source);
          if (next.sourceHashes)
            next.sourceHashes = Object.fromEntries(
              Object.entries(next.sourceHashes).map(([source, hash]) => {
                if (next.schemaVersion === 2) {
                  const after = proofName(source);
                  if (after !== source)
                    event.changes.push({
                      from: { path: source, sha256: hash },
                      to: { path: after, sha256: hash },
                    });
                  return [after, hash];
                }
                const after = reference(event, source, hash);
                return [after.path, after.sha256];
              }),
            );
          if (next.sourceReferences)
            next.sourceReferences = Object.fromEntries(
              Object.entries(next.sourceReferences).map(([source, pinned]) => {
                const after = proofName(source);
                return [
                  after,
                  pinned.kind === 'git' ? pinned : { ...pinned, path: evidenceLocator(after).path },
                ];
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
        ...record.manifest.designs
          .filter((source) => !source.reference)
          .map((source) => source.path),
        ...(record.manifest.review.sha256 && !record.manifest.review.reference
          ? [record.manifest.review.source]
          : []),
        ...Object.values(record.manifest.prerequisiteEvidence).map((source) => source.path),
      ],
      render: () => {
        const manifest = structuredClone(record.manifest),
          event: ArchiveReferenceEvent = {
            kind: 'archive-reference-rebase',
            ...selectedOrigin,
            changes: [],
          };
        manifest.designs.forEach((source) => {
          if (source.reference) {
            if (source.reference.kind !== 'git') {
              const after = rebase(source.path);
              if (after !== source.path)
                event.changes.push({
                  from: { path: source.path, sha256: source.sha256 },
                  to: { path: after, sha256: source.sha256 },
                });
              source.path = after;
              source.reference.path = after;
            }
            return;
          }
          const after = reference(event, source.path, source.sha256);
          source.path = after.path;
          source.sha256 = after.sha256;
        });
        if (manifest.review.sha256) {
          if (manifest.review.reference) {
            if (manifest.review.reference.kind !== 'git') {
              const after = rebaseEvidence(manifest.review.source);
              if (after !== manifest.review.source)
                event.changes.push({
                  from: { path: manifest.review.source, sha256: manifest.review.sha256 },
                  to: { path: after, sha256: manifest.review.sha256 },
                });
              manifest.review.source = after;
              manifest.review.reference.path = evidenceLocator(after).path;
            }
          } else {
            const after = reference(event, manifest.review.source, manifest.review.sha256);
            manifest.review.source = after.path;
            manifest.review.sha256 = after.sha256;
          }
        }
        Object.entries(manifest.prerequisiteEvidence).forEach(([identity, source]) => {
          const [packetId, sliceId] = identity.split('/');
          const after =
            source.scope === 'execution-state'
              ? {
                  path: rebase(source.path),
                  sha256: digest(
                    jsonText(
                      parseExecution(
                        (contents.get(source.path) ?? original(source.path)).toString('utf8'),
                        packetId!,
                        sliceId!,
                      ),
                    ),
                  ),
                }
              : reference(event, source.path, source.sha256);
          if (
            source.scope === 'execution-state' &&
            (after.path !== source.path || after.sha256 !== source.sha256)
          )
            event.changes.push({ from: { path: source.path, sha256: source.sha256 }, to: after });
          source.path = after.path;
          source.sha256 = after.sha256;
        });
        if (manifestFile && filename === manifestFile) {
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
        return Buffer.from(manifestContent(manifest));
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
