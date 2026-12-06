import path from 'node:path';
import { extractMarkdownLinks } from '@worklogiq/mdcomposer';
import { rewriteMarkdownLinks } from '../markdown/markdown.service.js';

/** Package references are explicit offline identifiers, never local filesystem paths or HTTP dependencies. */
export function repositoryDeliveryLinks(
  text: string,
  source: string,
  destination: string,
  mapping: Record<string, string>,
): string {
  const edits: Array<{ start: number; end: number; content: string }> = [];
  for (const link of extractMarkdownLinks(text)) {
    if (link.kind === 'reference' || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(link.destination))
      continue;
    const boundary = link.destination.search(/[?#]/);
    const raw = boundary < 0 ? link.destination : link.destination.slice(0, boundary);
    const suffix = boundary < 0 ? '' : link.destination.slice(boundary);
    let decoded: string;
    try {
      decoded = decodeURIComponent(raw);
    } catch {
      continue;
    }
    const target = decoded.startsWith('/')
      ? path.posix.normalize(decoded.slice(1))
      : path.posix.normalize(path.posix.join(path.posix.dirname(source), decoded));
    if (mapping[target] || !/^(?:docs|config|examples)\//.test(target)) continue;
    const original = text.slice(link.start, link.end);
    edits.push({
      start: link.start,
      end: link.end,
      content: original.replace(
        link.destination,
        `stavel://framework/${target.split('/').map(encodeURIComponent).join('/')}${suffix}`,
      ),
    });
  }
  for (const edit of edits.sort((a, b) => b.start - a.start))
    text = text.slice(0, edit.start) + edit.content + text.slice(edit.end);
  return rewriteMarkdownLinks(text, source, destination, mapping);
}
