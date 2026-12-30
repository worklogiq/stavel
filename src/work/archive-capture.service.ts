import { Refused, digest, fileBytes, jsonText } from '../filesystem/filesystem.service.js';
import { verifyDefectHistory } from './defect.service.js';
import { fingerprint } from '../idea/identity.service.js';
import { ownerReference } from './references.service.js';
import { plain } from './work.schema.js';
import type { WorkReport, ProjectedWorkFiles } from './work.types.js';

/** Verify original intent even when a promoted task owns the current work authority. */
export function archiveCaptureSource(
  report: WorkReport,
  entry: WorkReport['items'][number],
  inputs: Record<string, string | null>,
  projected?: ProjectedWorkFiles,
): { id: string; path: string } | undefined {
  const capture = entry.item.capture;
  if (capture === undefined && entry.item.workType === 'defect')
    throw new Refused('defect requires a preserved original capture');
  if (capture === undefined) return;
  const name = ownerReference(
    report.target,
    entry.sourceFile,
    typeof entry.item.sourceIdea === 'string' ? entry.item.sourceIdea : entry.item.record,
  );
  const bytes =
    projected && Object.hasOwn(projected, name)
      ? Buffer.from(projected[name]!)
      : fileBytes(report.target, name);
  if (!bytes) throw new Refused(`original capture source is unavailable: ${name}`);
  const blocks = [
    ...bytes.toString('utf8').matchAll(/<!-- stavel:(?:idea|task|defect)\r?\n([\s\S]*?)\r?\n-->/g),
  ];
  if (blocks.length !== 1)
    throw new Refused(
      `${name}: original capture requires one unambiguous original-text identity block`,
    );
  let payload: unknown;
  try {
    payload = JSON.parse(blocks[0]![1]!);
  } catch {
    throw new Refused(`${name}: original capture identity is invalid JSON`);
  }
  if (
    !plain(capture) ||
    capture.schemaVersion !== 1 ||
    typeof capture.ownerId !== 'string' ||
    !capture.ownerId.trim() ||
    typeof capture.capturedAt !== 'string' ||
    !Number.isFinite(Date.parse(capture.capturedAt)) ||
    ((entry.item.workType === 'idea' || entry.item.sourceIdea !== undefined) &&
      !blocks[0]![0].startsWith('<!-- stavel:idea')) ||
    (entry.item.workType === 'task' &&
      entry.item.sourceIdea === undefined &&
      !blocks[0]![0].startsWith('<!-- stavel:task')) ||
    (entry.item.workType === 'defect' &&
      (!blocks[0]![0].startsWith('<!-- stavel:defect') || !capture.payloadSha256)) ||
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
    (capture.payloadSha256 !== undefined && digest(jsonText(payload)) !== capture.payloadSha256) ||
    fingerprint(payload.originalText, payload.title, payload.source) !== capture.fingerprint
  )
    throw new Refused(
      `${name}: capture identity/source differs from canonical work; use an explicitly preserving repair`,
    );
  verifyDefectHistory(entry.item, payload);
  inputs[name] = projected && Object.hasOwn(projected, name) ? null : digest(bytes);
  return { id: entry.item.id, path: name };
}
