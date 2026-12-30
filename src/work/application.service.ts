import { interpretationScope } from '../planning/legacy-interpretations.service.js';
import {
  interpretationPlanAt,
  verifyInterpretationResult,
} from '../planning/legacy-interpretation.service.js';
import type { WorkRecoveryOptions } from './work.types.js';
import { guardUncheckedClosure, sealedTask } from './closure-guard.service.js';
import { verifyCloseSeal } from './checked-close.service.js';
import { associationPlanAt } from '../issue-tracking/associations.service.js';
import { guardReviewEffects } from '../lifecycle/review-effects.service.js';
import { guardOrdinaryMutation } from './selection-guards.service.js';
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
    ![1, 2, 3, 4].includes(value.schemaVersion) ||
    (value.schemaVersion === 4) !== !!value.interpretation ||
    (value.interpretation && (!!value.checkedClose || value.changes.length > 1)) ||
    (value.schemaVersion === 3) !== !!value.association ||
    value.kind !== 'stavel-work-plan' ||
    !Array.isArray(value.sources) ||
    !Array.isArray(value.changes)
  )
    throw new Refused('unsupported work plan');
  if (value.schemaVersion === 2 || (value.schemaVersion >= 3 && value.backend === 'markdown')) {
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

function preflight(
  value: WorkPlan,
  recovery = false,
  composingAssociation = false,
  composingInterpretation = false,
): void {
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
  // Retire interrupted legacy TASK seals without writing a status or discarding evidence.
  // The lock, journal, source inventory and every before/after hash were checked above.
  if (value.checkedClose && sealedTask(value)) {
    if (!recovery) throw new Refused('Obsolete TASK close plan. Reassess with work review.');
    return;
  }
  if (value.checkedClose) verifyCloseSeal(value);
  else guardUncheckedClosure(value.target, value.changes);
  guardReviewEffects(value.target, value.changes);
  if (
    value.association &&
    !(
      recovery &&
      value.changes.every((change) => fileHash(value.target, change.path) === change.afterHash)
    )
  ) {
    const { input, now } = value.association;
    if (input.root !== value.target || associationPlanAt(input, now).id !== value.id)
      throw new Refused('association preview changed; inspect again');
  }
  if (value.interpretation) {
    const { options, input, now } = value.interpretation;
    const after =
      recovery &&
      value.changes.length === 1 &&
      value.changes.every((c) => fileHash(value.target, c.path) === c.afterHash);
    if (
      options.root !== value.target ||
      (!after && interpretationPlanAt(options, input, now).id !== value.id)
    )
      throw new Refused('historical interpretation preview changed; inspect again');
    if (after) verifyInterpretationResult(value);
  }
  guardOrdinaryMutation(
    value.target,
    value.changes,
    value.registryFile,
    !!value.association || composingAssociation,
    !!value.interpretation || composingInterpretation,
  );
}

/** Bind policy/source inputs to the same immutable preview, refusing stale or conflicting read sets. */
export function bindWorkPlanInputs(
  value: WorkPlan,
  inputs: Record<string, string | null>,
  composingAssociation = false,
  composingInterpretation = false,
): WorkPlan {
  preflight(value, false, composingAssociation, composingInterpretation);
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
    const status = value.checkedClose && item === value.changes.at(-1);
    const open = status ? fileBytes(value.target, item.path) : null;
    fs.writeFileSync(temporary, changeBytes(item), { flag: 'wx' });
    try {
      if (fileHash(value.target, item.path) !== item.beforeHash)
        throw new Refused(`work changed during apply: ${item.path}`);
      if (status) {
        verifyCloseSeal(value, 'before');
        if (
          !open ||
          digest(open) !== item.beforeHash ||
          fileHash(value.target, item.path) !== item.beforeHash
        )
          throw new Refused('Changed status before CLOSE');
      }
      contained(value.target, item.path);
      fs.renameSync(temporary, destination);
      if (status) verifyCloseSeal(value, 'after');
      changed++;
    } catch (error) {
      if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
      else if (
        status &&
        open &&
        digest(open) === item.beforeHash &&
        fileHash(value.target, item.path) === item.afterHash
      ) {
        // Restore only our exact failed status. Never overwrite an intervening edit.
        fs.writeFileSync(temporary, open, { flag: 'wx' });
        try {
          if (fileHash(value.target, item.path) === item.afterHash)
            fs.renameSync(temporary, contained(value.target, item.path));
        } finally {
          if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
        }
      }
      throw error;
    }
  }
  for (const item of value.changes)
    if (fileHash(value.target, item.path) !== item.afterHash)
      throw new Refused('work readback differs: ' + item.path);
  if (value.checkedClose && !changed) verifyCloseSeal(value, 'after');
  if (value.interpretation) verifyInterpretationResult(value);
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

/** Resume retained transitions. Only a sealed single-record interpretation permits exact rollback. */
export function recoverWork(
  options: WorkOptions,
  controls: WorkRecoveryOptions = {},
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
  const boundScope = value.interpretation?.options.scope ?? value.association?.input.scope;
  if (
    options.associationScope !== undefined &&
    (value.interpretation || value.association) &&
    interpretationScope(options.associationScope) !== interpretationScope(boundScope)
  )
    throw new Refused('work recovery conflicts with selected scope');
  const request = controls.interpretation;
  if (
    value.interpretation
      ? !request ||
        request.instruction !== value.interpretation.input.instruction ||
        request.planId !== value.id ||
        !['resume', 'rollback'].includes(request.operation)
      : request !== undefined
  )
    throw new Refused(
      'recovery requires current interpretation instruction, plan ID and operation',
    );
  const rollback = request?.operation === 'rollback';
  preflight(value, true);
  const retired = value.checkedClose && sealedTask(value);
  const disposition = retired ? { retiredTaskClose: true } : {};
  const changed = retired
    ? 0
    : value.changes.filter(
        (item) =>
          fileHash(value.target, item.path) !== (rollback ? item.beforeHash : item.afterHash),
      ).length;
  if (controls.dryRun)
    return {
      ok: true,
      changed,
      dryRun: true,
      recovered: true,
      ...disposition,
      journal: names.journal,
    };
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
    if (rollback) {
      const bytes = Buffer.from(value.interpretation!.preimage ?? '', 'base64');
      const item = value.changes[0];
      if (!item || digest(bytes) !== item.beforeHash)
        throw new Refused('invalid interpretation rollback preimage');
      runTransitions(
        {
          ...value,
          interpretation: undefined,
          changes: [
            {
              ...item,
              beforeHash: item.afterHash,
              afterHash: item.beforeHash,
              content: bytes.toString('base64'),
              encoding: 'base64',
            },
          ],
        },
        config.runtimeDirectory,
      );
    } else if (!retired) runTransitions(value, config.runtimeDirectory);
    fs.unlinkSync(contained(config.target, names.journal));
    fs.unlinkSync(contained(config.target, names.lock));
  } catch (error) {
    throw new Refused(`work recovery stopped; journal retained: ${(error as Error).message}`);
  } finally {
    fs.unlinkSync(recoveryLock);
  }
  return { ok: true, changed, dryRun: false, recovered: true, ...disposition };
}
