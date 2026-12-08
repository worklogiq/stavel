import { extractMarkdownLinks } from '@worklogiq/mdcomposer';
import path from 'node:path';
import { leanDelivery } from '../distribution/asset-delivery.service.js';
import { digest, fileBytes, Refused } from '../filesystem/filesystem.service.js';
import { fixedFilenames, renameDocument } from '../naming/naming.service.js';
import { remapAsset } from './documents.service.js';
import { readExecutionPacket } from '../lifecycle/packet-reading.service.js';
import type { PlanningContext } from './planning.types.js';

export function selectRetiredAssets(
  context: PlanningContext,
  selected: Record<string, string>,
): void {
  if (!leanDelivery(context.config) || !context.inspection.manifest) return;
  const prior = context.inspection.manifest;
  if (prior.delivery_profile !== 'lean' && context.mode !== 'migrate')
    throw new Refused(
      'legacy adoption requires an explicit aligned migrate plan to select lean delivery',
    );
  if (context.mode !== 'migrate') return;
  const files = prior.files as Record<string, string>;
  const retired: NonNullable<PlanningContext['retiredAssets']> = {};
  // A framework manual may have become an historical proof source. Preserve
  // structured references conservatively instead of invalidating existing pins.
  const protectedSources = new Set<string>();
  const collect = (entry: unknown, filename: string): void => {
    if (typeof entry === 'string') {
      const name = entry.split('#')[0];
      protectedSources.add(name);
      protectedSources.add(
        path.posix.normalize(path.posix.join(path.posix.dirname(filename), name)),
      );
    } else if (entry && typeof entry === 'object')
      for (const [key, child] of Object.entries(entry)) {
        protectedSources.add(key);
        collect(child, filename);
      }
  };
  for (const file of context.inspection.files.filter((value) =>
    value.path.endsWith('/packet.manifest.json'),
  )) {
    const packet = readExecutionPacket(context.root, file.path);
    for (const name of Object.keys(packet.inputs)) protectedSources.add(name);
  }
  for (const file of context.inspection.files.filter((value) => value.path.endsWith('.md'))) {
    const text = fileBytes(context.root, file.path)!.toString('utf8');
    for (const block of text.matchAll(/<!--\s*stavel:[a-z-]+\s*\n([\s\S]*?)\n-->/g)) {
      try {
        collect(JSON.parse(block[1]), file.path);
      } catch {
        continue;
      }
    }
    if (!protectedSources.has(file.path)) continue;
    for (const link of extractMarkdownLinks(text)) {
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(link.destination)) continue;
      let name: string;
      try {
        name = decodeURIComponent(link.destination.split(/[?#]/)[0]);
      } catch {
        continue;
      }
      protectedSources.add(
        path.posix.normalize(path.posix.join(path.posix.dirname(file.path), name)),
      );
    }
  }
  for (const file of context.inspection.files.filter(
    (value) => value.path.endsWith('.json') && value.path !== '.stavel.json',
  )) {
    let value: unknown;
    try {
      value = JSON.parse(fileBytes(context.root, file.path)!.toString('utf8'));
    } catch {
      continue;
    }
    collect(value, file.path);
  }
  let changed = true;
  while (changed) {
    const before = protectedSources.size;
    for (const file of context.inspection.files.filter(
      (value) => value.path.endsWith('.md') && protectedSources.has(value.path),
    )) {
      for (const link of extractMarkdownLinks(
        fileBytes(context.root, file.path)!.toString('utf8'),
      )) {
        if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(link.destination)) continue;
        let name: string;
        try {
          name = decodeURIComponent(link.destination.split(/[?#]/)[0]);
        } catch {
          continue;
        }
        protectedSources.add(
          name.startsWith('/')
            ? path.posix.normalize(name.slice(1))
            : path.posix.normalize(path.posix.join(path.posix.dirname(file.path), name)),
        );
      }
    }
    changed = protectedSources.size > before;
  }
  for (const asset of context.distribution.catalog.assets) {
    // Selecting a pack does not accept deletion of earlier normative subjects.
    // Reconcile those policies explicitly, even where their seed bytes are unchanged.
    if (context.packPhilosophyAuthority && asset.source.startsWith('docs/internal/philosophies/'))
      continue;
    if (
      selected[asset.source] ||
      asset.role === 'git-hook-runtime' ||
      asset.source.includes('/templates/')
    )
      continue;
    const original = remapAsset(
      asset.target,
      String(prior.framework_path),
      context.resolved.config,
    );
    const name =
      original.endsWith('.md') && !fixedFilenames.has(path.posix.basename(original))
        ? renameDocument(
            original,
            context.resolved.config.documentation?.naming ?? {
              shape: 'typed',
              identifierCase: 'kebab',
            },
            [],
          )
        : original;
    if (!files[name] || context.desired.has(name)) continue;
    const bytes = fileBytes(context.root, name);
    if (!bytes) continue;
    retired[name] = {
      source: asset.source,
      sha256: files[name],
      retained: digest(bytes) !== files[name] || protectedSources.has(name),
    };
  }
  context.retiredAssets = retired;
  context.protectedDeliverySources = protectedSources;
  for (const name of protectedSources) {
    if (!context.desired.has(name)) continue;
    const original = fileBytes(context.root, name);
    if (original) {
      context.desired.set(name, original);
      context.reasons.set(name, 'Preserve exact historically referenced source bytes.');
    }
  }
}

export function rewriteRetiredReferences(
  text: string,
  source: string,
  retired: NonNullable<PlanningContext['retiredAssets']>,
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
    const name = decoded.startsWith('/')
      ? path.posix.normalize(decoded.slice(1))
      : path.posix.normalize(path.posix.join(path.posix.dirname(source), decoded));
    const entry = retired[name];
    if (!entry || entry.retained) continue;
    edits.push({
      start: link.start,
      end: link.end,
      content: text
        .slice(link.start, link.end)
        .replace(
          link.destination,
          `stavel://framework/${entry.source.split('/').map(encodeURIComponent).join('/')}${suffix}`,
        ),
    });
  }
  for (const edit of edits.sort((a, b) => b.start - a.start))
    text = text.slice(0, edit.start) + edit.content + text.slice(edit.end);
  return text;
}
