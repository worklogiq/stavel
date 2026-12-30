import {
  requireAuthority,
  resolveDocumentMetadata,
} from '../markdown/document-metadata.service.js';
import fs from 'node:fs';
import path from 'node:path';

import { extractMarkdownLinks } from '@worklogiq/mdcomposer';

import {
  Refused,
  contained,
  digest,
  fileBytes,
  jsonText,
} from '../filesystem/filesystem.service.js';
import type { NamingConvention } from '../framework.types.js';
import { headingSlugs } from '../markdown/markdown.service.js';
import { documentFilename } from '../naming/naming.service.js';

import type { PacketManifest, SliceExecution } from './lifecycle.types.js';

export const packetFilename = (id: string, kind: string, naming: NamingConvention): string =>
  documentFilename(naming.shape === 'plain' ? `${id}-${kind}` : id, kind, naming);

export const executionBlock = (value: SliceExecution): string =>
  `<!-- stavel:execution\n${jsonText(value).trim()}\n-->`;

export function document(title: string, kind: string, body: string, owner: string): string {
  const result =
    '# ' +
    title +
    '\n\n<!-- mdcomposer:meta\ntitle: ' +
    JSON.stringify(title) +
    '\nkind: ' +
    kind +
    '\nstate: draft\naudience: internal\nowner: ' +
    JSON.stringify(owner) +
    '\nupdated: ' +
    new Date().toISOString().slice(0, 10) +
    '\n-->\n\n' +
    body +
    '\n';
  const parsed = resolveDocumentMetadata(result, '');
  requireAuthority(parsed);
  if (
    parsed.data.kind !== kind ||
    parsed.data.title !== title ||
    parsed.data.owner !== owner ||
    parsed.data.state !== 'draft'
  )
    throw new Refused('Packet metadata did not round-trip');
  return result;
}

export function trackerBlock(manifest: PacketManifest, states: SliceExecution[]): string {
  return (
    '<!-- stavel:generated execution-tracker -->\nDerived from ' +
    'canonical slice execution blocks.\n\n| Slice | Status |\n| --- | --- ' +
    '|\n' +
    manifest.slices
      .map(
        (slice) =>
          '| [' +
          slice.id +
          '](' +
          path.posix.relative(path.posix.dirname(manifest.macro), slice.path) +
          ') | ' +
          states.find((state) => state.sliceId === slice.id)!.status +
          ' |',
      )
      .join('\n') +
    '\n<!-- /stavel:generated execution-tracker -->'
  );
}

export function refreshTracker(
  original: string,
  manifest: PacketManifest,
  states: SliceExecution[],
  owner: string,
): string {
  const begin = '<!-- stavel:generated execution-tracker -->',
    end = '<!-- /stavel:generated execution-tracker -->';
  if (!original.includes(begin) && !original.includes(end))
    return document(manifest.id, 'macro-execution', trackerBlock(manifest, states), owner);
  if (
    original.split(begin).length !== 2 ||
    original.split(end).length !== 2 ||
    original.indexOf(end) < original.indexOf(begin)
  )
    throw new Refused('ambiguous generated execution tracker block');
  return (
    original.slice(0, original.indexOf(begin)) +
    trackerBlock(manifest, states) +
    original.slice(original.indexOf(end) + end.length)
  );
}

export function validatePacketLinks(
  root: string,
  changes: Array<{ path: string; content: string }>,
  inputs: Record<string, string | null>,
): void {
  const planned = new Map(changes.map((change) => [change.path, change.content]));
  for (const change of changes.filter((change) => change.path.endsWith('.md')))
    for (const link of extractMarkdownLinks(change.content)) {
      if (link.unresolvedReference)
        throw new Refused(
          'packet output has unresolved Markdown reference: ' +
            change.path +
            ': ' +
            link.unresolvedReference,
        );
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(link.destination)) continue;
      const boundary = link.destination.search(/[?#]/),
        raw = boundary < 0 ? link.destination : link.destination.slice(0, boundary),
        suffix = boundary < 0 ? '' : link.destination.slice(boundary);
      let decoded: string;
      try {
        decoded = decodeURIComponent(raw);
      } catch {
        throw new Refused(`invalid encoded packet link: ${link.destination}`);
      }
      const target = !decoded
        ? change.path
        : decoded.startsWith('/')
          ? path.posix.normalize(decoded.slice(1))
          : path.posix.normalize(path.posix.join(path.posix.dirname(change.path), decoded));
      const absolute = contained(root, target);
      if (!planned.has(target) && fs.existsSync(absolute) && fs.statSync(absolute).isDirectory())
        continue;
      const bytes = fileBytes(root, target),
        text = planned.get(target) ?? bytes?.toString('utf8');
      if (text === undefined)
        throw new Refused(
          `packet output has missing local link: ${change.path}: ${link.destination}`,
        );
      const current = bytes === null ? null : digest(bytes);
      if (target in inputs && inputs[target] !== current)
        throw new Refused(`packet link source changed during rendering: ${target}`);
      inputs[target] = current;
      const fragment = suffix.match(/#(.*)$/)?.[1];
      if (
        fragment &&
        target.endsWith('.md') &&
        !headingSlugs(text).has(decodeURIComponent(fragment))
      )
        throw new Refused(
          `packet output has missing heading fragment: ${change.path}: ${link.destination}`,
        );
    }
}

export function migrationNote(
  sourcePath: string,
  sourceSha256: string,
  source: string,
  extra: Record<string, unknown> = {},
): string {
  return (
    '<!-- stavel:migration\n' +
    jsonText({
      schemaVersion: 1,
      from: 'provisional-execution-fields',
      sourcePath,
      sourceSha256,
      source,
      ...extra,
    }).trim() +
    '\n-->'
  );
}
