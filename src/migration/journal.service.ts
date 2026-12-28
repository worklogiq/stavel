import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  Refused,
  assertNoLinks,
  contained,
  fileHash,
  jsonText,
  readJson,
  relativeName,
  targetRoot,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import type { MigrationJournal, MigrationPlan } from '../framework.types.js';
import { loadManifest } from '../inspection/manifest.service.js';
import { preflightSourceInventories } from '../effects/source-inventory.service.js';
import { validatePlan } from '../planning/plan-validation.service.js';
import { recoveryLockName, writerLockName } from './coordination.service.js';
import type { Journal } from './migration.types.js';
import { encodedHash, plannedAfter, recoveryContext, snapshotHash } from './snapshot.service.js';

export function journalDestination(root: string, journalName: string): string {
  const destination = contained(root, journalName);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  assertNoLinks(destination);
  if (fs.existsSync(destination) && !fs.lstatSync(destination).isFile())
    throw new Refused('migration journal destination is not a regular file');
  return destination;
}

export function saveJournal(root: string, journalName: string, journal: MigrationJournal): void {
  const destination = journalDestination(root, journalName);
  const temporary = `${destination}.tmp-${crypto.randomBytes(6).toString('hex')}`;
  assertNoLinks(temporary);
  try {
    fs.writeFileSync(temporary, jsonText(journal), { flag: 'wx' });
    fs.renameSync(temporary, destination);
  } finally {
    if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
  }
}

export function validateJournalLocation(plan: MigrationPlan, journalName: string): void {
  const key = (name: string) => name.normalize('NFC').toLowerCase();
  const journal = key(journalName);
  if (journal === key(writerLockName) || journal === key(recoveryLockName))
    throw new Refused('journal collides with a runtime writer/recovery lock');
  const planned = plan.operations.flatMap((operation) => [
    operation.path,
    ...(operation.from ? [operation.from] : []),
  ]);
  for (const filename of planned) {
    const name = key(filename);
    if (journal === name || journal.startsWith(`${name}/`) || name.startsWith(`${journal}/`))
      throw new Refused(`journal collides with a planned file: ${filename}`);
  }
}

export function readJournal(
  rootValue: string,
  name: string,
): { root: string; name: string; journal: Journal } {
  const root = targetRoot(rootValue);
  loadManifest(root);
  const relative = path.isAbsolute(name)
    ? path.relative(root, name).replace(/\\/g, '/')
    : relativeName(name);
  const journal = readJson<Journal>(contained(root, relative));
  if (
    !journal ||
    journal.schemaVersion !== 1 ||
    !Array.isArray(journal.files) ||
    !Array.isArray(journal.completedPaths) ||
    !Array.isArray(journal.createdDirectories)
  )
    throw new Refused('unsupported migration journal');
  validatePlan(journal.plan);
  validateJournalLocation(journal.plan, relative);
  if (!['applying', 'complete', 'rolling-back', 'rolled-back'].includes(journal.state))
    throw new Refused('invalid migration journal state');
  if (targetRoot(journal.plan.root) !== root)
    throw new Refused('journal belongs to a different repository');
  if (new Set(journal.files.map((file) => file.path)).size !== journal.files.length)
    throw new Refused('duplicate journal file path');
  // On case-sensitive filesystems a case-only move has a source tombstone and
  // a separate destination. Validate each filesystem state independently: the
  // source and destination do not coexist in either completed state.
  validateDestinations(
    journal.files
      .filter((file) => file.before !== null)
      .map((file) => file.beforePath ?? file.path),
  );
  validateDestinations(
    journal.files.filter((file) => file.after !== null).map((file) => file.path),
  );
  const expectedFiles = plannedAfter(journal.plan);
  if (
    journal.plan.successorSelection &&
    (!journal.snapshotSha256 ||
      journal.files.some((file, i) => file.path !== expectedFiles[i]?.path))
  )
    throw new Refused('invalid successor journal snapshot or publication order');
  const expectedAfter = new Map(
    expectedFiles.map((item) => [
      item.path,
      { hash: encodedHash(item.content), beforePath: item.beforePath },
    ]),
  );
  if (expectedAfter.size !== journal.files.length)
    throw new Refused('journal file set does not match the migration plan');
  for (const file of journal.files) {
    contained(root, file.path);
    const expected = expectedAfter.get(file.path);
    if (
      !expected ||
      expected.beforePath !== file.beforePath ||
      encodedHash(file.after) !== expected.hash ||
      encodedHash(file.before) !== journal.plan.inputs[file.beforePath ?? file.path]
    )
      throw new Refused(`journal snapshot checksum mismatch: ${file.path}`);
  }
  const ancestors = new Set<string>();
  for (const file of journal.files)
    for (const filename of [file.path, ...(file.beforePath ? [file.beforePath] : [])]) {
      let directory = path.posix.dirname(filename);
      while (directory !== '.') {
        ancestors.add(directory);
        directory = path.posix.dirname(directory);
      }
    }
  if ((journal.directoryInputs === undefined) !== (journal.snapshotSha256 === undefined))
    throw new Refused('incomplete migration journal directory snapshot');
  if (journal.recoveryContext !== undefined) {
    recoveryContext(journal.recoveryContext);
    if (journal.snapshotSha256 === undefined)
      throw new Refused('migration recovery context requires a checksummed snapshot');
  }
  if (journal.directoryInputs !== undefined) {
    if (
      !journal.directoryInputs ||
      typeof journal.directoryInputs !== 'object' ||
      Array.isArray(journal.directoryInputs) ||
      Object.keys(journal.directoryInputs).length !== ancestors.size ||
      Object.entries(journal.directoryInputs).some(
        ([directory, existed]) => !ancestors.has(directory) || typeof existed !== 'boolean',
      ) ||
      snapshotHash(journal) !== journal.snapshotSha256
    )
      throw new Refused('migration journal directory/snapshot checksum mismatch');
  }
  if (new Set(journal.createdDirectories).size !== journal.createdDirectories.length)
    throw new Refused('duplicate created directory in migration journal');
  for (const directory of journal.createdDirectories) {
    contained(root, directory);
    if (!ancestors.has(directory) || journal.directoryInputs?.[directory] === true)
      throw new Refused(
        `journal created directory is not an originally missing planned ancestor: ${directory}`,
      );
  }
  if (journal.completedPaths.some((name) => !journal.files.some((file) => file.path === name)))
    throw new Refused('journal completed path does not belong to planned transitions');
  return { root, name: relative, journal };
}

export function preflightJournal(root: string, journal: MigrationJournal): void {
  // The only reachable selector states are a prefix of creates followed by the
  // tracker. Rollback unwinds exactly the same prefix in reverse.
  let pending = false;
  for (const file of journal.files) {
    const current = fileHash(root, file.path);
    if (current !== encodedHash(file.before) && current !== encodedHash(file.after))
      throw new Refused(
        `user work changed after migration; recovery refuses to overwrite: ${file.path}`,
      );
    if (journal.plan.successorSelection) {
      const applied = current === encodedHash(file.after);
      if (
        (applied && (pending || journal.state === 'rolled-back')) ||
        (!applied &&
          (journal.state === 'complete' ||
            (journal.state === 'applying' && journal.completedPaths.includes(file.path))))
      )
        throw new Refused(`inconsistent successor recovery state: ${file.path}`);
      if (!applied) pending = true;
    }
  }
  const touched = new Set(
    journal.files.flatMap((file) => [file.path, ...(file.beforePath ? [file.beforePath] : [])]),
  );
  preflightSourceInventories(root, journal.plan.sourceInventories, touched);
  for (const [name, hash] of Object.entries(journal.plan.inputs)) {
    if (!touched.has(name) && fileHash(root, name) !== hash)
      throw new Refused(`unrelated source changed after planning; review before recovery: ${name}`);
  }
}
