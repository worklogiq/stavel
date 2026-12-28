import {
  extractMarkdownLinks,
  planCompose,
  splitLink,
  validateMetadata,
} from '@worklogiq/mdcomposer';
import fs from 'node:fs';
import path from 'node:path';
import { TextDecoder } from 'node:util';
import { resolveDocumentMetadata } from '../markdown/document-metadata.service.js';
import { validatePackDirectory } from './manifest-validation.service.js';
import {
  contained,
  digest,
  fileBytes,
  Refused,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import {
  philosophyMarkdownPath,
  validatePhilosophyPackManifest,
} from './manifest-validation.service.js';
import type {
  PhilosophyPackDocument,
  PhilosophyPackInspection,
  PhilosophyPackInspectionOptions,
} from './philosophy-packs.types.js';

const manifestName = 'philosophy-pack.json';
const maximumFileBytes = 1024 * 1024;
const maximumClosureBytes = 10 * 1024 * 1024;
const maximumCompositionDepth = 32;
const safeExternalSchemes = new Set(['http', 'https', 'mailto', 'stavel']);

function exactFileBytes(root: string, name: string): Buffer {
  const absolute = contained(root, name);
  if (!fs.existsSync(absolute)) throw new Refused(`missing philosophy pack file: ${name}`);
  let directory = root;
  for (const piece of name.split('/')) {
    if (!fs.readdirSync(directory).includes(piece))
      throw new Refused(`philosophy pack path case does not match actual file: ${name}`);
    directory = path.join(directory, piece);
  }
  const stat = fs.statSync(absolute);
  if (!stat.isFile()) throw new Refused(`philosophy pack input is not a file: ${name}`);
  if (stat.size > maximumFileBytes)
    throw new Refused(`philosophy pack file byte limit exceeded: ${name}`);
  const bytes = fileBytes(root, name);
  if (!bytes) throw new Refused(`philosophy pack file disappeared while inspecting: ${name}`);
  if (bytes.length > maximumFileBytes)
    throw new Refused(`philosophy pack file byte limit exceeded: ${name}`);
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Refused(`philosophy pack file is not valid UTF-8: ${name}`);
  }
  return bytes;
}

function parsedManifest(bytes: Buffer): unknown {
  try {
    return JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
  } catch {
    throw new Refused(`cannot read philosophy pack JSON: ${manifestName}`);
  }
}

function selectedDocumentIds(
  documents: PhilosophyPackDocument[],
  selection?: string[],
  allowEmpty = false,
): string[] {
  const available = new Set(documents.map((item) => item.id));
  if (selection === undefined) return [...available].sort();
  if (
    !Array.isArray(selection) ||
    (!selection.length && !allowEmpty) ||
    selection.some((id) => typeof id !== 'string' || !available.has(id)) ||
    new Set(selection).size !== selection.length
  )
    throw new Refused('selected philosophy IDs must be a nonempty unique subset of the manifest');
  return [...selection].sort();
}

function localLink(source: string, destination: string): string | null {
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(destination);
  if (scheme) {
    if (!safeExternalSchemes.has(scheme[1].toLowerCase()))
      throw new Refused(`unsafe philosophy pack link scheme in ${source}`);
    return null;
  }
  if (destination.startsWith('//')) return null;
  const parts = splitLink(destination);
  let pathname: string;
  try {
    pathname = decodeURIComponent(parts.pathname);
    decodeURIComponent(parts.fragment);
  } catch {
    throw new Refused(`invalid encoded philosophy pack link in ${source}`);
  }
  if (!pathname) return source;
  if (pathname.includes('\\') || /[\u0000-\u001f\u007f]/.test(pathname))
    throw new Refused(`unsafe philosophy pack link path in ${source}`);
  const target = pathname.startsWith('/')
    ? pathname.slice(1)
    : path.posix.normalize(path.posix.join(path.posix.dirname(source), pathname));
  return philosophyMarkdownPath(target, `link in ${source}`);
}

function validateDeclaredLinks(
  source: string,
  bytes: Buffer,
  closure: ReadonlySet<string>,
  kindMappings?: Record<string, string>,
): void {
  const content = bytes.toString('utf8');
  const metadata = resolveDocumentMetadata(content, source);
  const suffix = source.split('/').at(-1)!.split('.').at(-2)!;
  const kind =
    kindMappings && Object.hasOwn(kindMappings, suffix) ? kindMappings[suffix] : undefined;
  if (
    kind !== undefined &&
    (kind !== 'philosophy' || (metadata.data.kind !== undefined && metadata.data.kind !== kind))
  )
    throw new Refused('Contradictory philosophy kind mapping: ' + source);
  const missingKind =
    metadata.hasMetadata &&
    metadata.exchangeMissing.length === 1 &&
    metadata.exchangeMissing[0] === 'kind';
  if (missingKind && !kind)
    throw new Refused('Five-field guidance requires an explicit kind mapping: ' + source);
  const metadataErrors = validateMetadata(
    content,
    missingKind && kind ? ['title', 'state', 'audience', 'owner', 'updated'] : [],
  ).filter((item) => item.severity === 'error');
  if (metadataErrors.length)
    throw new Refused(
      `invalid philosophy pack metadata in ${source}: ${metadataErrors[0].message}`,
    );
  for (const link of extractMarkdownLinks(content)) {
    if (link.unresolvedReference)
      throw new Refused(
        `unresolved philosophy pack reference in ${source}: ${link.unresolvedReference}`,
      );
    const target = localLink(source, link.destination);
    if (target && !closure.has(target))
      throw new Refused(`undeclared philosophy pack link target in ${source}: ${target}`);
  }
}

function validateComposition(
  root: string,
  document: PhilosophyPackDocument,
  closure: ReadonlySet<string>,
  sourceBytes: ReadonlyMap<string, Buffer>,
): void {
  const plan = planCompose({
    root,
    inputs: [...closure].sort(),
    operations: ['include', 'embed'],
    config: { maxDepth: maximumCompositionDepth, maxExpansionBytes: maximumClosureBytes },
  });
  for (const source of Object.keys(plan.sources))
    if (!closure.has(source))
      throw new Refused(`undeclared philosophy pack import in ${document.path}: ${source}`);
    else if (plan.sources[source] !== digest(sourceBytes.get(source)!))
      throw new Refused(`philosophy pack source changed during composition inspection: ${source}`);
  const error = plan.diagnostics.find((item) => item.severity === 'error');
  if (error)
    throw new Refused(
      `invalid philosophy pack composition in ${error.path || document.path}: ${error.message}`,
    );
}

export function packDirectory(repository: string, directory?: string) {
  const root = targetRoot(repository);
  if (directory === undefined) return root;
  let here = root;
  for (const piece of validatePackDirectory(directory).split('/')) {
    const aliases = fs
      .readdirSync(here)
      .filter((p) => p.normalize('NFC').toLowerCase() === piece.toLowerCase());
    if (aliases.length !== 1 || aliases[0] !== piece)
      throw new Refused('Missing or ambiguous exact pack directory');
    here = contained(here, piece);
    if (!fs.statSync(here).isDirectory()) throw new Refused('Invalid pack directory');
  }
  return here;
}
export function inspectPhilosophyPack(
  options: PhilosophyPackInspectionOptions,
): PhilosophyPackInspection {
  const root = packDirectory(options.root, options.directory);
  if (fs.readdirSync(root).filter((p) => p.toLowerCase() === manifestName).length > 1)
    throw new Refused('Ambiguous pack manifest name');
  const manifestBytes = exactFileBytes(root, manifestName);
  const manifest = validatePhilosophyPackManifest(parsedManifest(manifestBytes));
  const profileIds = new Set((manifest.profiles ?? []).map((item) => item.id));
  const selectedProfiles = options.selectedProfiles ?? [];
  if (
    !Array.isArray(selectedProfiles) ||
    selectedProfiles.some((id) => !profileIds.has(id)) ||
    new Set(selectedProfiles).size !== selectedProfiles.length
  )
    throw new Refused('selected philosophy profiles must be a unique subset of the manifest');
  const selectedIds = selectedDocumentIds(
    manifest.documents,
    options.selectedIds,
    options.selectedProfiles !== undefined || !manifest.documents.length,
  );
  const names = [
    ...new Set(manifest.documents.flatMap((item) => [item.path, ...item.supportingDocuments])),
  ].sort();
  const sourceBytes = new Map<string, Buffer>();
  let closureBytes = 0;
  for (const name of names) {
    const bytes = exactFileBytes(root, name);
    closureBytes += bytes.length;
    if (closureBytes > maximumClosureBytes)
      throw new Refused('philosophy pack closure byte limit exceeded');
    sourceBytes.set(name, bytes);
  }
  const selectedNames = new Set<string>();
  for (const document of manifest.documents) {
    const closure = new Set([document.path, ...document.supportingDocuments]);
    for (const name of closure)
      validateDeclaredLinks(name, sourceBytes.get(name)!, closure, options.kindMappings);
    validateComposition(root, document, closure, sourceBytes);
    if (selectedIds.includes(document.id)) for (const name of closure) selectedNames.add(name);
  }
  for (const [name, bytes] of [[manifestName, manifestBytes], ...sourceBytes] as const)
    if (digest(exactFileBytes(root, name)) !== digest(bytes))
      throw new Refused(`philosophy pack source changed during inspection: ${name}`);
  return {
    root,
    manifest,
    manifestSha256: digest(manifestBytes),
    contentHashes: Object.fromEntries(
      [...selectedNames].sort().map((name) => [name, digest(sourceBytes.get(name)!)]),
    ),
    selectedIds,
    ...(options.selectedProfiles === undefined
      ? {}
      : { selectedProfiles: [...selectedProfiles].sort() }),
  };
}
