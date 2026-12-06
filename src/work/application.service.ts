import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  Refused,
  contained,
  digest,
  fileBytes,
  fileHash,
  jsonText,
  relativeName,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import { settings } from './configuration.service.js';
import { parse, plain } from './work.schema.js';
import type { WorkApplyOptions, WorkApplyResult, WorkOptions, WorkPlan } from './work.types.js';
import {
  preflightSourceInventories,
  validateSourceInventories,
} from '../effects/source-inventory.service.js';
import {
  plannedSourceObjects,
  preflightSourceReferences,
  validateSourcePreconditions,
} from '../effects/source-preconditions.service.js';

function changeBytes(item: WorkPlan['changes'][number]): Buffer {
  const bytes = Buffer.from(item.content, item.encoding === 'base64' ? 'base64' : 'utf8');
  if (item.encoding && (item.encoding !== 'base64' || bytes.toString('base64') !== item.content))
    throw new Refused('invalid native work content encoding');
  return bytes;
}

function validatePlan(value: WorkPlan): void {
  if (
    !plain(value) ||
    ![1, 2].includes(value.schemaVersion) ||
    value.kind !== 'stavel-work-plan' ||
    !Array.isArray(value.sources) ||
    !Array.isArray(value.changes)
  )
    throw new Refused('unsupported work plan');
  if (value.schemaVersion === 2) {
    if (value.backend !== 'markdown' || !value.sourceInventories)
      throw new Refused('native work plan requires versioned backend and discovery inventory');
    validateSourceInventories(value.sourceInventories);
    if (value.sourceReferences) validateSourcePreconditions(value.sourceReferences);
  } else if (
    value.backend ||
    value.sourceInventories ||
    value.changes.some((item) => item.encoding)
  )
    throw new Refused('legacy work plan cannot carry native effects');
  if (value.mechanism !== 'deterministic')
    throw new Refused(
      'agent-assisted or nondeterministic changes require a separate warning and semantic review; ' +
        'this deterministic writer cannot apply them',
    );
  const { id, ...body } = value;
  if (digest(jsonText(body)) !== id) throw new Refused('work plan checksum mismatch');
  if (!['create', 'update', 'migrate'].includes(value.operation) || value.warnings.length)
    throw new Refused('unsupported work plan effects');
  const config = settings({
    target: value.target,
    registryFile: value.registryFile,
    runtimeDirectory: value.runtimeDirectory,
  });
  if (config.target !== value.target) throw new Refused('work plan target identity changed');
  validateDestinations(value.sources.map((source) => source.path));
  validateDestinations(value.changes.map((item) => item.path));
  for (const item of value.changes) {
    contained(value.target, item.path);
    if (
      item.path === value.runtimeDirectory ||
      item.path.startsWith(`${value.runtimeDirectory}/`) ||
      item.path.startsWith('.stavel/runtime/')
    )
      throw new Refused('work plan cannot overwrite runtime state');
    if (
      digest(changeBytes(item)) !== item.afterHash ||
      !value.sources.some(
        (source) => source.path === item.path && source.sha256 === item.beforeHash,
      )
    )
      throw new Refused(`work plan transition checksum mismatch: ${item.path}`);
  }
}

function preflight(value: WorkPlan, recovery = false): void {
  validatePlan(value);
  preflightSourceInventories(
    value.target,
    value.sourceInventories,
    recovery ? new Set(value.changes.map((item) => item.path)) : undefined,
  );
  if (value.sourceReferences) {
    const operations = value.changes.map((entry, index) => ({
      id: `work-${index}`,
      path: entry.path,
      kind: entry.beforeHash === null ? ('create' as const) : ('update' as const),
      beforeHash: entry.beforeHash,
      afterHash: entry.afterHash,
      content: entry.content,
      encoding: 'base64' as const,
      reason: 'sealed native work effect',
    }));
    preflightSourceReferences(
      value.target,
      value.sourceReferences,
      plannedSourceObjects(
        value.target,
        value.sourceReferences,
        operations,
        Object.fromEntries(value.sources.map((source) => [source.path, source.sha256])),
      ),
    );
  }
  for (const source of value.sources) {
    const current = fileHash(value.target, source.path);
    const after = value.changes.find((item) => item.path === source.path)?.afterHash;
    if (current !== source.sha256 && !(recovery && after !== undefined && current === after))
      throw new Refused(
        `stale work source; refusing to overwrite intervening changes: ${source.path}`,
      );
  }
}

/** Bind policy/source inputs to the same immutable preview, refusing stale or conflicting read sets. */
export function bindWorkPlanInputs(
  value: WorkPlan,
  inputs: Record<string, string | null>,
): WorkPlan {
  preflight(value);
  if (!plain(inputs)) throw new Refused('work input read set must be an object');
  const copy = structuredClone(value);
  for (const [name, hash] of Object.entries(inputs)) {
    relativeName(name);
    if (hash !== null && (typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash)))
      throw new Refused(`invalid work policy/source hash: ${name}`);
    const prior = copy.sources.find((source) => source.path === name);
    if (prior && prior.sha256 !== hash) throw new Refused(`conflicting work input hash: ${name}`);
    if (fileHash(copy.target, name) !== hash)
      throw new Refused(`stale work policy/source input: ${name}`);
    if (!prior) copy.sources.push({ path: name, sha256: hash });
  }
  const { id: _id, ...body } = copy;
  copy.id = digest(jsonText(body));
  validatePlan(copy);
  return copy;
}

const runtimeNames = (directory: string) => ({
  lock: '.stavel/runtime/writer.lock',
  journal: `${directory}/journal.json`,
});

function runTransitions(value: WorkPlan, directory: string): number {
  let changed = 0;
  for (const item of value.changes) {
    if (fileHash(value.target, item.path) === item.afterHash) continue;
    if (fileHash(value.target, item.path) !== item.beforeHash)
      throw new Refused(`work changed during apply: ${item.path}`);
    const destination = contained(value.target, item.path);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    const temporary = contained(
      value.target,
      `${directory}/write-${crypto.randomBytes(8).toString('hex')}.tmp`,
    );
    fs.writeFileSync(temporary, changeBytes(item), { flag: 'wx' });
    try {
      if (fileHash(value.target, item.path) !== item.beforeHash)
        throw new Refused(`work changed during apply: ${item.path}`);
      contained(value.target, item.path);
      fs.renameSync(temporary, destination);
      changed++;
    } catch (error) {
      if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
      throw error;
    }
  }
  return changed;
}

/** Explicitly apply an immutable preview. Failures retain lock + journal for explicit recovery. */
export function applyWorkPlan(value: WorkPlan, options: WorkApplyOptions = {}): WorkApplyResult {
  preflight(value);
  const names = runtimeNames(value.runtimeDirectory);
  if (
    fileBytes(value.target, names.lock) !== null ||
    fileBytes(value.target, names.journal) !== null
  )
    throw new Refused(
      'work writer lock/journal already exists; do not steal it; use explicit recovery',
    );
  if (options.dryRun || !value.changes.length)
    return { ok: true, changed: value.changes.length, dryRun: !!options.dryRun };
  const journal = jsonText({ schemaVersion: 1, plan: value });
  const lock = jsonText({
    schemaVersion: 1,
    planId: value.id,
    journalSha256: digest(journal),
    pid: process.pid,
  });
  fs.mkdirSync(contained(value.target, value.runtimeDirectory), { recursive: true });
  const lockPath = contained(value.target, names.lock);
  fs.mkdirSync(path.dirname(lockPath), { recursive: true });
  try {
    fs.writeFileSync(lockPath, lock, { flag: 'wx' });
  } catch (error) {
    throw new Refused(`cannot acquire work writer lock: ${(error as Error).message}`);
  }
  let journalSaved = false;
  try {
    preflight(value);
    fs.writeFileSync(contained(value.target, names.journal), journal, { flag: 'wx' });
    journalSaved = true;
    const changed = runTransitions(value, value.runtimeDirectory);
    fs.unlinkSync(contained(value.target, names.journal));
    fs.unlinkSync(lockPath);
    return { ok: true, changed, dryRun: false };
  } catch (error) {
    if (!journalSaved) fs.unlinkSync(lockPath);
    throw new Refused(
      'work apply stopped; ' +
        (journalSaved
          ? `partial changes may remain; explicit recovery uses ${names.journal}`
          : 'no work records were written') +
        `: ${(error as Error).message}`,
    );
  }
}

/** Resume only; recovery refuses tampered journals and any user edits outside recorded before/after states. */
export function recoverWork(
  options: WorkOptions,
  controls: WorkApplyOptions = {},
): WorkApplyResult {
  const config = settings(options);
  const names = runtimeNames(config.runtimeDirectory);
  const lockBytes = fileBytes(config.target, names.lock);
  const journalBytes = fileBytes(config.target, names.journal);
  if (!lockBytes || !journalBytes)
    throw new Refused(
      'work recovery requires the original lock and journal; uncertain locks are never stolen automatically',
    );
  const lock = parse(lockBytes, names.lock);
  const journal = parse(journalBytes, names.journal);
  if (
    lock.schemaVersion !== 1 ||
    journal.schemaVersion !== 1 ||
    lock.journalSha256 !== digest(journalBytes)
  )
    throw new Refused('work journal checksum mismatch or unsupported recovery format');
  const value = journal.plan as unknown as WorkPlan;
  validatePlan(value);
  if (
    value.target !== config.target ||
    value.registryFile !== config.registryFile ||
    value.runtimeDirectory !== config.runtimeDirectory ||
    value.id !== lock.planId ||
    (value.backend ?? 'legacy-json') !== (options.backend ?? 'legacy-json')
  )
    throw new Refused('work recovery belongs to another scope or plan');
  // A live cooperating writer owns its lock. A dead process can be resumed; a
  // same-process caller is permitted for explicit synchronous failure recovery.
  if (typeof lock.pid !== 'number' || !Number.isInteger(lock.pid) || lock.pid <= 0)
    throw new Refused('invalid work writer identity');
  if (lock.pid !== process.pid) {
    try {
      process.kill(lock.pid, 0);
      throw new Refused('work writer is still running; concurrent recovery refused');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ESRCH')
        throw new Refused(
          `cannot prove writer has stopped; recovery refused: ${(error as Error).message}`,
        );
    }
  }
  preflight(value, true);
  const changed = value.changes.filter(
    (item) => fileHash(value.target, item.path) !== item.afterHash,
  ).length;
  if (controls.dryRun)
    return { ok: true, changed, dryRun: true, recovered: true, journal: names.journal };
  const recoveryLock = contained(config.target, '.stavel/runtime/work-recovery.lock');
  try {
    fs.writeFileSync(recoveryLock, jsonText({ pid: process.pid, planId: value.id }), {
      flag: 'wx',
    });
  } catch (error) {
    throw new Refused(
      `cannot acquire exclusive work recovery lock; never steal uncertain recovery state: ${(error as Error).message}`,
    );
  }
  try {
    if (
      fileHash(config.target, names.lock) !== digest(lockBytes) ||
      fileHash(config.target, names.journal) !== digest(journalBytes)
    )
      throw new Refused('work recovery inputs changed while acquiring recovery lock');
    preflight(value, true);
    runTransitions(value, config.runtimeDirectory);
    fs.unlinkSync(contained(config.target, names.journal));
    fs.unlinkSync(contained(config.target, names.lock));
  } catch (error) {
    throw new Refused(`work recovery stopped; journal retained: ${(error as Error).message}`);
  } finally {
    fs.unlinkSync(recoveryLock);
  }
  return { ok: true, changed, dryRun: false, recovered: true };
}
