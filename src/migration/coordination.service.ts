import fs from 'node:fs';
import path from 'node:path';
import { Refused, contained, jsonText, readJson } from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';

export const writerLockName = '.stavel/runtime/writer.lock';

export const recoveryLockName = '.stavel/runtime/migration-recovery.lock';

export function writerStopped(pid: unknown): void {
  if (typeof pid !== 'number' || !Number.isInteger(pid) || pid <= 0)
    throw new Refused('uncertain writer identity; cannot prove writer stopped');
  if (pid === process.pid) return; // Explicit synchronous recovery after this caller observed a failure.
  try {
    process.kill(pid, 0);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ESRCH') return;
    throw new Refused(`cannot prove writer stopped: ${(error as Error).message}`);
  }
  throw new Refused('matching migration writer is still running; concurrent recovery refused');
}

export function migrationLock(
  root: string,
  plan: MigrationPlan,
  journal: string,
  recovering = false,
): void {
  const name = contained(root, writerLockName);
  fs.mkdirSync(path.dirname(name), { recursive: true });
  if (fs.existsSync(name)) {
    if (recovering) {
      const lock = readJson<{ kind?: string; planId?: string; journal?: string; pid?: number }>(
        name,
      );
      if (lock.kind === 'migration' && lock.planId === plan.id && lock.journal === journal) {
        writerStopped(lock.pid);
        return;
      }
    }
    throw new Refused(
      'another writer or uncertain writer lock exists; inspect and use explicit recovery',
    );
  }
  fs.writeFileSync(
    name,
    jsonText({
      schemaVersion: 1,
      kind: 'migration',
      planId: plan.id,
      journal,
      pid: process.pid,
      ...(plan.operations.some((op) => op.path === '.stavel-config/activation.json')
        ? { promotion: true }
        : {}),
    }),
    { flag: 'wx' },
  );
}

export function releaseMigrationLock(root: string, plan: MigrationPlan, journal: string): void {
  const name = contained(root, writerLockName);
  const lock = readJson<{ kind?: string; planId?: string; journal?: string }>(name);
  if (lock.kind !== 'migration' || lock.planId !== plan.id || lock.journal !== journal)
    throw new Refused('writer lock changed; explicit recovery required');
  fs.unlinkSync(name);
}
