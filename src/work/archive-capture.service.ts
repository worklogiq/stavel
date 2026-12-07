import { Refused, digest, fileBytes } from '../filesystem/filesystem.service.js';
import { fingerprint } from '../idea/identity.service.js';
import { ownerReference } from './references.service.js';
import { plain } from './work.schema.js';
import type { WorkReport } from './work.types.js';

/** Verify original intent even when a promoted task owns the current work authority. */
export function archiveCaptureSource(
  report: WorkReport,
  entry: WorkReport['items'][number],
  inputs: Record<string, string | null>,
): { id: string; path: string } | undefined {
  const capture = entry.item.capture;
  if (capture === undefined) return;
  const name = ownerReference(
    report.target,
    entry.sourceFile,
    typeof entry.item.sourceIdea === 'string' ? entry.item.sourceIdea : entry.item.record,
  );
  const bytes = fileBytes(report.target, name);
  if (!bytes) throw new Refused(`original capture source is unavailable: ${name}`);
  const blocks = [
    ...bytes.toString('utf8').matchAll(/<!-- stavel:(?:idea|task)\r?\n([\s\S]*?)\r?\n-->/g),
  ];
  if (blocks.length !== 1)
    throw new Refused(`${name}: original capture requires one unambiguous identity block`);
  let payload: unknown;
  try {
    payload = JSON.parse(blocks[0]![1]!);
  } catch {
    throw new Refused(`${name}: original capture identity is invalid JSON`);
  }
  if (
    !plain(capture) ||
    capture.schemaVersion !== 1 ||
    !plain(payload) ||
    payload.schemaVersion !== 1 ||
    payload.id !== entry.item.id ||
    payload.capabilityId !== entry.capabilityId ||
    payload.ownerId !== capture.ownerId ||
    payload.source !== capture.source ||
    payload.capturedAt !== capture.capturedAt ||
    payload.requestId !== capture.requestId ||
    typeof payload.originalText !== 'string' ||
    typeof payload.title !== 'string' ||
    typeof payload.source !== 'string' ||
    fingerprint(payload.originalText, payload.title, payload.source) !== capture.fingerprint
  )
    throw new Refused(
      `${name}: capture identity/source differs from canonical work; use an explicitly preserving repair`,
    );
  inputs[name] = digest(bytes);
  return { id: entry.item.id, path: name };
}
