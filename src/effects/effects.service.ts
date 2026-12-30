import { writesExtendedDecisions } from '../migration/review-migration.service.js';

import { locateDistribution } from '../distribution/distribution.service.js';
import {
  Refused,
  digest,
  fileHash,
  relativeName,
  targetRoot,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import type { MigrationPlan, PlanOperation } from '../framework.types.js';
import { planDigest } from '../planning/plan-digest.service.js';
import { validatePlan } from '../planning/plan-validation.service.js';
import type { MutationPlanOptions } from './effects.types.js';
import { effectProvenance } from './provenance.service.js';
import { preflightSourceInventories } from './source-inventory.service.js';
import { plannedSourceObjects, preflightSourceReferences } from './source-preconditions.service.js';

export function annotateEffects(
  plan: MigrationPlan,
  kind: 'deterministic' | 'agent-assisted',
  source?: string,
): MigrationPlan {
  validatePlan(plan);
  if (plan.execution?.kind === 'agent-assisted' && kind === 'deterministic')
    throw new Refused('AI-assisted provenance cannot be downgraded to deterministic');
  const copy = structuredClone(plan);
  copy.execution = effectProvenance(kind, source);
  copy.id = planDigest(copy);
  return copy;
}

export function bindPlanInputs(
  plan: MigrationPlan,
  inputs: Record<string, string | null>,
): MigrationPlan {
  validatePlan(plan);
  const result = structuredClone(plan);
  for (const [name, expected] of Object.entries(inputs)) {
    if (
      (name in result.inputs && result.inputs[name] !== expected) ||
      fileHash(result.root, name) !== expected
    )
      throw new Refused(`configuration/source changed while preparing preview: ${name}`);
    result.inputs[name] = expected;
  }
  result.id = planDigest(result);
  return result;
}

export function mutationPlan(options: MutationPlanOptions): MigrationPlan {
  const root = targetRoot(options.root);
  if (
    options.alignment?.confirmed !== true ||
    typeof options.alignment.instruction !== 'string' ||
    !options.alignment.instruction.trim()
  )
    throw new Refused('mutation preview requires actual alignment');
  validateDestinations(options.changes.map((change) => change.path));
  preflightSourceInventories(root, options.sourceInventories);
  const inputs = { ...options.inputs };
  const operations: PlanOperation[] = [];
  for (const change of options.changes) {
    const name = relativeName(change.path),
      before = fileHash(root, name);
    if (name in inputs && inputs[name] !== before)
      throw new Refused(`stale input while preparing mutation: ${name}`);
    inputs[name] = before;
    const bytes = change.content === null ? null : Buffer.from(change.content);
    const after = bytes === null ? null : digest(bytes);
    if (before === after) continue;
    operations.push({
      id: `op-${operations.length + 1}`,
      path: name,
      kind: bytes === null ? 'delete' : before === null ? 'create' : 'update',
      beforeHash: before,
      afterHash: after,
      ...(bytes ? { content: bytes.toString('base64'), encoding: 'base64' as const } : {}),
      reason: change.reason,
    });
  }
  const plan: MigrationPlan = {
    authoringVersion: 2,
    product: 'stavel',
    schemaVersion: operations.some(writesExtendedDecisions)
      ? 6
      : options.sourceReferences
        ? 4
        : options.sourceInventories
          ? 3
          : 2,
    id: '',
    root,
    frameworkVersion: options.version ?? locateDistribution().version,
    profileVersion: options.profileVersion ?? 'default@1',
    mode: 'migrate',
    track: 'existing',
    projectName: 'repository-maintenance',
    alignment: options.alignment,
    decisions: {},
    inputs,
    ...(options.sourceInventories
      ? { sourceInventories: structuredClone(options.sourceInventories) }
      : {}),
    ...(options.sourceReferences
      ? { sourceReferences: structuredClone(options.sourceReferences) }
      : {}),
    operations,
    diagnostics: [],
    createdAt: new Date().toISOString(),
    execution: effectProvenance(options.kind, options.source),
  };
  plan.id = planDigest(plan);
  preflightSourceReferences(
    root,
    plan.sourceReferences,
    plannedSourceObjects(root, plan.sourceReferences, plan.operations, plan.inputs),
  );
  return plan;
}
