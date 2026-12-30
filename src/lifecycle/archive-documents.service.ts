import fs from 'node:fs';
import path from 'node:path';

import { extractMarkdownLinks, headings } from '@worklogiq/mdcomposer';
import {
  resolveDocumentMetadata,
  documentText,
  requireAuthority,
} from '../markdown/document-metadata.service.js';
import { editDocumentMetadata } from '../markdown/metadata-edit.service.js';

import {
  Refused,
  contained,
  digest,
  fileBytes,
  repositoryFiles,
} from '../filesystem/filesystem.service.js';
import type { FrameworkConfig } from '../framework.types.js';
import { rewriteMarkdownLinks } from '../markdown/markdown.service.js';
import { rebaseMarkdownWorkReferences } from '../work/markdown-record.service.js';
import { transformOutsideEvidence } from './source-reference.service.js';
import { outsideCaptureIdentity } from '../work/archive-text.service.js';

export function packetFiles(root: string, home: string): string[] {
  const result: string[] = [];
  const visit = (directory: string): void => {
    for (const entry of fs
      .readdirSync(contained(root, directory), { withFileTypes: true })
      .sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
      const name = `${directory}/${entry.name}`;
      contained(root, name);
      if (entry.isDirectory()) visit(name);
      else if (entry.isFile()) result.push(name);
      else throw new Refused(`packet contains unsupported file type: ${name}`);
    }
  };
  visit(home);
  return result;
}

export function archivedMetadata(
  text: string,
  outcome?: string,
  docs?: FrameworkConfig['documentation'],
): string {
  const record = resolveDocumentMetadata(text, '', docs);
  requireAuthority(record);
  const original = record.data.state;
  if (typeof original !== 'string') return text;
  const state =
    outcome ?? (['complete', 'deprecated'].includes(original) ? original : 'deprecated');
  if (state === original) return text;
  // A matching Status line is a second live claim. Keep its exact wording as history.
  const offset = record.statusOffset;
  const historical =
    offset === undefined ? text : text.slice(0, offset) + 'Original ' + text.slice(offset);
  return editDocumentMetadata(historical, { state }, docs);
}

function historicalLinks(
  text: string,
  name: string,
  mapping: Record<string, string>,
): { content: string; historical: string[] } {
  const edits: Array<{ start: number; end: number; text: string }> = [],
    historical: string[] = [];
  for (const link of extractMarkdownLinks(text)) {
    if (link.unresolvedReference || /^(?:[a-z][a-z0-9+.-]*:|#|\/)/i.test(link.destination))
      continue;
    const split = link.destination.search(/[?#]/),
      rawPath = split < 0 ? link.destination : link.destination.slice(0, split),
      suffix = split < 0 ? '' : link.destination.slice(split);
    let resolved: string;
    try {
      resolved = path.posix.normalize(
        path.posix.join(path.posix.dirname(name), decodeURIComponent(rawPath)),
      );
    } catch {
      continue;
    }
    if (!mapping[resolved]) continue;
    const raw = text.slice(link.start, link.end),
      label = /^!?\[([^\]]+)\]/.exec(raw)?.[1] ?? path.posix.basename(resolved);
    if (link.kind === 'definition') {
      historical.push(
        '- [' +
          label +
          '](' +
          path.posix.relative(path.posix.dirname(name), mapping[resolved]) +
          suffix +
          ')',
      );
      edits.push({ start: link.start, end: link.end, text: '' });
    } else {
      historical.push(
        '- [' +
          label +
          '](' +
          path.posix.relative(path.posix.dirname(name), mapping[resolved]) +
          suffix +
          ')',
      );
      edits.push({
        start: link.start,
        end: link.end,
        text: `${label} (archived; see historical context)`,
      });
    }
  }
  // An outer link can include a linked image; retain the outer replacement only.
  const selected = edits.filter(
    (edit) =>
      !edits.some(
        (other) =>
          other !== edit &&
          other.start <= edit.start &&
          other.end >= edit.end &&
          (other.start !== edit.start || other.end !== edit.end),
      ),
  );
  let content = text;
  for (const edit of selected.sort((a, b) => b.start - a.start))
    content = content.slice(0, edit.start) + edit.text + content.slice(edit.end);
  return { content, historical: [...new Set(historical)] };
}

export function archiveReferenceChanges(
  root: string,
  home: string,
  archiveRoot: string,
  mapping: Record<string, string>,
  config: FrameworkConfig,
  inputs: Record<string, string | null>,
  excluded: Set<string> = new Set(),
): Array<{ path: string; content: string; reason: string }> {
  const changes: Array<{ path: string; content: string; reason: string }> = [];
  for (const name of repositoryFiles(root).filter(
    (name) => name.endsWith('.md') && !name.startsWith(`${home}/`) && !excluded.has(name),
  )) {
    const bytes = fileBytes(root, name)!;
    inputs[name] = digest(bytes);
    const original = bytes.toString('utf8');
    const text = rebaseMarkdownWorkReferences(original, mapping, name);
    if (name.startsWith(`${archiveRoot}/`)) {
      const content = transformOutsideEvidence(text, (outside) =>
        outsideCaptureIdentity(outside, (body) => rewriteMarkdownLinks(body, name, name, mapping)),
      );
      if (content !== original) documentText(bytes, name);
      if (content !== original)
        changes.push({
          path: name,
          content,
          reason: 'rebase historical links without changing their historical authority',
        });
      continue;
    }
    const heading = String(
      config.documentation?.archive?.historicalHeading ?? 'Historical context (archived)',
    );
    const sections = headings(text).filter((h) => h.depth <= 2);
    const matching = sections.filter(
      (h) => text.slice(h.start, h.end).trimEnd() === '## ' + heading,
    );
    if (matching.length > 1) throw new Refused('Ambiguous historical sections: ' + name);
    const split = matching[0]?.start ?? text.length;
    const end = sections.find((h) => h.start > split)?.start ?? text.length;
    const oldHistory = text.slice(split, end);
    // Preserve reference definitions across the two active spans and replace
    // the protected region in place after changing only managed destinations.
    const token = '<!-- stavel:archive-region -->';
    if (oldHistory && text.includes(token)) throw new Refused('Ambiguous history region: ' + name);
    const active = oldHistory ? text.slice(0, split) + token + '\n' + text.slice(end) : text;
    let historical: string[] = [];
    const updated = transformOutsideEvidence(active, (outside) =>
      outsideCaptureIdentity(outside, (body) => {
        const result = historicalLinks(body, name, mapping);
        historical.push(...result.historical);
        return result.content;
      }),
    );
    let history = oldHistory
      ? transformOutsideEvidence(oldHistory, (outside) =>
          outsideCaptureIdentity(outside, (body) =>
            rewriteMarkdownLinks(body, name, name, mapping),
          ),
        )
      : '';
    if (!historical.length && history === oldHistory && text === original) continue;
    if (historical.length) {
      const nl = text.match(/\r?\n/)?.[0] ?? '\n';
      const links = [...new Set(historical)].join(nl);
      const ending = end < text.length ? nl + nl : (text.match(/\r?\n$/)?.[0] ?? '');
      const prior = history || updated;
      const gap = prior.endsWith(nl + nl) ? '' : prior.endsWith(nl) ? nl : nl + nl;
      history += gap + (oldHistory ? '' : '## ' + heading + nl + nl) + links + ending;
    }
    const content = oldHistory ? updated.replace(token + '\n', () => history) : updated + history;
    if (content !== original) documentText(bytes, name);
    if (content !== original)
      changes.push({
        path: name,
        content,
        reason: 'keep archived evidence links under historical context',
      });
  }
  return changes;
}
