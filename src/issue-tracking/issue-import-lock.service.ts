import type { MigrationPlan } from '../framework.types.js';
import { Refused, digest, jsonText } from '../filesystem/filesystem.service.js';
import { plain } from '../work/work.schema.js';

// Only the importer or an already checked, interrupted local journal may compose these deltas.
const pending = new WeakMap<object, () => void>();
export function importedEffect(operations: object) {
  const verify = pending.get(operations);
  if (verify) verify();
  return !!verify;
}

export function checkedImport<T>(plan: MigrationPlan, verify: () => void, run: () => T): T {
  if (!importJournal(plan)) throw new Refused('missing issue import marker');
  pending.set(plan.operations, verify);
  try {
    return run();
  } finally {
    pending.delete(plan.operations);
  }
}
export function importJournal(plan: MigrationPlan) {
  const marker = plan.decisions?.issueImport;
  if (marker === undefined) return false;
  if (
    !plain(marker) ||
    marker.version !== 1 ||
    ![marker.comparison, marker.decisions].every(
      (hash) => typeof hash === 'string' && /^[a-f0-9]{64}$/.test(hash),
    ) ||
    marker.operations !== digest(jsonText(plan.operations)) ||
    plan.successorSelection ||
    plan.gitGuardActivation ||
    plan.operations.some((o) => !['create', 'update'].includes(o.kind))
  )
    throw new Refused('invalid import journal boundaries');
  return true;
}
