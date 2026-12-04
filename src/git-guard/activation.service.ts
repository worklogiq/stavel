import fs from 'node:fs';
import path from 'node:path';
import {
  Refused,
  contained,
  digest,
  fileHash,
  jsonText,
} from '../filesystem/filesystem.service.js';
import { finalPreflight, verifyGitGuardActivation } from './activation-preflight.service.js';
import { ownLock, readLock, releaseLock } from './coordination.service.js';
import { validateGitGuardActivation } from './git-guard.schema.js';
import type {
  GitGuardActivation,
  GitGuardActivationOptions,
  GitGuardActivationResult,
} from './git-guard.types.js';
import { readReceipt, receiptFor, receiptName } from './receipts.service.js';
import { finishReceipt, recoverGitGuardInstallation } from './recovery.service.js';

export function activateGitGuards(
  activation: GitGuardActivation,
  options: GitGuardActivationOptions = {},
): GitGuardActivationResult {
  validateGitGuardActivation(activation);
  const pending = readLock(activation.root),
    saved = readReceipt(activation);
  if (pending?.kind === 'git-guard' && pending.activationId === activation.id)
    return recoverGitGuardInstallation({
      root: activation.root,
      mode: 'resume',
      activation,
      dryRun: options.dryRun,
    });
  finalPreflight(activation);
  if (verifyGitGuardActivation(activation))
    return {
      ok: true,
      state: 'active',
      changed: false,
      ...(options.dryRun ? { dryRun: true } : {}),
    };
  if (options.dryRun) return { ok: true, state: 'not-activated', changed: false, dryRun: true };
  if (fs.existsSync(contained(activation.root, '.git/config.lock')))
    throw new Refused('foreign Git config.lock exists; activation will not claim or steal it');
  const receipt = saved ?? receiptFor(activation),
    lock = ownLock(activation, receipt.checksum),
    journal = contained(activation.root, receiptName(activation));
  let journalSaved = Boolean(saved),
    configLockCreated = false;
  try {
    finalPreflight(activation);
    const configLock = contained(activation.root, '.git/config.lock');
    fs.writeFileSync(configLock, Buffer.alloc(0), { flag: 'wx', mode: 0o600 });
    configLockCreated = true;
    if (!saved) {
      fs.mkdirSync(path.dirname(journal), { recursive: true });
      fs.writeFileSync(journal, jsonText(receipt), { flag: 'wx', mode: 0o600 });
      journalSaved = true;
    }
    const result = finishReceipt(activation, receipt, 'resume', true);
    releaseLock(activation);
    return result;
  } catch (error) {
    if (!journalSaved || !configLockCreated) {
      if (
        configLockCreated &&
        fileHash(activation.root, '.git/config.lock') === digest(Buffer.alloc(0))
      )
        fs.unlinkSync(contained(activation.root, '.git/config.lock'));
      if (lock.created) releaseLock(activation);
    }
    throw new Refused(
      'Git guard activation incomplete; owned files may remain. ' +
        (journalSaved
          ? 'Run stavel hooks resume or hooks rollback; the private Git ' +
            'journal/config lock is retained.'
          : 'No activation config was written; inspect and create a new preserving preview.') +
        ' ' +
        (error as Error).message,
    );
  }
}
