import {
  extractMarkdownLinks,
  headings,
  headingSlugs,
  inspectImportRegions,
  splitLink,
  externalLink,
} from '@worklogiq/mdcomposer';
import path from 'node:path';
import { fileHash, relativeName, Refused } from '../filesystem/filesystem.service.js';
import type { Diagnostic } from '../framework.types.js';
import type { NavigationEdge, NavigationPage } from './navigation.types.js';

function local(source: string, destination: string) {
  const { pathname, fragment } = splitLink(destination);
  const decoded = decodeURIComponent(pathname).replace(/\\/g, '/');
  const target = relativeName(
    !decoded
      ? source
      : decoded.startsWith('/')
        ? path.posix.normalize(decoded.slice(1))
        : path.posix.join(path.posix.dirname(source), decoded),
  );
  return { target, fragment: decodeURIComponent(fragment) };
}

export function routePages(
  pages: Map<string, NavigationPage>,
  roots: string[],
  edges: NavigationEdge[],
  diagnostics: Diagnostic[],
) {
  const groups = new Map<string, string[]>();
  for (const page of pages.values()) {
    const { name: source, audience, exclusion } = page;
    const base = roots
      .filter((r) => r === '.' || source.startsWith(r + '/'))
      .sort((a, b) => b.length - a.length)[0];
    let dir = path.posix.dirname(source);
    const index = path.posix.basename(source) === 'index.md';
    if (exclusion) {
      for (const relation of ['home', 'up', 'listing'] as const)
        edges.push({ source, relation, status: 'excluded', reason: exclusion });
      continue;
    }
    const chain: string[] = [];
    for (;;) {
      const target = path.posix.join(dir, 'index.md');
      const ancestor = pages.get(target);
      if (!ancestor || ancestor.exclusion || ancestor.audience !== audience) {
        const reason =
          'Require an existing ' +
          audience +
          ' index at ' +
          target +
          ' or an attributable exclusion';
        diagnostics.push({
          ruleId: 'navigation-parent',
          severity: 'error',
          path: source,
          message: reason,
        });
        edges.push({ source, relation: 'home', status: 'blocked', reason });
        edges.push({
          source,
          relation: 'up',
          status: 'blocked',
          reason,
          target: chain[index ? 1 : 0] ?? target,
        });
        break;
      }
      chain.push(target);
      if (dir === base) {
        page.home = target;
        page.parent = chain[index ? 1 : 0];
        if (!groups.has(target)) groups.set(target, []);
        groups.get(target)!.push(source);
        break;
      }
      if (dir === '.') throw new Refused('Document outside configured navigation roots: ' + source);
      dir = path.posix.dirname(dir);
    }
  }
  return groups;
}

// The composer exposes syntax-aware managed region inspection for imports.
// Substitute equal-length names on a probe to locate generated index labels
// without treating literal examples as writable regions.
function indexRange(text: string) {
  if (!text.includes('mdcomposer:index:')) return;
  const probe = text.replace(
    /mdcomposer:(embed|include|index):/g,
    (_, kind) => 'mdcomposer:' + (kind === 'index' ? 'embed' : 'x'.repeat(kind.length)) + ':',
  );
  const { diagnostics, regions } = inspectImportRegions(probe);
  if (diagnostics.length || regions.length !== 1) return;
  return regions[0];
}

function labelOf(text: string, start: number, end: number) {
  return text
    .slice(start, end)
    .match(/^\[((?:\\.|[^\]])*)\]/)?.[1]
    ?.trim();
}

function labels(
  page: NavigationPage,
  pages: Map<string, NavigationPage>,
  diagnostics: Diagnostic[],
) {
  const { text, name } = page;
  if (!name.endsWith('/index.md') && name !== 'index.md') return;
  const sections = headings(text);
  const block = indexRange(text);
  const groups = new Map<string, Array<{ start: number; end: number; target: string }>>();
  for (const link of extractMarkdownLinks(text)) {
    if (!['link', 'reference'].includes(link.kind) || link.unresolvedReference) continue;
    const section = sections.filter((h) => h.start < link.start).at(-1)?.start ?? -1;
    const label = labelOf(text, link.start, link.end);
    if (!label) continue;
    const key = section + ' ' + label.toLowerCase().replace(/\s+/g, ' ');
    if (!groups.has(key)) groups.set(key, []);
    let destination;
    try {
      destination = externalLink(link.destination) ? undefined : local(name, link.destination);
    } catch {
      // The per-link verifier below records malformed destinations with their source lines.
      continue;
    }
    const { query } = splitLink(link.destination);
    groups.get(key)!.push({
      start: link.start,
      end: link.start + 1 + label.length,
      target: destination
        ? destination.target + query + (destination.fragment ? '#' + destination.fragment : '')
        : link.destination,
    });
  }
  const edits: Array<{ at: number; value: string }> = [];
  for (const [key, links] of groups) {
    if (new Set(links.map((l) => l.target)).size <= 1) continue;
    const owners = new Set<string>();
    if (
      !links.every(({ target, start, end }) => {
        const child = pages.get(target);
        const role = child && child.owner + ' / ' + child.kind;
        if (
          !block ||
          start <= block.start ||
          end >= block.end ||
          !role ||
          !/^[\p{L}\p{N} ._/-]+$/u.test(role) ||
          owners.has(role.toLowerCase())
        )
          return false;
        owners.add(role.toLowerCase());
        edits.push({ at: end, value: ' (' + role + ')' });
        return true;
      })
    )
      diagnostics.push({
        ruleId: 'navigation-label',
        severity: 'error',
        path: name,
        message:
          'Disambiguate this same-section label by owner and role: ' +
          key.slice(key.indexOf(' ') + 1),
      });
  }
  let result = text;
  for (const { at, value } of edits.sort((a, b) => b.at - a.at))
    result = result.slice(0, at) + value + result.slice(at);
  page.text = result;
}

// A quoted field selector in a command example is literal syntax, not a
// Stavel placeholder. Keep checking the rest of each example and all URLs.
function unresolvedToken(text: string, links: ReturnType<typeof extractMarkdownLinks>) {
  const marker = /\{\{|%7b%7b/i;
  if (!marker.test(text)) return false;
  const checked = text.replace(/(?<![\\`])`[^`\r\n]*`(?!`)/g, (span) =>
    span.replace(/(["'])\{\{(?:\.[a-zA-Z_]\w*)+\}\}\1/g, '$1field$1'),
  );
  return marker.test(checked) || links.some((link) => marker.test(link.destination));
}

export function verifyProjection(
  root: string,
  pages: Map<string, NavigationPage>,
  inputs: Record<string, string | null>,
  edges: NavigationEdge[],
  diagnostics: Diagnostic[],
  publicRoot?: string,
) {
  const slugs = new Map<string, Set<string>>();
  const listings = new Map<string, Set<string>>();
  for (const page of pages.values()) {
    const { name: source, audience } = page;
    const fail = (message: string, line?: number) =>
      diagnostics.push({ ruleId: 'navigation', severity: 'error', path: source, message, line });
    try {
      labels(page, pages, diagnostics);
      const { text } = page;
      const links = extractMarkdownLinks(text);
      if (unresolvedToken(text, links))
        fail('Unresolved template token in output. Render the source first.');
      if (audience === 'public' && /<[a-z][^>]*\s(?:href|src|srcset|poster|action)\s*=/i.test(text))
        fail('Cannot verify raw HTML destinations. Use Markdown links in public output.');
      const imports = inspectImportRegions(text);
      for (const d of imports.diagnostics) fail(d.message);
      for (const region of imports.regions) {
        if (!region.directive) {
          fail('Orphan generated import. Restore its source directive.');
          continue;
        }
        let target: string;
        try {
          target = local(source, region.directive.target).target;
        } catch (error) {
          const reason = (error as Error).message + ': ' + region.directive.target;
          fail(reason);
          edges.push({ source, relation: 'import', status: 'blocked', reason });
          continue;
        }
        const item = pages.get(target);
        const valid = item && (audience !== 'public' || item.audience === 'public');
        edges.push({ source, target, relation: 'import', status: valid ? 'verified' : 'blocked' });
        if (!valid) fail('Unqualified import target: ' + target);
      }
      const direct = new Set<string>();
      listings.set(source, direct);
      const routes = new Map<string, string>();
      for (const link of links) {
        if (externalLink(link.destination) || link.unresolvedReference) continue;
        let target: string | undefined;
        let reason: string | undefined;
        try {
          const destination = local(source, link.destination);
          const { fragment } = destination;
          target = destination.target;
          if (!pages.has(target))
            target =
              [target + '/index.md', target + '/README.md', target + '.md'].find((file) =>
                pages.has(file),
              ) ?? target;
          const child = pages.get(target);
          if (child) {
            if (audience === 'public' && child.audience !== 'public')
              reason = 'Public output references an internal target';
            if (fragment) {
              if (!slugs.has(target)) slugs.set(target, headingSlugs(child.text));
              if (!slugs.get(target)!.has(fragment))
                reason = 'Heading absent from final projection';
            }
          } else if (
            audience === 'public' &&
            (!publicRoot ||
              !target.startsWith(publicRoot + '/') ||
              target.toLowerCase().endsWith('.md'))
          )
            reason = 'Public output references an unqualified target';
          else {
            const hash = fileHash(root, target);
            if (!hash || target.toLowerCase().endsWith('.md'))
              reason = 'Not a projected destination';
            else if (Object.hasOwn(inputs, target) && inputs[target] !== hash)
              reason = 'Target changed during navigation preview';
            else inputs[target] = hash;
          }
        } catch (error) {
          reason = (error as Error).message;
        }
        if (reason) {
          const suffix = ': ' + link.destination;
          fail(reason.endsWith(suffix) ? reason : reason + suffix, link.line);
        }
        edges.push({
          source,
          target,
          relation: 'link',
          line: link.line,
          status: reason ? 'blocked' : 'verified',
          reason,
        });
        if (
          target &&
          !reason &&
          ['link', 'reference'].includes(link.kind) &&
          !imports.regions.some((r) => r.start <= link.start && link.end <= r.end)
        ) {
          direct.add(target);
          const label = labelOf(text, link.start, link.end);
          if (label === 'Home' || label === 'Up') routes.set(label, target);
        }
      }
      if (page.parent) {
        for (const relation of ['home', 'up'] as const) {
          const target = relation === 'home' ? page.home : page.parent;
          const verified = routes.get(relation === 'home' ? 'Home' : 'Up') === target;
          edges.push({ source, relation, target, status: verified ? 'verified' : 'blocked' });
          if (!verified) fail('Missing required ' + relation + ' route to ' + target);
        }
      }
    } catch (error) {
      fail((error as Error).message);
    }
  }
  for (const { parent: source, name: target } of pages.values()) {
    if (!source) continue;
    const listed = listings.get(source)?.has(target);
    edges.push({ source, relation: 'listing', target, status: listed ? 'verified' : 'blocked' });
    if (!listed)
      diagnostics.push({
        ruleId: 'navigation-discovery',
        severity: 'error',
        path: source,
        message:
          'Missing parent listing for ' + target + '. Link it directly or document its exclusion.',
      });
  }
}
