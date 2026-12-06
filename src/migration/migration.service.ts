import fs from 'node:fs';
import path from 'node:path';
import {
  Refused,
  contained,
  fileBytes,
  fileHash,
  jsonText,
  relativeName,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import { verifyGitGuardActivation } from '../git-guard/activation-preflight.service.js';
import { activateGitGuards } from '../git-guard/activation.service.js';
import { recoverGitGuardInstallation } from '../git-guard/recovery.service.js';
import { validatePlan } from '../planning/plan-validation.service.js';
import {
  plannedSourceObjects,
  preflightSourceReferences,
} from '../effects/source-preconditions.service.js';
import {
  migrationLock,
  recoveryLockName,
  releaseMigrationLock,
  writerLockName,
} from './coordination.service.js';
import {
  preflightJournal,
  readJournal,
  saveJournal,
  validateJournalLocation,
} from './journal.service.js';
import type {
  ApplyPlanOptions,
  ApplyPlanResult,
  Journal,
  MigrationRecoveryContext,
  MigrationRecoveryOptions,
  MigrationRecoveryResult,
  PlanVerification,
} from './migration.types.js';
import { preflightPlan } from './preflight.service.js';
import {
  directoryInputs,
  encodedHash,
  exactFilename,
  plannedAfter,
  recoveryContext,
  snapshotHash,
  transitionsFor,
} from './snapshot.service.js';
import { applyTransition } from './transition.service.js';

/** Read-only adapter recovery data; this validates journal identity and snapshots, not current transitions. */
export function readMigrationRecoveryContext(
  options: MigrationRecoveryOptions,
): MigrationRecoveryContext {
  const { journal } = readJournal(options.root, options.journal);
  return structuredClone({ plan: journal.plan, recoveryContext: journal.recoveryContext });
}

export function applyPlan(plan: MigrationPlan, options: ApplyPlanOptions = {}): ApplyPlanResult {
  const context =
    options.recoveryContext === undefined ? undefined : recoveryContext(options.recoveryContext);
  preflightPlan(plan);
  const root = targetRoot(plan.root);
  const journalName = relativeName(options.journalPath ?? `.stavel/journals/${plan.id}.json`);
  validateJournalLocation(plan, journalName);
  if (options.dryRun) return { ok: true, changed: plan.operations.length };
  if (plan.operations.length === 0)
    return {
      ok: true,
      changed: 0,
      ...(plan.gitGuardActivation ? { gitGuards: activateGitGuards(plan.gitGuardActivation) } : {}),
    };
  const journalFile = contained(root, journalName);
  if (fs.existsSync(journalFile))
    throw new Refused(`migration journal already exists; use resume or rollback: ${journalName}`);
  migrationLock(root, plan, journalName);
  let journal: Journal;
  try {
    preflightPlan(plan);
    const files = transitionsFor(plan);
    journal = {
      schemaVersion: 1,
      plan,
      state: 'applying',
      files,
      completedPaths: [],
      createdDirectories: [],
      directoryInputs: directoryInputs(root, files),
      ...(context === undefined ? {} : { recoveryContext: context }),
    };
    journal.snapshotSha256 = snapshotHash(journal);
    fs.mkdirSync(root, { recursive: true });
    saveJournal(root, journalName, journal);
  } catch (error) {
    if (fs.existsSync(journalFile))
      throw new Refused(
        'initial migration setup stopped; no planned records written; ' +
          'inspect the retained journal and writer lock: ' +
          (error as Error).message,
      );
    releaseMigrationLock(root, plan, journalName);
    throw new Refused(
      'migration setup stopped before any planned records were written: ' +
        (error as Error).message,
    );
  }
  try {
    let completed = 0;
    for (const file of journal.files) {
      if (options.failAfterOperations !== undefined && completed >= options.failAfterOperations)
        throw new Error('injected filesystem failure');
      applyTransition(root, file, 'after', journal, journalName);
      completed += 1;
    }
    journal.state = 'complete';
    saveJournal(root, journalName, journal);
  } catch (error) {
    throw new Refused(
      'apply stopped; earlier writes may remain. Resume or rollback ' +
        'using ' +
        journalName +
        ': ' +
        (error as Error).message,
    );
  }
  releaseMigrationLock(root, plan, journalName);
  const gitGuards = plan.gitGuardActivation
    ? activateGitGuards(plan.gitGuardActivation)
    : undefined;
  return {
    ok: true,
    changed: plan.operations.length,
    journal: journalName,
    ...(gitGuards ? { gitGuards } : {}),
  };
}

export function recover(
  options: MigrationRecoveryOptions,
  direction: 'before' | 'after',
): MigrationRecoveryResult {
  const { root, name, journal } = readJournal(options.root, options.journal);
  if (direction === 'after' && ['rolled-back', 'rolling-back'].includes(journal.state))
    throw new Refused(
      'this journal is rolling back or already rolled back; finish ' +
        'rollback or create a fresh plan',
    );
  preflightJournal(root, journal);
  const beforeJournalHash = fileHash(root, name);
  const guard = contained(root, recoveryLockName);
  fs.mkdirSync(path.dirname(guard), { recursive: true });
  try {
    fs.writeFileSync(
      guard,
      jsonText({ pid: process.pid, planId: journal.plan.id, journal: name }),
      { flag: 'wx' },
    );
  } catch (error) {
    throw new Refused(
      'cannot acquire exclusive migration recovery lock; never steal ' +
        'uncertain recovery state: ' +
        (error as Error).message,
    );
  }
  let previousLock: Buffer | null = null;
  let acquired = false,
    changed = false;
  try {
    previousLock = fileBytes(root, writerLockName);
    migrationLock(root, journal.plan, name, true);
    acquired = true;
    if (fileHash(root, name) !== beforeJournalHash)
      throw new Refused('migration journal changed while acquiring recovery lock');
    readJournal(root, name);
    preflightJournal(root, journal);
    if (direction === 'after' && journal.plan.sourceReferences) {
      const retained = new Map<string, Buffer>(
        journal.files
          .filter((file) => file.before !== null)
          .map((file) => [file.beforePath ?? file.path, Buffer.from(file.before!, 'base64')]),
      );
      for (const [name, bytes] of plannedSourceObjects(
        root,
        journal.plan.sourceReferences,
        journal.plan.operations,
        journal.plan.inputs,
        retained,
      ))
        retained.set(name, bytes);
      preflightSourceReferences(root, journal.plan.sourceReferences, retained);
    }
    if (direction === 'before') {
      changed = true;
      journal.state = 'rolling-back';
      saveJournal(root, name, journal);
    }
    for (const file of direction === 'before' ? [...journal.files].reverse() : journal.files) {
      changed = true;
      applyTransition(root, file, direction, journal, name);
    }
    if (direction === 'before')
      for (const directory of [...journal.createdDirectories].reverse()) {
        // Older journals lack an independently checksummed directory snapshot.
        // Their bytes can be restored, but uncertain empty directories are retained.
        if (journal.directoryInputs?.[directory] !== false) continue;
        const absolute = contained(root, directory);
        if (fs.existsSync(absolute) && fs.readdirSync(absolute).length === 0)
          fs.rmdirSync(absolute);
      }
    journal.state = direction === 'before' ? 'rolled-back' : 'complete';
    saveJournal(root, name, journal);
    releaseMigrationLock(root, journal.plan, name);
    acquired = false;
    return { ok: true, state: journal.state };
  } catch (error) {
    if (acquired && !changed && previousLock === null)
      releaseMigrationLock(root, journal.plan, name);
    throw new Refused(
      'migration recovery refused/stopped; ' +
        (changed
          ? `partial changes may remain; journal retained at ${name}`
          : 'no planned records written') +
        ': ' +
        (error as Error).message,
    );
  } finally {
    fs.unlinkSync(guard);
  }
}

export function resumeMigration(options: MigrationRecoveryOptions): MigrationRecoveryResult {
  const { root, journal } = readJournal(options.root, options.journal);
  preflightJournal(root, journal);
  if (journal.state === 'complete' && journal.plan.gitGuardActivation)
    activateGitGuards(journal.plan.gitGuardActivation);
  const result = recover(options, 'after');
  if (journal.plan.gitGuardActivation) activateGitGuards(journal.plan.gitGuardActivation);
  return result;
}

export function rollbackMigration(options: MigrationRecoveryOptions): MigrationRecoveryResult {
  const { root, journal } = readJournal(options.root, options.journal);
  preflightJournal(root, journal);
  if (journal.plan.gitGuardActivation)
    recoverGitGuardInstallation({
      root,
      mode: 'rollback',
      activation: journal.plan.gitGuardActivation,
    });
  return recover(options, 'before');
}

export function verifyPlan(plan: MigrationPlan): PlanVerification {
  validatePlan(plan);
  const diagnostics: Array<{ ruleId: string; severity: 'error'; path: string; message: string }> =
    [];
  if (plan.gitGuardActivation && !verifyGitGuardActivation(plan.gitGuardActivation))
    diagnostics.push({
      ruleId: 'git-guard-verification',
      severity: 'error',
      path: '.git/config',
      message: 'selected guard activation or owned assets do not match the planned result',
    });
  for (const item of plannedAfter(plan))
    if (
      fileHash(plan.root, item.path) !== encodedHash(item.content) ||
      (item.content !== null && !exactFilename(plan.root, item.path))
    )
      diagnostics.push({
        ruleId: 'migration-verification',
        severity: 'error',
        path: item.path,
        message: 'current file does not match the planned result',
      });
  return { ok: diagnostics.length === 0, diagnostics };
}
