import { isDeepStrictEqual } from 'node:util';
import { taskCompletion } from './completion.service.js';
import { plain } from './work.schema.js';
import { Refused } from '../filesystem/filesystem.service.js';
import { requireTaskIntent } from './task-intent.service.js';
import { validateClaims } from './assessment.service.js';
import type { WorkItem, WorkUpdateInput } from './work.types.js';

/** Repeat independent trust and candidate checks for saved previews and uncertain writer recovery. */
export function guardClaimEffects(
  root: string,
  sourceFile: string,
  owner: string,
  prior: Record<string, unknown> | undefined,
  next: Record<string, unknown>,
  changes: ReadonlyMap<string, unknown>,
  association = false,
  interpretation = false,
) {
  if (!interpretation && !isDeepStrictEqual(prior?.legacyInterpretation, next.legacyInterpretation))
    throw new Refused('use reviewed legacy interpretation operation');
  if (
    prior?.associations !== undefined &&
    (!Array.isArray(prior.associations) ||
      prior.associations.some(
        (row) =>
          row && typeof row === 'object' && 'schemaVersion' in row && row.schemaVersion !== 1,
      ))
  )
    throw new Refused('unsupported association schema; upgrade before writing');
  if (
    prior &&
    !association &&
    ['associations', 'associationReview', 'externalIssues', 'tombstones'].some(
      (field) => !isDeepStrictEqual(prior[field], next[field]),
    )
  )
    throw new Refused('managed association edit requires reviewed work association operation');
  if (next.workType !== 'task' && next.workType !== 'defect') return;
  if (prior && isDeepStrictEqual(prior, next)) return;
  const completed = (next.status ?? next.coordinationStatus) === 'completed';
  if (completed && (prior?.status ?? prior?.coordinationStatus) !== 'completed' && prior) {
    requireTaskIntent(root, sourceFile, prior as WorkItem, next as WorkItem);
    if (next.workType === 'task') {
      const history = next.history;
      const event = Array.isArray(history) && history.at(-1);
      if (
        !Array.isArray(history) ||
        !plain(event) ||
        !plain(event.changes) ||
        event.changes.phase !== 'closed' ||
        !isDeepStrictEqual(history.slice(0, -1), prior.history) ||
        event.operation !== 'update' ||
        event.semanticAcceptance ||
        (!next.packetFile && next.phase !== 'closed')
      )
        throw new Refused('TASK completion requires an appended completion event');
      taskCompletion(
        prior as WorkItem,
        {
          ...event,
          capabilityId: owner,
          itemId: next.id,
          changes: event.changes,
        } as WorkUpdateInput,
      );
      for (const field of new Set([...Object.keys(prior), ...Object.keys(next)]))
        if (
          !['status', 'coordinationStatus', 'phase', 'history'].includes(field) &&
          !isDeepStrictEqual(prior[field], next[field])
        )
          throw new Refused('completion cannot change ' + field);
    }
  }
  if (!next.verification && !next.criteria && !next.integration && !next.activation && !completed)
    return;
  const inputs: Record<string, string | null> = {};
  validateClaims(root, owner, prior as WorkItem | undefined, next as WorkItem, inputs);
  for (const path of Object.keys(inputs))
    if (changes.has(path.normalize('NFC').toLowerCase()))
      throw new Refused('proof inputs cannot change during verification: ' + path);
}
