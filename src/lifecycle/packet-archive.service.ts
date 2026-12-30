import { planDigest } from '../planning/plan-digest.service.js';
import { guardOrdinaryMutation } from '../work/selection-guards.service.js';
import path from 'node:path';
import { documentText } from '../markdown/document-metadata.service.js';
import type { PacketArchiveOptions } from './lifecycle.types.js';

import { extractMarkdownLinks } from '@worklogiq/mdcomposer';

import { mutationPlan } from '../effects/effects.service.js';
import {
  Refused,
  digest,
  fileBytes,
  fileHash,
  relativeName,
} from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import { rewriteMarkdownLinks } from '../markdown/markdown.service.js';

import {
  archiveReferenceChanges,
  archivedMetadata,
  packetFiles,
} from './archive-documents.service.js';
import { archiveOwnerReferences } from './archive-owners.service.js';
import { renderArchiveReferences } from './archive-references.service.js';
import { requireFile } from './execution-evidence.service.js';
import { readExecutionPacket } from './packet-reading.service.js';
import { transformOutsideEvidence } from './source-reference.service.js';
import { rebaseMarkdownWorkReferences } from '../work/markdown-record.service.js';
import { archiveRetainedWorkLocations } from '../work/retained-locations.service.js';

export function planPacketArchive(options: PacketArchiveOptions): MigrationPlan {
  const packet = readExecutionPacket(options.root, options.manifestFile);
  guardOrdinaryMutation(packet.root, [{ path: options.manifestFile }]);
  const sourceReferences = [...packet.sourceReferences];
  if (!packet.closed)
    throw new Refused('archive requires every slice to be actually complete or cancelled');
  const home = path.posix.dirname(options.manifestFile);
  const archiveRoot = relativeName(
    String(options.config.documentation?.archive?.root ?? 'docs/internal/_archive'),
  );
  const docRoot = options.config.documentation?.roots?.[0] ?? 'docs/internal';
  const ownerRelative = packet.manifest.ownerPath.startsWith(`${docRoot}/`)
    ? packet.manifest.ownerPath.slice(docRoot.length + 1)
    : packet.manifest.ownerPath;
  const archiveHome = `${archiveRoot}/${ownerRelative}/execution/${packet.manifest.id}`;
  if (home === archiveHome || home.startsWith(`${archiveRoot}/`))
    throw new Refused('packet is already archived');
  const files = packetFiles(packet.root, home);
  const mapping = Object.fromEntries(
    files.map((name) => [name, archiveHome + name.slice(home.length)]),
  );
  const changes: Array<{ path: string; content: string | Buffer | null; reason: string }> = [];
  const contents = new Map<string, Buffer>();
  for (const name of files) {
    const bytes = fileBytes(packet.root, name)!;
    packet.inputs[name] = digest(bytes);
    if (!name.endsWith('.md')) {
      contents.set(name, bytes);
      continue;
    }
    const content = archivedPacketDocument(
      packet,
      name,
      bytes,
      mapping,
      options.config.documentation,
    );
    contents.set(name, Buffer.from(content));
  }
  const referenceChanges = archiveReferenceChanges(
    packet.root,
    home,
    archiveRoot,
    mapping,
    options.config,
    packet.inputs,
  );
  for (const change of referenceChanges) {
    contents.set(change.path, Buffer.from(change.content));
    packet.inputs[change.path] = requireFile(packet.root, change.path);
  }
  archiveOwnerReferences(
    packet.root,
    options.config,
    mapping,
    contents,
    packet.inputs,
    packet.manifest.id,
    options.sourceRoot,
    sourceReferences,
  );
  renderArchiveReferences(
    packet.root,
    options.manifestFile,
    packet,
    mapping,
    contents,
    packet.inputs,
    sourceReferences,
  );
  archiveRetainedWorkLocations(
    packet.root,
    options.config,
    mapping,
    contents,
    packet.inputs,
    packet.manifest.id,
  );
  for (const name of files) {
    const destination = mapping[name];
    if (fileHash(packet.root, destination) !== null)
      throw new Refused(`archive collision: ${destination}`);
    changes.push(
      {
        path: name,
        content: null,
        reason: 'archive closed packet as a unit; original evidence preserved',
      },
      {
        path: destination,
        content: contents.get(name)!,
        reason: 'mirror closed packet with stable identity and rebased links',
      },
    );
  }
  for (const [name, content] of contents)
    if (!mapping[name] && !content.equals(fileBytes(packet.root, name)!))
      changes.push({
        path: name,
        content,
        reason:
          'mechanically rebase supported historical references/proof pins; ' +
          'original references retained without new acceptance',
      });
  const plan = mutationPlan({
    root: packet.root,
    alignment: options.alignment,
    inputs: packet.inputs,
    ...(sourceReferences.length ? { sourceReferences } : {}),
    changes,
  });
  // A saved preview must replay the selected scope or API policy, even outside the CLI.
  const metadata = options.config.documentation?.metadata;
  if (packet.manifest.stories.length && metadata) {
    plan.decisions.archiveStoryMetadata = structuredClone(metadata);
    plan.id = planDigest(plan);
  }
  return plan;
}

export function archivedPacketDocument(
  packet: ReturnType<typeof readExecutionPacket>,
  name: string,
  bytes: Buffer,
  mapping: Record<string, string>,
  docs?: PacketArchiveOptions['config']['documentation'],
) {
  const original = documentText(bytes, name);
  const slice = packet.manifest.slices.find((slice) => slice.path === name);
  let state = slice ? packet.states.find((state) => state.sliceId === slice.id) : undefined;
  if (!state && packet.manifest.stories.includes(name)) {
    const linked = extractMarkdownLinks(original).flatMap((link) => {
      if (/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(link.destination)) return [];
      let resolved: string;
      try {
        resolved = path.posix.normalize(
          path.posix.join(
            path.posix.dirname(name),
            decodeURIComponent(link.destination.split(/[?#]/)[0]),
          ),
        );
      } catch {
        return [];
      }
      const slice = packet.manifest.slices.find((slice) => slice.path === resolved);
      return slice ? [slice.id] : [];
    });
    const ids = [...new Set(linked)];
    if (ids.length === 1) state = packet.states.find((state) => state.sliceId === ids[0]);
  }
  const outcome = state
    ? state.status === 'complete'
      ? 'complete'
      : 'deprecated'
    : name === packet.manifest.macro || name === packet.manifest.plan
      ? packet.states.every((state) => state.status === 'complete')
        ? 'complete'
        : 'deprecated'
      : undefined;
  const content = transformOutsideEvidence(original, (outside) =>
    archivedMetadata(
      rebaseMarkdownWorkReferences(
        rewriteMarkdownLinks(outside, name, mapping[name], mapping),
        mapping,
        name,
      ),
      outcome,
      docs,
    ),
  );
  return content;
}
