import {
  extractMarkdownLinks,
  externalLink,
  inspectImportRegions,
  planCompose,
  splitLink,
} from '@worklogiq/mdcomposer';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  contained,
  digest,
  fileBytes,
  fileHash,
  Refused,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import { assertPhilosophyPathCase, philosophyCacheRoot } from './philosophy-lock.service.js';
import { philosophyMarkdownPath } from './manifest-validation.service.js';

export const philosophyInsertionMarker = '<!-- stavel:philosophy-source -->';

export function philosophyIncludeTarget(target: string, source: string): string {
  const relative = path.posix.relative(path.posix.dirname(target), source);
  return encodeURI(relative.startsWith('.') ? relative : `./${relative}`).replace(
    /[()]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function associatedPhilosophyRegion(text: string, includeTarget: string) {
  const inspection = inspectImportRegions(text);
  if (inspection.diagnostics.some((item) => item.severity === 'error'))
    throw new Refused('invalid philosophy managed regions');
  const regions = inspection.regions.filter(
    (region) => region.kind === 'include' && region.directive?.target === includeTarget,
  );
  if (regions.length !== 1 || !regions[0].directive)
    throw new Refused('expected one associated philosophy include directive and managed region');
  const region = regions[0];
  return region;
}

export function philosophyEnvelope(text: string, includeTarget: string) {
  const region = associatedPhilosophyRegion(text, includeTarget);
  return {
    start: region.directive!.start,
    end: region.end,
    sha256: digest(text.slice(region.directive!.start, region.end)),
  };
}

export function detachPhilosophySource(text: string, includeTarget: string): string {
  const region = associatedPhilosophyRegion(text, includeTarget);
  const managed = text.slice(region.start, region.end);
  const openingEnd = managed.indexOf('-->') + 3;
  const closingStart = managed.lastIndexOf('<!--');
  if (
    openingEnd < 3 ||
    closingStart < openingEnd ||
    !/^<!-- mdcomposer:include:start source="[^"\r\n]+" sha256="[a-f0-9]{64}" -->$/.test(
      managed.slice(0, openingEnd),
    ) ||
    managed.slice(closingStart) !== '<!-- mdcomposer:include:end -->'
  )
    throw new Refused(
      'unknown philosophy generated wrapper; explicit preservation review is required',
    );
  return (
    text.slice(0, region.directive!.start) +
    text.slice(region.directive!.end, region.start) +
    managed.slice(openingEnd, closingStart) +
    text.slice(region.end)
  );
}

export function insertPhilosophySource(template: string, includeTarget: string): string {
  if (Buffer.byteLength(template, 'utf8') > 1024 * 1024)
    throw new Refused('philosophy template exceeds byte limit');
  if (
    Buffer.from(template).toString('utf8') !== template ||
    template.split(philosophyInsertionMarker).length !== 2
  )
    throw new Refused(
      'philosophy template needs one exact source insertion marker and valid UTF-8',
    );
  const standalone = /^<!-- stavel:philosophy-source -->\r?$/gm;
  if ([...template.matchAll(standalone)].length !== 1)
    throw new Refused('philosophy source insertion marker must occupy one standalone line');
  return template.replace(philosophyInsertionMarker, `<!-- @include(${includeTarget}) -->`);
}

function contextTarget(source: string, destination: string): string | null {
  if (!destination || externalLink(destination)) return null;
  const parts = splitLink(destination);
  let pathname: string;
  try {
    pathname = decodeURIComponent(parts.pathname);
  } catch {
    throw new Refused(`invalid authored philosophy link in ${source}`);
  }
  if (!pathname) return source;
  const target = pathname.startsWith('/')
    ? pathname.slice(1)
    : path.posix.normalize(path.posix.join(path.posix.dirname(source), pathname));
  return target.replace(/\/+$/, '');
}

export function composePhilosophyDrafts(
  root: string,
  drafts: ReadonlyMap<string, string>,
  cacheFiles: ReadonlyMap<string, Buffer>,
  targetMap: Record<string, string>,
  requiredMetadata: string[],
  defaultAudience: string,
  projectedFiles: ReadonlyMap<string, Buffer> = new Map(),
) {
  if (projectedFiles.size > 4096)
    throw new Refused('projected philosophy context exceeds file count limit');
  let projectedBytes = 0;
  for (const [name, bytes] of projectedFiles) {
    philosophyMarkdownPath(name, 'projected philosophy context');
    if (name.startsWith(`${philosophyCacheRoot}/`))
      throw new Refused('projected philosophy context must be outside pinned source caches');
    assertPhilosophyPathCase(root, name);
    if (
      !Buffer.isBuffer(bytes) ||
      bytes.length > 1024 * 1024 ||
      !Buffer.from(bytes.toString('utf8')).equals(bytes)
    )
      throw new Refused(`invalid or oversized projected philosophy context: ${name}`);
    projectedBytes += bytes.length;
    if (projectedBytes > 32 * 1024 * 1024)
      throw new Refused('projected philosophy context exceeds byte limit');
  }
  validateDestinations([...drafts.keys(), ...cacheFiles.keys(), ...projectedFiles.keys()]);
  const tempParent = fs.realpathSync(os.tmpdir());
  const staging = fs.realpathSync(
    fs.mkdtempSync(path.join(tempParent, 'stavel-philosophy-compose-')),
  );
  const files = new Map(cacheFiles);
  for (const [name, text] of drafts) files.set(name, Buffer.from(text));
  const inputs: Record<string, string | null> = {};
  const projectedHashes: Record<string, string> = {};
  let totalBytes = 0;
  try {
    for (const [name, text] of drafts) {
      for (const link of extractMarkdownLinks(text)) {
        let target = contextTarget(name, link.destination);
        if (!target || files.has(target)) continue;
        assertPhilosophyPathCase(root, target);
        const absolute = contained(root, target);
        const projectedIndex = ['index.md', 'README.md']
          .map((file) => `${target}/${file}`)
          .find((file) => projectedFiles.has(file));
        if (
          !projectedFiles.has(target) &&
          (projectedIndex || (fs.existsSync(absolute) && fs.statSync(absolute).isDirectory()))
        ) {
          const index = ['index.md', 'README.md']
            .map((file) => `${target}/${file}`)
            .find((file) => {
              if (projectedFiles.has(file)) return true;
              const candidate = contained(root, file);
              return fs.existsSync(candidate) && fs.statSync(candidate).isFile();
            });
          if (!index) {
            throw new Refused(
              `authored philosophy directory link requires a concrete document target: ${target}`,
            );
          }
          target = index;
        }
        const projected = projectedFiles.get(target);
        if (projected) {
          inputs[target] = fileHash(root, target);
          projectedHashes[target] = digest(projected);
          files.set(target, projected);
          continue;
        }
        if (
          fs.existsSync(contained(root, target)) &&
          fs.statSync(contained(root, target)).size > 1024 * 1024
        )
          throw new Refused(`authored philosophy context exceeds byte limit: ${target}`);
        const bytes = fileBytes(root, target);
        if (!bytes) throw new Refused(`authored philosophy link target is missing: ${target}`);
        if (bytes.length > 1024 * 1024)
          throw new Refused(`authored philosophy context exceeds byte limit: ${target}`);
        inputs[target] = digest(bytes);
        files.set(target, bytes);
      }
    }
    validateDestinations([...files.keys()]);
    for (const [name, bytes] of files) {
      totalBytes += bytes.length;
      if (totalBytes > 32 * 1024 * 1024)
        throw new Refused('philosophy composition staging exceeds byte limit');
      const destination = contained(staging, name);
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.writeFileSync(destination, bytes, { flag: 'wx' });
    }
    const plan = planCompose({
      root: staging,
      inputs: [...drafts.keys()],
      operations: ['include', 'embed'],
      targetMap,
      config: {
        requiredMetadata,
        defaultAudience,
        maxDepth: 32,
        maxExpansionBytes: 10 * 1024 * 1024,
      },
    });
    const error = plan.diagnostics.find((item) => item.severity === 'error');
    if (error) throw new Refused(`philosophy composition refused: ${error.message}`);
    for (const [name, hash] of Object.entries(plan.sources))
      if (!files.has(name) || digest(files.get(name)!) !== hash)
        throw new Refused(`unexpected/stale philosophy staging input: ${name}`);
    const outputs = new Map(
      [...drafts].map(([name, draft]) => [
        name,
        plan.changes.find((change) => change.path === name)?.content ?? draft,
      ]),
    );
    return { outputs, inputs, projectedHashes };
  } finally {
    if (
      path.dirname(staging) !== tempParent ||
      !path.basename(staging).startsWith('stavel-philosophy-compose-')
    )
      throw new Refused('unsafe philosophy staging cleanup path');
    fs.rmSync(staging, { recursive: true, force: true });
  }
}
