import fs from 'node:fs';
import {
  Refused,
  contained,
  digest,
  fileHash,
  jsonText,
} from '../filesystem/filesystem.service.js';
import { readLock } from './coordination.service.js';
import { names, validateGitGuardActivation } from './git-guard.schema.js';
import type { GitGuardActivation } from './git-guard.types.js';
import { inspectGitGuards } from './inspection.service.js';
import { runtimePolicy } from './policy.service.js';
import { readReceipt } from './receipts.service.js';
import {
  directoryEntries,
  executable,
  gitFacts,
  nodeAvailable,
  sameHookPath,
} from './repository.service.js';

export function verifyInputs(activation: GitGuardActivation, allowRemoved = false): void {
  for (const [name, hash] of Object.entries(activation.inputs)) {
    const actual = fileHash(activation.root, name);
    if (
      actual !== hash &&
      !(
        allowRemoved &&
        actual === null &&
        activation.assets.some((asset) => asset.path === name && asset.created)
      )
    )
      throw new Refused(`guard setup input changed; no activation/recovery overwrite: ${name}`);
  }
}

export function preflightGitGuardActivation(activation: GitGuardActivation): void {
  validateGitGuardActivation(activation);
  // Each preflight obtains its own current inspection; facts are not cached across effect boundaries.
  const report = inspectGitGuards({
    root: activation.root,
    config: {
      schemaVersion: 1,
      workflow: {
        gitProtection: {
          enabled: true,
          protectedBranches: ['main'],
          hooksPath: activation.hooksPath,
        },
      },
    },
  });
  if (report.git.state !== 'ordinary')
    throw new Refused(`guard activation unsupported: ${report.git.state}`);
  const current = fileHash(activation.root, '.git/config'),
    receipt = readReceipt(activation);
  if (
    current !== activation.beforeConfigHash &&
    (!receipt || current !== digest(Buffer.from(receipt.afterConfig, 'base64')))
  )
    throw new Refused('local Git config changed after guard preview; refuse stale activation');
  const conflict = report.issues.find((issue) =>
    /^(?:foreign-|inspection-refused)/.test(issue.code),
  );
  if (conflict) throw new Refused(conflict.message);
}

export function verifyActivationContents(activation: GitGuardActivation): boolean {
  try {
    validateGitGuardActivation(activation);
    verifyInputs(activation);
    if (digest(jsonText(runtimePolicy(activation.root))) !== activation.policyHash) return false;
    const facts = gitFacts(activation.root),
      receipt = readReceipt(activation);
    if (
      facts.state !== 'ordinary' ||
      !sameHookPath(activation.root, facts.effectiveHooksPath, activation.hooksPath)
    )
      return false;
    if (
      fileHash(activation.root, '.git/config') !== activation.beforeConfigHash &&
      (!receipt ||
        fileHash(activation.root, '.git/config') !==
          digest(Buffer.from(receipt.afterConfig, 'base64')))
    )
      return false;
    return activation.assets.every(
      (asset) =>
        fileHash(activation.root, asset.path) === asset.sha256 &&
        (!asset.executable || executable(activation.root, asset.path)),
    );
  } catch {
    return false;
  }
}

export function verifyGitGuardActivation(activation: GitGuardActivation): boolean {
  try {
    return (
      !(readLock(activation.root)?.kind === 'git-guard') &&
      !fs.existsSync(contained(activation.root, '.git/config.lock')) &&
      verifyActivationContents(activation)
    );
  } catch {
    return false;
  }
}

export function checkAssets(activation: GitGuardActivation, allowRemoved = false): void {
  const known = new Set([...names, 'ownership.json']);
  if (
    directoryEntries(activation.root, activation.hooksPath).some((name) => !known.has(name as any))
  )
    throw new Refused(
      'foreign files appeared in the owned hooks directory; ' +
        'preserve/integrate them before recovery',
    );
  for (const asset of activation.assets) {
    const actual = fileHash(activation.root, asset.path);
    if (actual !== asset.sha256 && !(allowRemoved && asset.created && actual === null))
      throw new Refused(
        `owned guard asset changed; refuse recovery overwrite/removal: ${asset.path}`,
      );
  }
}

export function finalPreflight(activation: GitGuardActivation): void {
  preflightGitGuardActivation(activation);
  verifyInputs(activation);
  checkAssets(activation);
  nodeAvailable();
  if (digest(jsonText(runtimePolicy(activation.root))) !== activation.policyHash)
    throw new Refused(
      'selected Git protection policy changed after preview; create a new aligned plan',
    );
}
