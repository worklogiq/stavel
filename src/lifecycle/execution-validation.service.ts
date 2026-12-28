import { Refused, relativeName } from '../filesystem/filesystem.service.js';

import type { SliceExecution } from './lifecycle.types.js';
import { validateSourceReference } from './source-reference.service.js';

export const safeId = (id: string): string => {
  if (typeof id !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(id))
    throw new Refused(
      `expected portable delivery identity (letters, numbers, underscore or hyphen): ${id}`,
    );
  return id;
};

export const plain = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export const meaningful = (value: unknown): value is string =>
  typeof value === 'string' && !!value.trim();

export const sha256 = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);

export function validateReferenceHistory(value: unknown): void {
  if (value === undefined) return;
  if (!Array.isArray(value)) throw new Refused('unsupported archive reference history');
  for (const event of value) {
    if (
      !plain(event) ||
      event.kind !== 'archive-reference-rebase' ||
      Object.hasOwn(event, 'packetId') === Object.hasOwn(event, 'workId') ||
      !Array.isArray(event.changes)
    )
      throw new Refused('unsupported archive reference history event');
    if (Object.hasOwn(event, 'packetId')) safeId(event.packetId as string);
    else if (
      !meaningful(event.workId) ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(event.workId) ||
      !meaningful(event.workOwnerId) ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(event.workOwnerId)
    )
      throw new Refused('invalid archive work identity');
    for (const change of event.changes) {
      if (!plain(change)) throw new Refused('invalid archive reference history change');
      for (const source of [change.from, change.to]) {
        if (!plain(source) || !sha256(source.sha256))
          throw new Refused('invalid archive reference history checksum');
        relativeName(source.path as string);
      }
    }
  }
}

export function validateExecution(value: SliceExecution, packetId: string, sliceId: string): void {
  if (
    !plain(value) ||
    ![1, 2].includes(value.schemaVersion) ||
    value.packetId !== packetId ||
    value.sliceId !== sliceId ||
    !['planned', 'in-progress', 'complete', 'cancelled'].includes(value.status) ||
    !Array.isArray(value.evidence) ||
    value.evidence.some((item) => !meaningful(item)) ||
    !Array.isArray(value.checks) ||
    !value.checks.length
  )
    throw new Refused('invalid or mismatched slice execution identity/state/evidence');
  const ids = new Set<string>();
  for (const check of value.checks) {
    if (
      !plain(check) ||
      !meaningful(check.id) ||
      !['passed', 'failed', 'skipped', 'unavailable'].includes(check.state) ||
      typeof check.required !== 'boolean' ||
      !meaningful(check.evidence) ||
      !meaningful(check.description) ||
      ids.has(check.id)
    )
      throw new Refused('invalid or duplicated execution check/description');
    ids.add(check.id);
  }
  if (
    value.review !== undefined &&
    (!plain(value.review) ||
      !['passed', 'required'].includes(value.review.state) ||
      !meaningful(value.review.source))
  )
    throw new Refused('invalid semantic review record');
  if (value.result !== undefined && !meaningful(value.result))
    throw new Refused('invalid execution result');
  if (
    value.sourceHashes !== undefined &&
    (!plain(value.sourceHashes) || Object.values(value.sourceHashes).some((hash) => !sha256(hash)))
  )
    throw new Refused('invalid execution evidence hashes');
  validateReferenceHistory(value.referenceHistory);
  if (value.sourceReferences !== undefined) {
    if (value.schemaVersion !== 2 || !plain(value.sourceReferences))
      throw new Refused('unsupported execution source references');
    for (const reference of Object.values(value.sourceReferences))
      validateSourceReference(reference);
  }
  if (
    value.status === 'complete' &&
    (!meaningful(value.result) ||
      !value.evidence.length ||
      value.checks.some((check) => check.required && check.state !== 'passed') ||
      value.review?.state !== 'passed')
  )
    throw new Refused(
      'completion requires result, existing evidence, all required ' +
        'checks passed and actual philosophy/semantic review',
    );
  if (value.status === 'cancelled' && !meaningful(value.result))
    throw new Refused('cancellation requires actual reason');
}

export function decodeExecution(text: string): SliceExecution {
  const blocks = [...text.matchAll(/<!-- stavel:execution\s*\n([\s\S]*?)\n-->/g)];
  if (blocks.length !== 1)
    throw new Refused(
      'slice requires exactly one machine-readable execution block; ' +
        'migrate provisional records explicitly',
    );
  let value: SliceExecution;
  try {
    value = JSON.parse(blocks[0][1]);
  } catch {
    throw new Refused('invalid slice execution block');
  }
  return value;
}

export function parseExecution(text: string, packetId: string, sliceId: string): SliceExecution {
  const value = decodeExecution(text);
  validateExecution(value, packetId, sliceId);
  return value;
}
