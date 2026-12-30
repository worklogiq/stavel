import crypto from 'node:crypto';
import fs from 'node:fs';
import { Refused, assertNoLinks, contained, fileHash } from '../filesystem/filesystem.service.js';
import type { FileTransition, MigrationJournal } from '../framework.types.js';
import { journalDestination, saveJournal } from './journal.service.js';
import { encodedHash, exactFilename } from './snapshot.service.js';

export function ensureDirectories(
  root: string,
  filename: string,
  journal: MigrationJournal,
): boolean {
  const before = journal.createdDirectories.length;
  const pieces = filename.split('/');
  let directory = '';
  for (const piece of pieces.slice(0, -1)) {
    directory = directory ? `${directory}/${piece}` : piece;
    const absolute = contained(root, directory);
    if (!fs.existsSync(absolute)) {
      fs.mkdirSync(absolute);
      journal.createdDirectories.push(directory);
    }
  }
  return journal.createdDirectories.length !== before;
}

// Selector staging is outside the delivered tree. A restart knows the single
// expected path and may only reclaim an exact journal image, never a glob.
export function selectionStage(id: string, name: string): string {
  const key = crypto.createHash('sha256').update(id).update('\0').update(name).digest('hex');
  return '.stavel/runtime/selection-' + key + '.tmp';
}

export function applyTransition(
  root: string,
  file: FileTransition,
  target: 'before' | 'after',
  journal: MigrationJournal,
  journalName: string,
): void {
  const desired = file[target];
  const stage = journal.plan.successorSelection
    ? selectionStage(journal.plan.id, file.path)
    : undefined;
  if (stage) {
    const staged = fileHash(root, stage);
    if (staged !== null) {
      if (staged !== encodedHash(file.after) && staged !== encodedHash(file.before))
        throw new Refused('unexpected bytes in selection staging area: ' + stage);
      fs.unlinkSync(contained(root, stage));
    }
  }
  const writtenName = target === 'before' ? (file.beforePath ?? file.path) : file.path;
  if (
    fileHash(root, file.path) === encodedHash(desired) &&
    (desired === null || exactFilename(root, writtenName))
  )
    return;
  const current = fileHash(root, file.path);
  if (current !== encodedHash(file.before) && current !== encodedHash(file.after))
    throw new Refused(`file changed during recovery/apply: ${file.path}`);
  const destination = contained(root, writtenName);
  if (desired === null) {
    if (fs.existsSync(destination)) fs.unlinkSync(destination);
  } else {
    const directoriesChanged = ensureDirectories(root, writtenName, journal);
    // The prior checkpoint already holds this exact state unless creating
    // parents changed it. Keep its path checks even when avoiding a full rewrite.
    if (directoriesChanged || !fs.existsSync(journalDestination(root, journalName)))
      saveJournal(root, journalName, journal);
    const temporaryName =
      stage ?? `${writtenName}.stavel-${crypto.randomBytes(6).toString('hex')}.tmp`;
    const temporary = contained(root, temporaryName);
    fs.writeFileSync(temporary, Buffer.from(desired, 'base64'), {
      flag: 'wx',
      ...(stage && current ? { mode: fs.statSync(destination).mode & 0o777 } : {}),
    });
    try {
      assertNoLinks(destination);
      if (fileHash(root, file.path) !== current)
        throw new Refused(`file changed during temporary write; refusing overwrite: ${file.path}`);
      if (stage && fileHash(root, stage) !== encodedHash(desired))
        throw new Refused('changed selection stage');
      fs.renameSync(temporary, destination);
    } catch (error) {
      if (fs.existsSync(temporary) && (!stage || fileHash(root, stage) === encodedHash(desired)))
        fs.unlinkSync(temporary);
      throw error;
    }
  }
  journal.completedPaths.push(file.path);
  saveJournal(root, journalName, journal);
}
