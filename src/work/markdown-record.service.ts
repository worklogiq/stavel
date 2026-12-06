import path from 'node:path';
import { Refused, relativeName } from '../filesystem/filesystem.service.js';
import { identity, plain, text } from './work.schema.js';
import type { MarkdownWorkRecord, ParsedMarkdownWork } from './markdown.types.js';

function outsideFences(content: string): string {
  let fence: string | undefined;
  return content.replace(/^.*(?:\r?\n|$)/gm, (line) => {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})/);
    const hidden = !!fence || !!marker;
    if (marker && !fence) fence = marker[1];
    else if (marker && fence && marker[1]![0] === fence[0] && marker[1]!.length >= fence.length)
      fence = undefined;
    return hidden ? line.replace(/[^\r\n]/g, ' ') : line;
  });
}

export function parseMarkdownWork(content: string, name: string): ParsedMarkdownWork | undefined {
  const visible = outsideFences(content);
  const open = [...visible.matchAll(/^<!-- stavel:work(?:[^\r\n]*)-->\r?$/gm)];
  const close = [...visible.matchAll(/^<!-- \/stavel:work -->\r?$/gm)];
  if (!open.length && !close.length) return;
  if (
    open.length !== 1 ||
    close.length !== 1 ||
    open[0]![0].trim() !== '<!-- stavel:work v1 -->' ||
    close[0]!.index! <= open[0]!.index!
  )
    throw new Refused(`${name}: require one supported, balanced stavel:work v1 section`);
  const start = open[0]!.index!,
    end = close[0]!.index! + close[0]![0].length;
  const body = content.slice(start + open[0]![0].length, close[0]!.index).trim();
  const lines = body.split(/\r?\n/);
  if (lines[0] !== '| Field | Value |' || lines[1] !== '| --- | --- |')
    throw new Refused(`${name}: native work requires its versioned Field/Value table`);
  const value: Record<string, unknown> = {};
  for (const line of lines.slice(2)) {
    const row = line.match(/^\| ([A-Za-z][A-Za-z0-9]*) \| `(.+)` \|$/);
    if (
      !row ||
      Object.hasOwn(value, row[1]!) ||
      ['constructor', 'prototype', '__proto__'].includes(row[1]!)
    )
      throw new Refused(`${name}: invalid or duplicate native work field`);
    try {
      value[row[1]!] = JSON.parse(row[2]!);
    } catch {
      throw new Refused(`${name}: invalid typed value for ${row[1]}`);
    }
  }
  validateMarkdownRecord(value, name);
  return { value, start, end };
}

export function validateMarkdownRecord(
  value: unknown,
  name: string,
): asserts value is MarkdownWorkRecord {
  if (!plain(value)) throw new Refused(`${name}: native work must be a record`);
  identity(value.id, `${name} id`);
  identity(value.ownerId, `${name} ownerId`);
  text(value.title, `${name} title`);
  if (
    !['capture', 'initiative'].includes(String(value.recordType)) ||
    !Array.isArray(value.history)
  )
    throw new Refused(`${name}: invalid native work role/history`);
  for (const field of ['packetFile', 'sourceIdea', 'tracker'])
    if (value[field] !== undefined) relativeName(value[field] as string);
  if (value.sectionLocations !== undefined) {
    if (!plain(value.sectionLocations))
      throw new Refused(`${name}: invalid historical section location mappings`);
    for (const [from, to] of Object.entries(value.sectionLocations)) {
      relativeName(from);
      relativeName(to as string);
    }
  }
  if (value.packetFile && value.recordType !== 'initiative')
    throw new Refused(`${name}: delivery packet must belong to an initiative record`);
  if (
    value.packetFile &&
    ['status', 'phase', 'implementationStatus', 'completedSlices', 'totalSlices', 'tracker'].some(
      (key) => key in value,
    )
  )
    throw new Refused(
      `${name}: packet progress belongs to slices; remove duplicate lifecycle fields`,
    );
}

const cell = (value: unknown): string =>
  JSON.stringify(value).replace(
    /[|<>`]/g,
    (character) => `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );

export function replaceMarkdownWork(
  content: string,
  value: MarkdownWorkRecord,
  name: string,
): string {
  validateMarkdownRecord(value, name);
  const current = parseMarkdownWork(content, name);
  const rows = Object.entries(value)
    .filter(([, item]) => item !== undefined)
    .map(([key, item]) => `| ${key} | \`${cell(item)}\` |`)
    .join('\n');
  const block = `<!-- stavel:work v1 -->\n| Field | Value |\n| --- | --- |\n${rows}\n<!-- /stavel:work -->`;
  return current
    ? content.slice(0, current.start) + block + content.slice(current.end)
    : `${content.trimEnd()}\n\n${block}\n`;
}

export function removeMarkdownWork(content: string, name: string): string {
  const current = parseMarkdownWork(content, name);
  return current
    ? (content.slice(0, current.start) + content.slice(current.end)).trimEnd() + '\n'
    : content;
}

export function rebaseMarkdownWorkReferences(
  content: string,
  mapping: Record<string, string>,
  name: string,
): string {
  const parsed = parseMarkdownWork(content, name);
  if (!parsed) return content;
  const value = structuredClone(parsed.value);
  for (const field of ['packetFile', 'sourceIdea', 'tracker'])
    if (typeof value[field] === 'string' && mapping[value[field]])
      value[field] = mapping[value[field]];
  if (Array.isArray(value.closureReferences))
    value.closureReferences = value.closureReferences.map((reference: unknown) =>
      plain(reference) &&
      reference.kind === 'section' &&
      typeof reference.path === 'string' &&
      mapping[reference.path]
        ? { ...reference, path: mapping[reference.path] }
        : reference,
    );
  const locations = { ...((value.sectionLocations as Record<string, string> | undefined) ?? {}) };
  const sectionPaths = new Set<string>();
  const collect = (references: unknown): void => {
    if (!Array.isArray(references)) return;
    for (const reference of references)
      if (plain(reference) && reference.kind === 'section' && typeof reference.path === 'string')
        sectionPaths.add(reference.path);
  };
  collect(parsed.value.closureReferences);
  collect(parsed.value.previousClosureReferences);
  for (const event of parsed.value.history) if (plain(event)) collect(event.closureReferences);
  for (const [from, to] of Object.entries(locations))
    if (mapping[to]) locations[from] = mapping[to]!;
  for (const [from, to] of Object.entries(mapping))
    if (from !== to && sectionPaths.has(from)) locations[from] = to;
  if (Object.keys(locations).length) value.sectionLocations = locations;
  return replaceMarkdownWork(content, value, name);
}

export const localReference = (source: string, target: string): string =>
  path.posix.relative(path.posix.dirname(source), target);
