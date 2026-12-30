import path from 'node:path';
import { Refused, contained, fileBytes, jsonText } from '../filesystem/filesystem.service.js';
import type { WorkReport } from '../work/work.types.js';
import type {
  CaptureIdentity,
  IdeaCaptureOptions,
  IdeaCaptureResult,
  IdeaPayload,
} from './idea.types.js';
import { fingerprint } from './identity.service.js';
import { plain } from './policy.service.js';

function sourceName(root: string, statusFile: string, reference: string): string {
  if (
    typeof reference !== 'string' ||
    !reference ||
    /^[\\/]|^[a-z][a-z0-9+.-]*:/i.test(reference) ||
    /[\0\r\n]/.test(reference)
  )
    throw new Refused('invalid original idea record reference');
  const result = path.posix.normalize(path.posix.join(path.posix.dirname(statusFile), reference));
  contained(root, result);
  return result;
}

export function existingRequest(
  root: string,
  report: WorkReport,
  requestId: string,
  originalText: string,
  title: string,
  source: string,
  options: IdeaCaptureOptions,
): IdeaCaptureResult | undefined {
  const matches = report.items.filter(
    (entry) => plain(entry.item.capture) && entry.item.capture.requestId === requestId,
  );
  if (matches.length > 1)
    throw new Refused(
      'capture request ID is duplicated in work records; resolve its authoritative identity before retrying',
    );
  const match = matches[0];
  if (!match) return;
  const capture = match.item.capture as unknown as CaptureIdentity;
  if (
    capture.schemaVersion !== 1 ||
    typeof capture.fingerprint !== 'string' ||
    typeof capture.ownerId !== 'string'
  )
    throw new Refused('capture request identity is invalid; do not overwrite it through retry');
  if (
    (options.capabilityId !== undefined && options.capabilityId !== match.capabilityId) ||
    (options.ownerId !== undefined && options.ownerId !== capture.ownerId)
  )
    throw new Refused(
      'capture request ID conflicts with the recorded owner; retries do not move existing ideas',
    );
  const recordPath = sourceName(
    root,
    match.sourceFile,
    typeof match.item.sourceIdea === 'string' ? match.item.sourceIdea : match.item.record,
  );
  const bytes = fileBytes(root, recordPath);
  if (!bytes) throw new Refused(`captured original idea record is unavailable: ${recordPath}`);
  const blocks = [
    ...bytes
      .toString('utf8')
      .matchAll(
        new RegExp(
          `<!-- stavel:${options.captureKind ?? 'idea'}\\r?\\n([\\s\\S]*?)\\r?\\n-->`,
          'g',
        ),
      ),
  ];
  if (blocks.length !== 1)
    throw new Refused(
      'captured idea requires one original-text identity block; do not overwrite an ambiguous record',
    );
  let payload: IdeaPayload;
  try {
    payload = JSON.parse(blocks[0][1]) as IdeaPayload;
  } catch {
    throw new Refused('captured original idea identity is invalid JSON');
  }
  if (
    !payload ||
    payload.schemaVersion !== 1 ||
    payload.id !== match.item.id ||
    payload.requestId !== requestId ||
    payload.capabilityId !== match.capabilityId ||
    payload.ownerId !== capture.ownerId ||
    typeof payload.originalText !== 'string' ||
    typeof payload.title !== 'string' ||
    typeof payload.source !== 'string' ||
    fingerprint(payload.originalText, payload.title, payload.source) !== capture.fingerprint ||
    payload.source !== capture.source ||
    payload.capturedAt !== capture.capturedAt
  )
    throw new Refused(
      'captured original idea identity changed; an idempotent retry cannot replace it',
    );
  if (options.captureKind === 'defect' && jsonText(payload.details) !== jsonText(options.defect))
    throw new Refused('defect request ID conflicts with original report');
  if (
    options.captureKind === 'task' &&
    (payload.outcome !== options.outcome ||
      jsonText(payload.acceptance) !== jsonText(options.acceptance))
  )
    throw new Refused('task request ID conflicts with outcome or acceptance');
  if (
    payload.originalText !== originalText ||
    (options.title !== undefined && payload.title !== title) ||
    (options.source !== undefined && payload.source !== source)
  )
    throw new Refused(
      'capture request ID conflicts with the existing original text, title or source',
    );
  return {
    state: 'existing',
    root,
    questions: [],
    id: match.item.id,
    recordPath: match.item.archive
      ? sourceName(root, match.sourceFile, match.item.record)
      : recordPath,
    ...(match.item.archive && sourceName(root, match.sourceFile, match.item.record) !== recordPath
      ? { sourceRecordPath: recordPath }
      : {}),
    capabilityId: match.capabilityId,
    ownerId: capture.ownerId,
  };
}
