import { digest, jsonText, Refused, targetRoot } from '../filesystem/filesystem.service.js';
import type { MigrationPlan, PlanOperation } from '../framework.types.js';
import { parsePhilosophyLock, philosophyLockPath } from './philosophy-lock.service.js';
import { philosophyLockOwnership, philosophyOwnership } from './philosophy-ownership.service.js';

const payload = ({ id: _id, ...operation }: PlanOperation): string => jsonText(operation);
const key = (name: string): string => name.normalize('NFC').toLowerCase();

/** Generic augmentation cannot introduce or alter effects on existing or newly accepted pack paths. */
export function assertPhilosophyPlanPreservation(
  before: MigrationPlan,
  after: MigrationPlan,
): void {
  if (targetRoot(before.root) !== targetRoot(after.root))
    throw new Refused('initialization augmentation changed the repository root');
  const owned = new Set([...philosophyOwnership(before.root).paths].map(key));
  const pending = before.operations.find((operation) => operation.path === philosophyLockPath);
  if (pending) {
    if (!pending.content || pending.kind === 'delete')
      throw new Refused('initialization cannot remove an accepted philosophy lock');
    const bytes = Buffer.from(pending.content, 'base64');
    if (digest(bytes) !== pending.afterHash)
      throw new Refused('pending philosophy lock hash changed');
    for (const name of philosophyLockOwnership(parsePhilosophyLock(bytes)).paths)
      owned.add(key(name));
  }
  const protectedOperation = (operation: PlanOperation): boolean =>
    owned.has(key(operation.path)) || Boolean(operation.from && owned.has(key(operation.from)));
  for (const operation of [...before.operations, ...after.operations].filter(protectedOperation)) {
    const original = before.operations.find((item) => key(item.path) === key(operation.path));
    const final = after.operations.find((item) => key(item.path) === key(operation.path));
    if (!original || !final || payload(original) !== payload(final))
      throw new Refused(
        `generic initialization cannot change a pack-owned operation: ${operation.path}`,
      );
  }
}
