import fs from 'node:fs';
import path from 'node:path';

import { extractMarkdownLinks, parseMetadata } from '@worklogiq/mdcomposer';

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

export function archivedMetadata(text: string, outcome?: string): string {
  const original = parseMetadata(text).data.state;
  if (typeof original !== 'string') return text;
  const state =
    outcome ?? (['complete', 'deprecated'].includes(original) ? original : 'deprecated');
  const update = (body: string) =>
    body.replace(/^([ \t]*state:[ \t]*).*$/m, (_line, prefix: string) => `${prefix}${state}`);
  if (/<!--\s*mdcomposer:meta\b/.test(text))
    return text.replace(
      /(<!--\s*mdcomposer:meta\b)([\s\S]*?)(-->)/,
      (_block, start: string, body: string, end: string) => start + update(body) + end,
    );
  return text.replace(
    /^(\uFEFF?---\r?\n)([\s\S]*?)(\r?\n---)/,
    (_block, start: string, body: string, end: string) => start + update(body) + end,
  );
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
    const marker = new RegExp(
      `^## ${heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`,
      'm',
    ).exec(text);
    const split = marker?.index ?? -1,
      rest = split < 0 ? '' : text.slice(split + marker![0].length);
    const nextHeading = /^## /m.exec(rest),
      end =
        split < 0 ? -1 : nextHeading ? split + marker![0].length + nextHeading.index : text.length;
    const active = split < 0 ? text : text.slice(0, split) + text.slice(end),
      oldHistory = split < 0 ? '' : text.slice(split, end);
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
    if (historical.length)
      history = history
        ? `${history.trimEnd()}\n\n${historical.join('\n')}\n`
        : `## ${heading}\n\n${historical.join('\n')}\n`;
    const content = updated.trimEnd() + (history ? '\n\n' + history : '\n');
    if (content !== original)
      changes.push({
        path: name,
        content,
        reason: 'keep archived evidence links under historical context',
      });
  }
  return changes;
}
