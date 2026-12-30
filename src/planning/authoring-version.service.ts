import { validateProfile } from '../configuration/configuration-schema.service.js';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { readExecutionPacket } from '../lifecycle/packet-reading.service.js';
import { archivedPacketDocument } from '../lifecycle/packet-archive.service.js';
import { packetFiles } from '../lifecycle/archive-documents.service.js';
import { digest } from '../filesystem/filesystem.service.js';
import { parseMetadata } from '@worklogiq/mdcomposer';
import { fileBytes, Refused } from '../filesystem/filesystem.service.js';
import type { FrameworkConfig, MigrationPlan, PlanOperation } from '../framework.types.js';
import { retiredStory } from '../configuration/retired-story.service.js';

const manifest = /(?:^|\/)packet\.manifest\.json$/i;
const markdown = /\.(?:md|markdown)$/i;
const content = (op: PlanOperation) => (op.content ? Buffer.from(op.content, 'base64') : null);
function story(bytes: Buffer | null) {
  if (!bytes) return false;
  const text = bytes.toString('utf8');
  return /\bstory\b/i.test(text) && parseMetadata(text).data.kind === 'story';
}
export function pendingStory(op: PlanOperation) {
  return (
    (markdown.test(op.path) && story(content(op))) ||
    (manifest.test(op.path) &&
      !!content(op) &&
      !!JSON.parse(content(op)!.toString()).stories?.length)
  );
}

function archivedMembers(plan: MigrationPlan) {
  const expected = new Map<string, Buffer>();
  for (const op of plan.operations) {
    if (!manifest.test(op.path) || op.kind === 'delete') continue;
    const next = JSON.parse(content(op)!.toString());
    if (!next?.stories?.length) continue;
    const existing = fileBytes(plan.root, op.path);
    if (existing && isDeepStrictEqual(JSON.parse(existing.toString()).stories, next.stories))
      continue;
    const home = next.archive?.sourceHome,
      original = home + '/packet.manifest.json';
    if (
      typeof home !== 'string' ||
      !plan.operations.some((p) => p.kind === 'delete' && p.path === original)
    )
      throw new Refused(retiredStory);
    const packet = readExecutionPacket(plan.root, original);
    const target = path.posix.dirname(op.path);
    const mapping = Object.fromEntries(
      packetFiles(plan.root, home).map((n) => [n, target + n.slice(home.length)]),
    );
    if (
      !packet.closed ||
      packet.manifest.id !== next.id ||
      !isDeepStrictEqual(
        packet.manifest.stories.map((n) => mapping[n]),
        next.stories,
      )
    )
      throw new Refused(retiredStory);
    const metadata = plan.decisions.archiveStoryMetadata as NonNullable<
      FrameworkConfig['documentation']
    >['metadata'];
    const docs = validateProfile(
      { schemaVersion: 1, documentation: { metadata } },
      'archive story policy',
      true,
    ).documentation;
    for (const name of packet.manifest.stories) {
      const bytes = fileBytes(plan.root, name)!;
      if (
        !plan.operations.some(
          (p) => p.kind === 'delete' && p.path === name && p.beforeHash === digest(bytes),
        ) ||
        !plan.operations.some((p) => p.kind === 'create' && p.path === mapping[name])
      )
        throw new Refused(retiredStory);
      expected.set(
        mapping[name],
        Buffer.from(archivedPacketDocument(packet, name, bytes, mapping, docs)),
      );
    }
  }
  return expected;
}

// Only fresh apply passes through here. Exact interrupted journals keep their original contract.
export function guardFreshAuthoring(plan: MigrationPlan) {
  const archived = archivedMembers(plan);
  for (const op of plan.operations) {
    if (op.kind === 'delete') continue;
    if (
      plan.authoringVersion !== 2 &&
      (op.kind === 'create' || op.kind === 'move') &&
      (markdown.test(op.path) || manifest.test(op.path))
    )
      throw new Refused(
        'Unclassified authoring preview. Regenerate with the current writer. ' + retiredStory,
      );
    const archivedBytes = archived.get(op.path);
    if (archivedBytes) {
      if (!archivedBytes.equals(content(op)!)) throw new Refused(retiredStory);
      continue;
    }
    if (!markdown.test(op.path)) continue;
    const prior = op.kind === 'create' ? null : fileBytes(plan.root, op.from ?? op.path);
    if ((story(content(op)) || story(prior)) && !prior?.equals(content(op)!))
      throw new Refused(retiredStory);
  }
}
