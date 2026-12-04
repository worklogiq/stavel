import fs from 'node:fs';
import path from 'node:path';
import { Refused, contained, fileBytes, jsonText } from '../filesystem/filesystem.service.js';
import { plain } from './git-guard.schema.js';
import type { GitGuardActivation } from './git-guard.types.js';
import { receiptName } from './receipts.service.js';

export const writerLock = '.stavel/runtime/writer.lock';

export const recoveryLock = '.stavel/runtime/git-guard-recovery.lock';

export function stopped(pid: unknown): void {
  if (typeof pid !== 'number' || !Number.isInteger(pid) || pid <= 0)
    throw new Refused('uncertain guard writer identity; no lock is stolen');
  if (pid === process.pid) return;
  try {
    process.kill(pid, 0);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ESRCH') return;
    throw new Refused('cannot establish that the guard writer stopped');
  }
  throw new Refused('guard writer is still running; concurrent recovery is refused');
}

export function readLock(root: string): Record<string, unknown> | undefined {
  const bytes = fileBytes(root, writerLock);
  if (!bytes) return undefined;
  try {
    const value: unknown = JSON.parse(bytes.toString('utf8'));
    if (!plain(value)) throw new Error();
    return value;
  } catch {
    throw new Refused('uncertain repository writer lock; preserve it for explicit inspection');
  }
}

export function ownLock(activation: GitGuardActivation, checksum: string): { created: boolean } {
  const previous = readLock(activation.root);
  if (previous) {
    if (
      previous.kind !== 'git-guard' ||
      previous.activationId !== activation.id ||
      previous.journalChecksum !== checksum
    )
      throw new Refused('another or uncertain repository writer lock exists; guard effects refuse');
    stopped(previous.pid);
    return { created: false };
  }
  const destination = contained(activation.root, writerLock);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(
    destination,
    jsonText({
      schemaVersion: 1,
      kind: 'git-guard',
      activationId: activation.id,
      journal: receiptName(activation),
      journalChecksum: checksum,
      pid: process.pid,
    }),
    { flag: 'wx' },
  );
  return { created: true };
}

export function releaseLock(activation: GitGuardActivation): void {
  const lock = readLock(activation.root);
  if (!lock || lock.kind !== 'git-guard' || lock.activationId !== activation.id)
    throw new Refused('guard writer lock changed; retain journal and inspect before recovery');
  fs.unlinkSync(contained(activation.root, writerLock));
}
