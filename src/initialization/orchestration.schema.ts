import {
  Refused,
  contained,
  digest,
  jsonText,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import { validatePlan } from '../planning/plan-validation.service.js';
import type { InitOrchestrationPlan } from './init-orchestration.types.js';

export const order: ['repository', 'skills'] = ['repository', 'skills'];

export const hash = /^[a-f0-9]{64}$/;

export const plain = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export function exactKeys(
  value: unknown,
  expected: string[],
  label: string,
): asserts value is Record<string, unknown> {
  if (!plain(value) || Object.keys(value).sort().join('|') !== [...expected].sort().join('|'))
    throw new Refused(`invalid ${label} schema/fields`);
}

export function planSeal(plan: InitOrchestrationPlan): string {
  return digest(jsonText({ ...plan, id: '' }));
}

export function validateWrapper(plan: InitOrchestrationPlan): void {
  exactKeys(
    plan,
    [
      'kind',
      'schemaVersion',
      'id',
      'root',
      'sourceRoot',
      'repositorySourceRoot',
      'sourceInputs',
      'sourceFingerprint',
      'alignment',
      'order',
      'repository',
      'repositoryReadiness',
      'skills',
      ...(Object.hasOwn(plan, 'sessionReset') ? ['sessionReset'] : []),
    ],
    'init orchestration plan',
  );
  if (plan.kind !== 'stavel-init-plan' || plan.schemaVersion !== 1 || plan.id !== planSeal(plan))
    throw new Refused(
      'init orchestration checksum/schema does not match; regenerate the compound preview',
    );
  if (
    plan.alignment?.confirmed !== true ||
    typeof plan.alignment.instruction !== 'string' ||
    !plan.alignment.instruction.trim() ||
    jsonText(plan.order) !== jsonText(order)
  )
    throw new Refused('init orchestration lacks aligned repository-then-skills order');
  if (
    targetRoot(plan.root) !== plan.root ||
    targetRoot(plan.sourceRoot) !== plan.sourceRoot ||
    targetRoot(plan.repositorySourceRoot) !== plan.repositorySourceRoot ||
    plan.repository.root !== plan.root ||
    plan.repositoryReadiness.root !== plan.root
  )
    throw new Refused('init orchestration root identity mismatch');
  validatePlan(plan.repository);
  if (
    !plain(plan.sourceInputs) ||
    !Object.keys(plan.sourceInputs).length ||
    !hash.test(plan.sourceFingerprint)
  )
    throw new Refused('invalid init package source binding');
  for (const [name, expected] of Object.entries(plan.sourceInputs)) {
    contained(plan.sourceRoot, name);
    if (expected !== null && !hash.test(expected)) throw new Refused('invalid init source digest');
  }
  if (
    plan.skills?.kind !== 'stavel-managed-skills-plan' ||
    plan.skills.request?.operation !== 'install'
  )
    throw new Refused(
      'init may only consume the managed install/ensure operation; updates require ' +
        'explicit separate selection',
    );
  if (plan.skills.sourceFingerprint !== plan.sourceFingerprint)
    throw new Refused('init repository and managed child package/runtime identities differ');
  if (plan.skills.request.scope === 'project' && plan.skills.root !== plan.root)
    throw new Refused('project-scoped init skills leave the selected repository');
  if (
    !plan.repository.operations.length &&
    !plan.repository.gitGuardActivation &&
    plan.repositoryReadiness.state !== 'ready'
  )
    throw new Refused('init repository no-op is not backed by actual ready setup');
  if (plan.sessionReset && plan.sessionReset.root !== plan.root)
    throw new Refused('init session reset belongs to another repository');
}
