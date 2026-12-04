import { assembleManagedSkillExport } from '../export/managed-export.service.js';
import {
  Refused,
  contained,
  digest,
  fileBytes,
  fileHash,
  jsonText,
  relativeName,
} from '../filesystem/filesystem.service.js';
import { resolve } from './choices.service.js';
import { choicesPath } from './managed-skills.defaults.js';
import {
  assertExactCase,
  inventory,
  object,
  parse,
  receiptPath,
  validateReceipt,
} from './managed-skills.schema.js';
import type {
  ManagedSkillInstallation,
  ManagedSkillReceipt,
  ManagedSkillsInspection,
  ManagedSkillsOptions,
} from './managed-skills.types.js';
import { readManagedSkillsRecovery } from './recovery.service.js';

/** Inspection proves bytes and ownership only. Host loading and invocation remain unverified. */
export function inspectManagedSkills(options: ManagedSkillsOptions = {}): ManagedSkillsInspection {
  const selected = resolve(options);
  const source = assembleManagedSkillExport(options);
  const { root, scope, choices, chosen, names, inputRequired } = selected;
  const installations = chosen.map((host) => {
    const name = names[host]!;
    const record = receiptPath(host);
    const findings: string[] = [];
    assertExactCase(root, record);
    let receipt: ManagedSkillReceipt | null = null;
    let state: ManagedSkillInstallation['state'];
    const bytes = fileBytes(root, record);
    const actual = inventory(root, name);
    if (bytes !== null) {
      try {
        receipt = validateReceipt(parse(bytes, record), root, scope, host, name);
        const manifestBytes = fileBytes(root, `${name}/assets/manifest.json`);
        if (manifestBytes && digest(manifestBytes) === receipt.exportManifestHash) {
          const manifest = parse(manifestBytes, 'owned export manifest');
          const owned = Object.fromEntries(
            Object.entries(receipt.files).filter(([file]) => file !== 'assets/manifest.json'),
          );
          if (
            !object(manifest) ||
            manifest.product !== 'stavel' ||
            manifest.framework_version !== receipt.frameworkVersion ||
            manifest.profile_version !== receipt.profileVersion ||
            jsonText(manifest.files) !== jsonText(owned)
          )
            throw new Refused(
              'receipt owned-file inventory disagrees with its unchanged export manifest',
            );
        }
      } catch (error) {
        findings.push((error as Error).message);
      }
      if (!receipt || findings.length) {
        receipt = null;
        state = 'conflict';
      } else {
        for (const [file, hash] of Object.entries(receipt.files)) {
          if (fileHash(root, `${name}/${file}`) !== hash)
            findings.push(`owned file modified or missing: ${file}`);
        }
        state = findings.length
          ? 'conflict'
          : receipt.sourceFingerprint === source.fingerprint
            ? 'ready'
            : 'stale';
      }
    } else if (actual.length) {
      state = actual.includes('assets/manifest.json') ? 'legacy' : 'foreign';
      findings.push('no managed ownership receipt; explicit import is not supported');
    } else {
      // Removal deliberately retains directories. The exhaustive inventory above
      // proves that an empty tree has no files, links or unsupported entries to
      // take over; installing into it preserves every existing directory.
      state = 'missing';
    }
    const additions = actual.filter((file) => !receipt || !Object.hasOwn(receipt.files, file));
    return {
      host,
      destination: name,
      absoluteDestination: contained(root, name),
      receiptPath: record,
      state,
      receipt,
      findings,
      additions,
      discovery: 'unverified' as const,
      invocation: 'unverified' as const,
    };
  });
  let recovery: ManagedSkillsInspection['recovery'] = null;
  const lockBytes = fileBytes(root, '.stavel/runtime/writer.lock');
  if (lockBytes) {
    const lock = parse(lockBytes, 'writer lock');
    if (
      object(lock) &&
      lock.kind === 'migration' &&
      typeof lock.journal === 'string' &&
      typeof lock.planId === 'string'
    ) {
      recovery = {
        journal: relativeName(lock.journal),
        planId: lock.planId,
        managedPlanAvailable: false,
      };
      try {
        const retained = readManagedSkillsRecovery({ root, journal: recovery.journal });
        if (retained.plan.id !== lock.planId)
          throw new Refused('writer identity does not match managed recovery journal');
        recovery.managedPlanAvailable = true;
      } catch (error) {
        recovery.finding = `Managed journal recovery context is unavailable: ${(error as Error).message}`;
      }
    }
  }
  return {
    root,
    scope,
    sourceRoot: source.root,
    frameworkVersion: source.version,
    sourceFingerprint: source.fingerprint,
    hosts: chosen,
    inputRequired,
    choicesPath,
    choices,
    installations,
    recovery,
    notes: [
      'File integrity does not prove host discovery or a successful skill invocation.',
      'Other host-managed, enterprise or plugin installations and their effective ' +
        'precedence are not queried.',
    ],
  };
}
