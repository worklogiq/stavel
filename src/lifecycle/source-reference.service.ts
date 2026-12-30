import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { Refused, digest, fileBytes, relativeName } from '../filesystem/filesystem.service.js';
import type { SourceReference } from './lifecycle.types.js';
import type { SourcePreparation, SourceReadResult } from './source-reference.types.js';

const hashPattern = /^[a-f0-9]{64}$/;
const gitIdentity = /^[a-f0-9]{40}(?:[a-f0-9]{24})?$/;
const sectionIdentity = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
export function visibleMarkdown(text: string): string {
  let fence: string | undefined;
  return text.replace(/^.*(?:\r?\n|$)/gm, (line) => {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})/);
    const hidden = !!fence || !!marker;
    if (marker && !fence) fence = marker[1];
    else if (marker && fence && marker[1]![0] === fence[0] && marker[1]!.length >= fence.length)
      fence = undefined;
    return hidden ? line.replace(/[^\r\n]/g, ' ') : line;
  });
}
export const evidenceObjectPath = (hash: string): string => {
  if (!hashPattern.test(hash)) throw new Refused('invalid evidence object identity');
  return `.stavel-config/evidence/sha256/${hash}.bin`;
};

export function evidenceLocator(value: string): { path: string; section?: string } {
  const pieces = value.split('#stavel-evidence=');
  if (pieces.length > 2 || (pieces.length === 2 && !sectionIdentity.test(pieces[1]!)))
    throw new Refused(`invalid bounded evidence locator: ${value}`);
  return { path: relativeName(pieces[0]!), ...(pieces[1] ? { section: pieces[1] } : {}) };
}

/** Hash exact UTF-8 bytes between standalone markers; never include self-identifying metadata. */
export function evidenceSection(bytes: Buffer, identity: string): Buffer {
  if (!sectionIdentity.test(identity)) throw new Refused('invalid bounded evidence identity');
  const text = bytes.toString('utf8');
  if (!Buffer.from(text).equals(bytes)) throw new Refused('bounded evidence must be valid UTF-8');
  const marker = /^<!-- (\/?stavel:evidence) ([A-Za-z0-9][A-Za-z0-9_-]*) -->\r?$/gm;
  const seen = new Set<string>();
  let open: { id: string; start: number } | undefined;
  let selected: Buffer | undefined;
  const visible = visibleMarkdown(text);
  for (const match of visible.matchAll(marker)) {
    const closing = match[1]!.startsWith('/');
    const id = match[2]!;
    if (!closing) {
      if (open || seen.has(id)) throw new Refused('duplicate or nested bounded evidence markers');
      seen.add(id);
      const end = match.index! + match[0].length;
      if (text[end] !== '\n') throw new Refused('bounded evidence opener needs a newline');
      open = { id, start: end + 1 };
    } else {
      if (!open || open.id !== id) throw new Refused('unmatched bounded evidence markers');
      if (id === identity) {
        const body = text.slice(open.start, match.index);
        if (!body.trim() || /<!--\s*(?:mdcomposer:meta|stavel:execution|stavel:work)\b/.test(body))
          throw new Refused('bounded evidence must contain results, not self-identifying state');
        selected = Buffer.from(body);
      }
      open = undefined;
    }
  }
  if (open) throw new Refused('unclosed bounded evidence markers');
  if (!selected) throw new Refused(`bounded evidence section unavailable: ${identity}`);
  return selected;
}

/** Archive may rebase surrounding navigation, but sealed result bytes stay immutable. */
export function transformOutsideEvidence(
  text: string,
  transform: (value: string) => string,
): string {
  const sections: string[] = [];
  const visible = visibleMarkdown(text);
  const protectedText = text.replace(
    /^<!-- stavel:evidence ([A-Za-z0-9][A-Za-z0-9_-]*) -->\r?\n[\s\S]*?^<!-- \/stavel:evidence \1 -->\r?$/gm,
    (block, id: string, offset: number) => {
      if (!visible.slice(offset).startsWith(`<!-- stavel:evidence ${id} -->`)) return block;
      evidenceSection(Buffer.from(text), id);
      const token = `STAVEL_SEALED_EVIDENCE_${sections.length}_PLACEHOLDER`;
      if (text.includes(token)) throw new Refused('ambiguous evidence preservation token');
      sections.push(block);
      return token;
    },
  );
  let result = transform(protectedText);
  sections.forEach((section, index) => {
    result = result.replace(`STAVEL_SEALED_EVIDENCE_${index}_PLACEHOLDER`, () => section);
  });
  return result;
}

export function validateSourceReference(reference: SourceReference): void {
  if (!reference || reference.schemaVersion !== 1 || !hashPattern.test(reference.sha256))
    throw new Refused('invalid versioned source reference');
  relativeName(reference.path);
  if (reference.kind === 'section') {
    if (!sectionIdentity.test(reference.section)) throw new Refused('invalid evidence section');
  } else if (reference.kind === 'git') {
    if (!gitIdentity.test(reference.commit) || !gitIdentity.test(reference.blob))
      throw new Refused('Git evidence requires full immutable commit and blob identities');
    if (
      reference.fallback !== undefined &&
      reference.fallback !== evidenceObjectPath(reference.sha256)
    )
      throw new Refused('invalid retained Git evidence object');
  } else if (reference.kind === 'object') {
    if (reference.object !== evidenceObjectPath(reference.sha256))
      throw new Refused('invalid content-addressed evidence object');
  } else if (reference.kind !== 'file') throw new Refused('unsupported source reference kind');
}

function git(root: string, args: string[]): Buffer | null {
  const result = spawnSync('git', ['-C', root, ...args], {
    encoding: 'buffer',
    timeout: 10000,
    maxBuffer: 32 * 1024 * 1024,
  });
  return result.status === 0 ? result.stdout : null;
}

export function sourceBlob(
  root: string,
  reference: Extract<SourceReference, { kind: 'git' }>,
  read = git,
): Buffer | null {
  const blob = read(root, ['rev-parse', `${reference.commit}:${reference.path}`]);
  return blob?.toString('utf8').trim() === reference.blob
    ? read(root, ['cat-file', 'blob', reference.blob])
    : null;
}

export function readSourceReference(
  root: string,
  reference: SourceReference,
  retained: ReadonlyMap<string, Buffer> = new Map(),
): SourceReadResult {
  validateSourceReference(reference);
  const inputs: Record<string, string | null> = {};
  const read = (name: string): Buffer | null => {
    const bytes = fileBytes(root, name);
    inputs[name] = bytes === null ? null : digest(bytes);
    return bytes ?? retained.get(name) ?? null;
  };
  let bytes: Buffer | null;
  if (reference.kind === 'section') {
    const document = read(reference.path);
    bytes = document ? evidenceSection(document, reference.section) : null;
  } else if (reference.kind === 'object') bytes = read(reference.object);
  else if (reference.kind === 'git') {
    bytes = sourceBlob(root, reference);
    if (!bytes && reference.fallback) bytes = read(reference.fallback);
  } else bytes = read(reference.path);
  if (!bytes)
    throw new Refused(`historical source unavailable: ${reference.path} (${reference.kind})`);
  if (digest(bytes) !== reference.sha256)
    throw new Refused(
      `historical source integrity mismatch: ${reference.path} (${reference.kind})`,
    );
  return { bytes, inputs };
}

/** Plan retained objects as ordinary checked effects; inspection never creates them. */
export function prepareSourceReference(
  root: string,
  name: string,
  retainCommitted = false,
): SourcePreparation {
  const location = evidenceLocator(name);
  const bytes = fileBytes(root, location.path);
  if (!bytes) throw new Refused(`required evidence/source missing: ${name}`);
  const inputs = { [location.path]: digest(bytes) } as Record<string, string | null>;
  const selected = location.section ? evidenceSection(bytes, location.section) : bytes;
  const sha256 = digest(selected);
  const base = { schemaVersion: 1 as const, path: location.path, sha256 };
  if (location.section)
    return {
      reference: { ...base, kind: 'section', section: location.section },
      inputs,
      changes: [],
    };
  const gitRoot = git(root, ['rev-parse', '--show-toplevel'])?.toString('utf8').trim();
  const relative = gitRoot
    ? path.relative(gitRoot, path.join(root, location.path)).replace(/\\/g, '/')
    : null;
  const commit = git(root, ['rev-parse', '--verify', 'HEAD^{commit}'])?.toString('utf8').trim();
  const blob =
    commit && relative
      ? git(root, ['rev-parse', `${commit}:${relative}`])
          ?.toString('utf8')
          .trim()
      : null;
  const committed = blob && gitIdentity.test(blob) ? git(root, ['cat-file', 'blob', blob]) : null;
  // Git paths are repository-relative; reject nested-root ambiguity instead of recording a false identity.
  const exactCommit = committed?.equals(bytes) && relative === location.path && commit;
  if (exactCommit && !retainCommitted)
    return { reference: { ...base, kind: 'git', commit, blob: blob! }, inputs, changes: [] };
  const object = evidenceObjectPath(sha256);
  const existing = fileBytes(root, object);
  inputs[object] = existing ? digest(existing) : null;
  if (existing && !existing.equals(bytes))
    throw new Refused(`retained evidence object corrupted: ${object}`);
  return {
    reference: exactCommit
      ? { ...base, kind: 'git', commit, blob: blob!, fallback: object }
      : { ...base, kind: 'object', object },
    inputs,
    changes: existing
      ? []
      : [
          {
            path: object,
            content: bytes,
            reason: 'retain exact unavailable/uncommitted historical source bytes',
          },
        ],
  };
}
