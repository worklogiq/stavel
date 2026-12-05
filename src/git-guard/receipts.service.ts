import fs from 'node:fs';
import {
  Refused,
  contained,
  digest,
  fileBytes,
  jsonText,
} from '../filesystem/filesystem.service.js';
import { plain } from './git-guard.schema.js';
import type { GitGuardActivation, Receipt } from './git-guard.types.js';

function desiredConfig(before: Buffer, activation: GitGuardActivation): Buffer {
  const value = activation.hooksPath.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return Buffer.concat([
    before,
    Buffer.from(
      (before.length && before[before.length - 1] !== 10 ? '\n' : '') +
        '\n# Stavel-owned local hook activation ' +
        activation.id +
        '\n[core]\n\thooksPath = "' +
        value +
        '"\n',
    ),
  ]);
}

export const receiptName = (activation: GitGuardActivation) =>
  `.git/stavel-guards/activation-${activation.id}.json`;

function receiptChecksum(receipt: Receipt): string {
  return digest(jsonText({ ...receipt, checksum: '' }));
}

export function readReceipt(activation: GitGuardActivation): Receipt | undefined {
  const bytes = fileBytes(activation.root, receiptName(activation));
  if (!bytes) return undefined;
  let receipt: Receipt;
  try {
    receipt = JSON.parse(bytes.toString('utf8'));
  } catch {
    throw new Refused('guard activation journal is invalid JSON');
  }
  if (
    !plain(receipt) ||
    receipt.schemaVersion !== 1 ||
    receipt.kind !== 'stavel-git-guard-receipt' ||
    receipt.checksum !== receiptChecksum(receipt) ||
    jsonText(receipt.activation) !== jsonText(activation) ||
    !Array.isArray(receipt.modes)
  )
    throw new Refused('guard activation journal checksum/identity mismatch');
  const before = Buffer.from(receipt.beforeConfig, 'base64'),
    after = Buffer.from(receipt.afterConfig, 'base64');
  if (
    digest(before) !== activation.beforeConfigHash ||
    !after.equals(desiredConfig(before, activation)) ||
    receipt.modes.length !== activation.assets.length ||
    new Set(receipt.modes.map((mode) => mode.path)).size !== receipt.modes.length ||
    receipt.modes.some(
      (mode) =>
        !activation.assets.some((asset) => asset.path === mode.path) ||
        !Number.isInteger(mode.before) ||
        !Number.isInteger(mode.after) ||
        mode.before < 0 ||
        mode.after > 0o777,
    )
  )
    throw new Refused('guard activation journal snapshots are not the selected effects');
  return receipt;
}

export function receiptFor(activation: GitGuardActivation): Receipt {
  const before = fileBytes(activation.root, '.git/config')!;
  if (digest(before) !== activation.beforeConfigHash)
    throw new Refused('local Git configuration changed; no activation bytes were prepared');
  const modes = activation.assets.map((asset) => {
    const before = fs.statSync(contained(activation.root, asset.path)).mode & 0o777;
    return {
      path: asset.path,
      before,
      after:
        asset.executable && process.platform !== 'win32'
          ? before | ((before & 0o444) >> 2) | 0o100
          : before,
    };
  });
  const receipt: Receipt = {
    schemaVersion: 1,
    kind: 'stavel-git-guard-receipt',
    checksum: '',
    activation,
    beforeConfig: before.toString('base64'),
    afterConfig: desiredConfig(before, activation).toString('base64'),
    modes,
  };
  receipt.checksum = receiptChecksum(receipt);
  return receipt;
}
