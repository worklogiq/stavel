import { parseMetadata } from '@worklogiq/mdcomposer';
import { isDeepStrictEqual } from 'node:util';
import { Refused } from '../filesystem/filesystem.service.js';
import { requireAuthority, resolveDocumentMetadata } from './document-metadata.service.js';

type Documentation = Parameters<typeof resolveDocumentMetadata>[2];

function encoded(key: string, value: unknown, quote = '') {
  if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(key) || key === 'constructor' || key === 'prototype')
    throw new Refused('Unsupported nested or unsafe metadata field: ' + key);
  if (typeof value === 'string' && !/[\r\n]/.test(value)) {
    if (quote === "'") return "'" + value.replaceAll("'", "''") + "'";
    if (!quote && ['state', 'audience', 'kind', 'updated'].includes(key) && /^[\w.-]+$/.test(value))
      return value;
  }
  const result = JSON.stringify(value);
  if (!result || result.includes('-->')) throw new Refused('Unsafe metadata content for ' + key);
  return result;
}

// mdcomposer exposes parsed values, not a general preserving YAML serializer.
// Change only a verified top-level scalar or a simple external-reference list.
// Refuse anything that would require reconstructing source syntax.
function replaceField(
  body: string,
  key: string,
  value: unknown,
  current: Record<string, unknown>,
  newline: string,
  render: boolean,
) {
  const replacement = encoded(key, value);
  if (!Object.hasOwn(current, key)) return body + key + ': ' + replacement + newline;
  if (!render && isDeepStrictEqual(current[key], value)) return body;
  const lines = [...body.matchAll(new RegExp('^' + key + ':[ \\t]*', 'gm'))];
  const unsupported = () =>
    new Refused('Unsupported preserving metadata edit for ' + key + '. Read only.');
  if (lines.length !== 1) throw unsupported();
  const start = lines[0].index! + lines[0][0].length;
  const lineEnd = body.indexOf('\n', start);
  if (lineEnd < 0) throw unsupported();
  const rest = body.slice(start, lineEnd).replace(/\r$/, '');
  if (!rest && Array.isArray(current[key]) && Array.isArray(value)) {
    const block = body.slice(lineEnd + 1).match(/^(?:[ \t]+[^\r\n]+\r?\n)+/)?.[0];
    if (!block || /(?:^|\s)[#|>&*!]/m.test(block)) throw unsupported();
    return (
      body.slice(0, start) +
      ' ' +
      replacement +
      body.slice(start, lineEnd + 1) +
      body.slice(lineEnd + 1 + block.length)
    );
  }
  const quote = rest[0] === "'" || rest[0] === '"' ? rest[0] : '';
  if (!quote && /^[|>&*!]/.test(rest)) throw unsupported();
  const suffix = rest.match(/[ \t]+#.*$/)?.[0] ?? rest.match(/[ \t]*$/)![0];
  const span = rest.slice(0, rest.length - suffix.length);
  if (quote && !span.endsWith(quote)) throw unsupported();
  const next = body.slice(lineEnd + 1).match(/^[ \t]+\S.*$/m);
  if (next?.index === 0 && !next[0].trim().startsWith('#')) throw unsupported();
  return (
    body.slice(0, start) +
    encoded(key, value, render ? '' : quote) +
    body.slice(start + span.length)
  );
}

export function editDocumentMetadata(
  text: string,
  changes: Record<string, unknown>,
  documentation?: Documentation,
  mode: 'amend' | 'convert' | 'render' = 'amend',
) {
  const before = resolveDocumentMetadata(text, '', documentation);
  if (before.issues.length || mode === 'amend') requireAuthority(before);
  const bom = text.startsWith('\uFEFF') ? '\uFEFF' : '';
  const source = text.slice(bom.length);
  const newline = source.match(/\r?\n/)?.[0] ?? '\n';
  let prefix: string, body: string, suffix: string;
  if (before.format === 'comment' || before.format === 'frontmatter') {
    const front = before.format === 'frontmatter';
    const match = front
      ? /^(---\r?\n)([\s\S]*?)^---[ \t]*(?=\r?$)/m.exec(source)
      : /^(<!-- mdcomposer:meta\r?\n)([\s\S]*?)^-->[ \t]*(?=\r?$)/m.exec(source);
    if (!match || (!front && source.split('<!-- mdcomposer:meta').length !== 2))
      throw new Refused('Unsupported metadata serialization. Need exactly one standalone header.');
    prefix = source.slice(0, match.index) + match[1];
    body = match[2];
    suffix = source.slice(prefix.length + body.length);
    if (!isDeepStrictEqual(parseMetadata(match[0]).data, before.raw))
      throw new Refused('Metadata region does not match mdcomposer. Read only.');
  } else {
    if (mode === 'amend' || before.hasMetadata || /<!--\s*mdcomposer:meta/.test(source))
      throw new Refused(
        'Unsupported metadata serialization. Legacy or ambiguous content is read only.',
      );
    prefix = '<!-- mdcomposer:meta' + newline;
    body = '';
    suffix = '-->' + newline + newline + source;
  }
  for (const [key, value] of Object.entries(changes))
    body = replaceField(body, key, value, before.raw, newline, mode === 'render');
  const result = bom + prefix + body + suffix;
  const after = resolveDocumentMetadata(result, '', documentation);
  requireAuthority(after);
  if (!isDeepStrictEqual(after.raw, { ...before.raw, ...changes }))
    throw new Refused('Metadata cannot be changed without affecting other fields. Read only.');
  return result;
}
