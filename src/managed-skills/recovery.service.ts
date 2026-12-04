import {
  Refused,
  contained,
  jsonText,
  readJson,
  relativeName,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import {
  readMigrationRecoveryContext,
  resumeMigration,
  rollbackMigration,
} from '../migration/migration.service.js';
import { keys, object } from './managed-skills.schema.js';
import type {
  ManagedSkillsPlan,
  ReadManagedSkillsRecoveryOptions,
  RecoverManagedSkillsOptions,
} from './managed-skills.types.js';
import { validateSource, validateWrapper } from './validation.service.js';

/** Read the exact sealed managed wrapper retained inside its locked, checksummed journal. */
export function readManagedSkillsRecovery(
  options: ReadManagedSkillsRecoveryOptions,
): ManagedSkillsPlan {
  const root = targetRoot(options.root);
  const { plan, recoveryContext } = readMigrationRecoveryContext({
    root,
    journal: options.journal,
  });
  keys(recoveryContext, ['kind', 'schemaVersion', 'managedPlan'], 'managed recovery context');
  if (
    recoveryContext.kind !== 'stavel-managed-skills-recovery' ||
    recoveryContext.schemaVersion !== 1 ||
    !object(recoveryContext.managedPlan) ||
    Object.hasOwn(recoveryContext.managedPlan, 'plan')
  )
    throw new Refused('unsupported managed recovery context');
  const wrapper = { ...recoveryContext.managedPlan, plan } as unknown as ManagedSkillsPlan;
  validateWrapper(wrapper);
  if (wrapper.root !== root) throw new Refused('managed recovery context belongs to another root');
  return wrapper;
}

/** Recovery requires the original sealed wrapper and exact matching child journal. */
export function recoverManagedSkills(
  wrapper: ManagedSkillsPlan,
  options: RecoverManagedSkillsOptions,
): ReturnType<typeof resumeMigration> {
  validateWrapper(wrapper);
  if (!['resume', 'rollback'].includes(options.mode))
    throw new Refused('unsupported managed skill recovery mode');
  // An explicit removal may have already removed its own retained source bundle.
  // Its exact reviewed wrapper/journal owns resume bytes; no replacement source is applied.
  if (options.mode === 'resume' && wrapper.request.operation !== 'remove') validateSource(wrapper);
  const journal = relativeName(options.journal ?? `.stavel/journals/${wrapper.plan.id}.json`);
  const record = readJson<{ plan?: MigrationPlan }>(contained(wrapper.root, journal));
  if (jsonText(record.plan) !== jsonText(wrapper.plan))
    throw new Refused('recovery journal does not match the reviewed managed skill plan');
  // This is a read-only identity preview; actual recovery additionally verifies every journal
  // snapshot and current transition.
  if (options.dryRun) return { ok: true, state: `preview-${options.mode}` };
  return options.mode === 'resume'
    ? resumeMigration({ root: wrapper.root, journal })
    : rollbackMigration({ root: wrapper.root, journal });
}
