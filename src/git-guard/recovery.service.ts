import fs from 'node:fs';
import path from 'node:path';
import {
  Refused,
  contained,
  digest,
  fileBytes,
  fileHash,
  jsonText,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import {
  checkAssets,
  verifyActivationContents,
  verifyInputs,
} from './activation-preflight.service.js';
import { ownLock, readLock, recoveryLock, releaseLock, stopped } from './coordination.service.js';
import { validateGitGuardActivation } from './git-guard.schema.js';
import type {
  GitGuardActivation,
  GitGuardActivationResult,
  Receipt,
  RecoverGitGuardInstallationOptions,
} from './git-guard.types.js';
import { runtimePolicy } from './policy.service.js';
import { readReceipt, receiptName } from './receipts.service.js';
import { nodeAvailable } from './repository.service.js';

function writeConfigLock(
  activation: GitGuardActivation,
  bytes: Buffer,
  receipt: Receipt,
  allowExisting: boolean,
): void {
  const filename = contained(activation.root, '.git/config.lock');
  if (fs.existsSync(filename)) {
    if (!allowExisting)
      throw new Refused(
        'Git config.lock already exists; a foreign/concurrent Git writer is preserved',
      );
    const hash = digest(fs.readFileSync(filename));
    if (
      ![
        digest(Buffer.alloc(0)),
        digest(Buffer.from(receipt.afterConfig, 'base64')),
        digest(Buffer.from(receipt.beforeConfig, 'base64')),
      ].includes(hash)
    )
      throw new Refused(
        'Git config.lock contains uncertain/intervening bytes; no recovery steals it',
      );
  } else fs.writeFileSync(filename, Buffer.alloc(0), { flag: 'wx', mode: 0o600 });
  const currentMode = fs.statSync(contained(activation.root, '.git/config')).mode & 0o777;
  fs.writeFileSync(filename, bytes);
  if (process.platform !== 'win32') fs.chmodSync(filename, currentMode);
}

export function finishReceipt(
  activation: GitGuardActivation,
  receipt: Receipt,
  mode: 'resume' | 'rollback',
  allowExistingConfigLock: boolean,
): GitGuardActivationResult {
  const root = activation.root,
    before = Buffer.from(receipt.beforeConfig, 'base64'),
    after = Buffer.from(receipt.afterConfig, 'base64');
  const actual = fileHash(root, '.git/config');
  if (actual !== digest(before) && actual !== digest(after))
    throw new Refused(
      'local Git configuration has intervening edits; recovery refuses to replace it',
    );
  if (mode === 'resume') {
    verifyInputs(activation);
    checkAssets(activation);
    nodeAvailable();
    if (digest(jsonText(runtimePolicy(root))) !== activation.policyHash)
      throw new Refused(
        'policy changed during guard recovery; preserve current choices and replan',
      );
    for (const item of receipt.modes) {
      const filename = contained(root, item.path),
        current = fs.statSync(filename).mode & 0o777;
      if (process.platform !== 'win32' && current !== item.before && current !== item.after)
        throw new Refused(`guard file permissions changed after setup: ${item.path}`);
      if (process.platform !== 'win32' && current !== item.after)
        fs.chmodSync(filename, item.after);
    }
  } else {
    verifyInputs(activation, true);
    checkAssets(activation, true);
  }
  const desired = mode === 'resume' ? after : before;
  if (actual !== digest(desired)) {
    writeConfigLock(activation, desired, receipt, allowExistingConfigLock);
    if (fileHash(root, '.git/config') !== actual)
      throw new Refused(
        'Git config changed before activation rename; preserve the journal/config.lock',
      );
    fs.renameSync(contained(root, '.git/config.lock'), contained(root, '.git/config'));
  } else if (fs.existsSync(contained(root, '.git/config.lock'))) {
    if (!allowExistingConfigLock)
      throw new Refused('foreign Git config.lock exists; recovery refuses');
    const hash = fileHash(root, '.git/config.lock');
    if (![digest(before), digest(after), digest(Buffer.alloc(0))].includes(hash!))
      throw new Refused('uncertain Git config.lock is preserved');
    fs.unlinkSync(contained(root, '.git/config.lock'));
  }
  if (mode === 'rollback') {
    for (const asset of [...activation.assets].reverse())
      if (asset.created && fileHash(root, asset.path) !== null) {
        if (fileHash(root, asset.path) !== asset.sha256)
          throw new Refused(`guard asset changed during rollback: ${asset.path}`);
        fs.unlinkSync(contained(root, asset.path));
      }
    for (const item of receipt.modes)
      if (
        !activation.assets.find((asset) => asset.path === item.path)!.created &&
        fs.existsSync(contained(root, item.path)) &&
        process.platform !== 'win32'
      ) {
        const current = fs.statSync(contained(root, item.path)).mode & 0o777;
        if (current !== item.before && current !== item.after)
          throw new Refused(`preserve changed guard permissions: ${item.path}`);
        if (current !== item.before) fs.chmodSync(contained(root, item.path), item.before);
      }
  } else if (!verifyActivationContents(activation))
    throw new Refused(
      'activation verification failed; current assets/config require explicit hooks recovery',
    );
  return {
    ok: true,
    state: mode === 'resume' ? 'active' : 'rolled-back',
    changed: true,
    journal: receiptName(activation),
  };
}

export function recoverGitGuardInstallation(
  options: RecoverGitGuardInstallationOptions,
): GitGuardActivationResult {
  const root = targetRoot(options.root);
  let activation = options.activation;
  const previous = readLock(root);
  if (!activation && previous?.kind === 'git-guard' && typeof previous.journal === 'string') {
    const value = JSON.parse(fileBytes(root, previous.journal)!.toString('utf8')) as Receipt;
    activation = value.activation;
  }
  if (!activation) {
    const directory = contained(root, '.git/stavel-guards');
    const candidates = fs.existsSync(directory)
      ? fs
          .readdirSync(directory)
          .filter((name) => /^activation-[a-f0-9]{64}\.json$/.test(name))
          .flatMap((name) => {
            const value = JSON.parse(
              fileBytes(root, `.git/stavel-guards/${name}`)!.toString('utf8'),
            ) as Receipt;
            return digest(Buffer.from(value.afterConfig ?? '', 'base64')) ===
              fileHash(root, '.git/config')
              ? [value.activation]
              : [];
          })
      : [];
    if (candidates.length !== 1)
      throw new Refused(
        'no unique current/pending guard activation receipt; inspect hooks ' +
          'or use the saved aligned plan',
      );
    activation = candidates[0]!;
  }
  validateGitGuardActivation(activation, root);
  const receipt = readReceipt(activation);
  if (!receipt) {
    if (
      options.mode === 'rollback' &&
      fileHash(root, '.git/config') === activation.beforeConfigHash &&
      !previous &&
      !fs.existsSync(contained(root, '.git/config.lock'))
    )
      return {
        ok: true,
        state: 'not-activated',
        changed: false,
        ...(options.dryRun ? { dryRun: true } : {}),
      };
    throw new Refused('guard activation journal is missing; refusing uncertain recovery');
  }
  if (
    previous &&
    (previous.kind !== 'git-guard' ||
      previous.activationId !== activation.id ||
      previous.journalChecksum !== receipt.checksum)
  )
    throw new Refused('another/uncertain writer owns recovery state');
  if (previous) stopped(previous.pid);
  const configHash = fileHash(root, '.git/config');
  if (
    ![activation.beforeConfigHash, digest(Buffer.from(receipt.afterConfig, 'base64'))].includes(
      configHash!,
    )
  )
    throw new Refused('intervening local Git config edits are preserved; recovery refuses');
  verifyInputs(activation, options.mode === 'rollback');
  checkAssets(activation, options.mode === 'rollback');
  if (!previous && fs.existsSync(contained(root, '.git/config.lock')))
    throw new Refused('foreign Git config.lock exists; recovery will not steal it');
  if (options.dryRun)
    return {
      ok: true,
      state: options.mode === 'resume' ? 'not-activated' : 'rolled-back',
      changed: false,
      dryRun: true,
      journal: receiptName(activation),
    };
  const guard = contained(root, recoveryLock);
  fs.mkdirSync(path.dirname(guard), { recursive: true });
  try {
    fs.writeFileSync(guard, jsonText({ pid: process.pid, activationId: activation.id }), {
      flag: 'wx',
    });
  } catch {
    throw new Refused('concurrent/uncertain guard recovery lock exists; no lock is stolen');
  }
  let ownedLock = false;
  try {
    ownLock(activation, receipt.checksum);
    ownedLock = true;
    const result = finishReceipt(activation, receipt, options.mode, Boolean(previous));
    releaseLock(activation);
    ownedLock = false;
    return result;
  } catch (error) {
    throw new Refused(
      'guard recovery stopped; private receipt and ' +
        (ownedLock ? 'owned writer/config locks' : 'original state') +
        ' retained: ' +
        (error as Error).message,
    );
  } finally {
    fs.unlinkSync(guard);
  }
}
