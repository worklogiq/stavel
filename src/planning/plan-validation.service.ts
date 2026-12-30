import { AI_EFFECT_WARNING } from '../effects/provenance.service.js';
import { validateSourceInventories } from '../effects/source-inventory.service.js';
import { validateSourcePreconditions } from '../effects/source-preconditions.service.js';
import {
  Refused,
  digest,
  relativeName,
  targetRoot,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import { validateGitGuardActivation } from '../git-guard/git-guard.schema.js';
import { planDigest } from './plan-digest.service.js';

export function validatePlan(plan: MigrationPlan): void {
  if (!plan || plan.product !== 'stavel')
    throw new Refused(
      'unsupported plan product; Stavel accepts only plans generated for ' +
        'Stavel. Legacy plans and journals are not supported.',
    );
  if (
    !plan ||
    ![2, 3, 4, 5, 6].includes(plan.schemaVersion) ||
    !Array.isArray(plan.operations) ||
    !plan.inputs ||
    typeof plan.inputs !== 'object'
  )
    throw new Refused('unsupported migration plan; expected schemaVersion 2 through 6');
  // Older applicators must reject the selection instead of sorting the tracker first.
  if (plan.schemaVersion === 5) {
    const tracker = plan.successorSelection?.trackerPath;
    if (
      typeof tracker !== 'string' ||
      !tracker ||
      plan.gitGuardActivation !== undefined ||
      plan.operations.length < 2 ||
      plan.operations.filter((op) => op.path === tracker).length !== 1 ||
      plan.operations.some((op) =>
        op.path === tracker
          ? op.kind !== 'update' || !op.beforeHash || op.beforeHash === op.afterHash
          : op.kind !== 'create' || op.beforeHash !== null,
      )
    )
      throw new Refused('invalid successor selection operations');
  } else if (plan.successorSelection !== undefined)
    throw new Refused('successor selection requires migration plan schemaVersion 5');
  if (plan.sourceInventories !== undefined) {
    if (![3, 4, 5, 6].includes(plan.schemaVersion))
      throw new Refused('source inventories require migration plan schemaVersion 3');
    validateSourceInventories(plan.sourceInventories);
  } else if (plan.schemaVersion === 3) {
    throw new Refused('migration plan schemaVersion 3 requires source inventories');
  }
  if (plan.sourceReferences !== undefined) {
    if (plan.schemaVersion < 4)
      throw new Refused('historical source preconditions require plan schemaVersion 4');
    validateSourcePreconditions(plan.sourceReferences);
  } else if (plan.schemaVersion === 4 || plan.schemaVersion === 5)
    throw new Refused(
      `plan schemaVersion ${plan.schemaVersion} requires historical source preconditions`,
    );
  if (plan.id !== planDigest(plan))
    throw new Refused(
      'plan checksum does not match; regenerate the plan rather than ' +
        'editing serialized operations',
    );
  if (plan.gitGuardActivation !== undefined) {
    validateGitGuardActivation(plan.gitGuardActivation, plan.root);
    if (
      Object.keys(plan.inputs).some(
        (name) => name.replace(/\\/g, '/').toLowerCase() === '.git/config',
      ) ||
      plan.operations.some((operation) =>
        [operation.path, operation.from].some(
          (name) => name?.replace(/\\/g, '/').toLowerCase() === '.git/config',
        ),
      )
    )
      throw new Refused(
        'Git activation owns local config preconditions/effects; ' +
          'regenerate the plan without a competing generic Git config input ' +
          'or operation',
      );
  }
  if (plan.execution !== undefined) {
    const execution = plan.execution;
    if (
      !execution ||
      typeof execution !== 'object' ||
      Array.isArray(execution) ||
      Object.keys(execution).some((key) => !['kind', 'source', 'warnings'].includes(key)) ||
      !['deterministic', 'agent-assisted'].includes(execution.kind) ||
      !Array.isArray(execution.warnings) ||
      execution.warnings.some((warning) => typeof warning !== 'string' || !warning.trim())
    )
      throw new Refused('invalid plan execution provenance');
    if (
      execution.kind === 'agent-assisted' &&
      (typeof execution.source !== 'string' ||
        !execution.source.trim() ||
        !execution.warnings.includes(AI_EFFECT_WARNING))
    )
      throw new Refused(
        'AI-assisted migration or repair requires its source and ' +
          'nondeterministic judgment warning',
      );
  }
  if (
    plan.alignment?.confirmed !== true ||
    typeof plan.alignment.instruction !== 'string' ||
    !plan.alignment.instruction.trim()
  )
    throw new Refused('plan lacks aligned user decisions');
  targetRoot(plan.root);
  validateDestinations(
    plan.operations
      .filter((operation) => operation.kind !== 'delete')
      .map((operation) => operation.path),
  );
  for (const [name, hash] of Object.entries(plan.inputs)) {
    relativeName(name);
    if (hash !== null && !/^[0-9a-f]{64}$/.test(hash))
      throw new Refused(`invalid input digest: ${name}`);
  }
  for (const operation of plan.operations) {
    relativeName(operation.path);
    if (operation.from) relativeName(operation.from);
    if (!['create', 'update', 'move', 'delete'].includes(operation.kind))
      throw new Refused(`unsupported plan operation: ${operation.kind}`);
    if (operation.kind === 'move' && !operation.from)
      throw new Refused('move operation is missing its source');
    if (
      operation.kind !== 'delete' &&
      (typeof operation.content !== 'string' ||
        digest(Buffer.from(operation.content, 'base64')) !== operation.afterHash)
    )
      throw new Refused(`planned content hash mismatch: ${operation.path}`);
  }
}
