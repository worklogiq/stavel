import { digest, jsonText, Refused } from '../filesystem/filesystem.service.js';
import { ContextSelectionError } from '../configuration/context-policy.service.js';
import { resolvePhilosophies } from '../philosophies/concept-resolution.service.js';
import { passage } from '../philosophies/concept-sources.service.js';
import type {
  EngineeringContextOptions,
  EngineeringContext,
  ContextRow,
} from './engineering-context.types.js';
import type { collectContext } from './context-evidence.service.js';
import type { ArtifactObligation } from '../artifact/artifact.types.js';

type View = ReturnType<typeof collectContext>;
const byteLimit = 64 * 1024;

function readText(
  options: EngineeringContextOptions,
  view: View,
  stage: EngineeringContext['stage'],
) {
  const id = options.text!;
  if (!options.at)
    throw new ContextSelectionError('Text requires --at with a current context digest');
  const denied = () => {
    throw new Refused('Unavailable or unauthorized context text');
  };
  const { governing, scope } = view;
  if (id === governing.head || governing.lineage.some((s) => s.id === id)) {
    if (governing.state !== 'effective') return denied();
    const parts = governing.lineage.filter(
      (s) => s.source && (id === governing.head || s.id === id),
    );
    if (!parts.length) return denied();
    return parts
      .map((s) => {
        if (!s.path || !s.contentHash) return denied();
        const ref = s.source?.kind === 'pack' ? s.path : s.source!.ref;
        if (s.source?.kind === 'framework') {
          const result = resolvePhilosophies({
            root: options.root,
            sourceRoot: options.sourceRoot,
            scope,
            stage,
            intent: options.intent,
            intentRef: options.intentRef,
            at: view.guidance.inputsDigest,
          });
          const actual = result.governing.lineage.find((v) => v.id === s.id);
          if (!actual?.text || actual.contentHash !== s.contentHash) return denied();
          return actual.text;
        }
        const part = passage(options.root, ref);
        if (part.contentHash !== s.contentHash) return denied();
        return part.text;
      })
      .join('\n');
  }
  const role = view.rows.find((r) => r.kind === 'role' && r.id === id)?.details as
    ArtifactObligation | undefined;
  if (role) {
    const { binding, sha256 } = role.observation;
    if (
      !binding ||
      binding.authority ||
      !sha256 ||
      !binding.ref.split('#')[0].endsWith('.md') ||
      role.observation.location === 'missing' ||
      (options.owner && !id.startsWith(options.owner + ':'))
    )
      return denied();
    return passage(options.root, binding.ref, sha256).text;
  }
  const subject = view.subjects.find((s) => s.id === id);
  if (!subject || subject.state !== 'verified' || (options.concept && options.concept !== id))
    return denied();
  const source = resolvePhilosophies({
    root: options.root,
    sourceRoot: options.sourceRoot,
    scope,
    stage,
    concept: id,
    intent: options.intent,
    intentRef: options.intentRef,
    text: id,
    at: view.guidance.inputsDigest,
  });
  const result = source.subjects[0];
  if (!result || result.id !== id || result.revision !== subject.revision) return denied();
  const parts = result.sources.filter((s) => !s.displaced && s.source);
  if (!parts.length || parts.some((s) => !s.text)) return denied();
  return parts.map((s) => s.text).join('\n');
}

export function contextPage(
  options: EngineeringContextOptions,
  views: View[],
  stage: EngineeringContext['stage'],
  inputsDigest: string,
  principal: string,
) {
  const { owner, concept, text, cursor, at, limit = 100 } = options;
  if (at !== undefined && at !== inputsDigest)
    throw new Refused('Stale context input digest; inspect again');
  if (owner && !views.some((v) => v.owners.includes(owner)))
    throw new ContextSelectionError('Unknown context owner');
  if (concept && !views.some((v) => v.subjects.some((s) => s.id === concept)))
    throw new ContextSelectionError('Unknown or inapplicable concept');
  const key = digest(
    jsonText({ inputsDigest, principal, owner, concept, text, limit, stage, mode: options.mode }),
  );
  let offset = 0;
  if (cursor !== undefined) {
    const match = /^([1-9]\d*)\.([0-9a-f]{64})$/.exec(cursor);
    if (
      !match ||
      !Number.isSafeInteger(Number(match[1])) ||
      digest(key + ':' + match[1]) !== match[2]
    )
      throw new Refused('Invalid or stale context cursor');
    offset = Number(match[1]);
  }
  const next = (index: number) => String(index) + '.' + digest(key + ':' + index);
  const rows: ContextRow[] = [];
  if (text) {
    const bytes = Buffer.from(readText(options, views[0], stage));
    if (offset >= bytes.length || (bytes[offset] & 192) === 128)
      throw new Refused('Stale context text offset');
    let end = Math.min(offset + byteLimit, bytes.length);
    while (end < bytes.length && (bytes[end] & 192) === 128) end--;
    return {
      rows,
      text: bytes.subarray(offset, end).toString('utf8'),
      total: bytes.length,
      nextCursor: end < bytes.length ? next(end) : null,
    };
  }
  const visible = views
    .flatMap((v) => v.rows)
    .filter((row) => {
      if (concept && row.kind === 'subject' && row.id !== concept) return false;
      if (owner && ['owner', 'role', 'work'].includes(row.kind) && row.id.split(':')[0] !== owner)
        return false;
      return true;
    })
    .sort(
      (a, b) =>
        a.scope.localeCompare(b.scope, 'en') ||
        a.kind.localeCompare(b.kind, 'en') ||
        a.id.localeCompare(b.id, 'en'),
    );
  if (offset && offset >= visible.length) throw new Refused('Stale context row offset');
  let used = 0;
  for (const row of visible.slice(offset, offset + limit)) {
    const size = Buffer.byteLength(jsonText(row));
    if (size > byteLimit) throw new Refused('Context row exceeds bounded metadata limit');
    if (used + size > byteLimit) break;
    rows.push(row);
    used += size;
  }
  const index = offset + rows.length;
  return { rows, total: visible.length, nextCursor: index < visible.length ? next(index) : null };
}
