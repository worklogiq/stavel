import {
  Refused,
  contained,
  fileBytes,
  fileHash,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import { preflightGitGuardActivation } from '../git-guard/activation-preflight.service.js';
import { loadManifest } from '../inspection/manifest.service.js';
import { validateSuccessorSelection } from '../lifecycle/successor-validation.service.js';
import { selectionStage } from './transition.service.js';
import { guardReviewPlan } from '../lifecycle/review-effects.service.js';
import { validatePlan } from '../planning/plan-validation.service.js';
import { preflightSourceInventories } from '../effects/source-inventory.service.js';
import {
  plannedSourceObjects,
  preflightSourceReferences,
} from '../effects/source-preconditions.service.js';

export function preflightPlan(plan: MigrationPlan): void {
  validatePlan(plan);
  if (plan.gitGuardActivation) preflightGitGuardActivation(plan.gitGuardActivation);
  const root = targetRoot(plan.root);
  loadManifest(root);
  preflightSourceInventories(root, plan.sourceInventories);
  preflightSourceReferences(
    root,
    plan.sourceReferences,
    plannedSourceObjects(root, plan.sourceReferences, plan.operations, plan.inputs),
  );
  for (const [name, expected] of Object.entries(plan.inputs)) {
    if (fileHash(root, name) !== expected)
      throw new Refused(`stale plan; source changed since inspection: ${name}`);
  }
  guardReviewPlan(plan);
  const sources = new Set(
    plan.operations
      .filter((operation) => operation.kind === 'move')
      .map((operation) => operation.from!),
  );
  const existingCases = new Map(
    Object.keys(plan.inputs).map((name) => [name.normalize('NFC').toLowerCase(), name]),
  );
  for (const operation of plan.operations) {
    if (plan.successorSelection && fileHash(root, selectionStage(plan.id, operation.path)) !== null)
      throw new Refused('existing selection stage requires recovery');
    contained(root, operation.path);
    for (const name of [operation.path, ...(operation.from ? [operation.from] : [])])
      if (
        name.toLowerCase() === '.stavel/runtime' ||
        name.toLowerCase().startsWith('.stavel/runtime/')
      )
        throw new Refused(
          `planned files must be separate from runtime writer/recovery state: ${name}`,
        );
    if (!(operation.path in plan.inputs))
      throw new Refused(`plan is missing destination precondition: ${operation.path}`);
    const existingName = existingCases.get(operation.path.normalize('NFC').toLowerCase());
    if (existingName && existingName !== operation.path && !sources.has(existingName))
      throw new Refused(
        'case-insensitive destination conflicts with existing file: ' +
          operation.path +
          ' and ' +
          existingName,
      );
    const source = operation.kind === 'move' ? operation.from! : operation.path;
    if (fileHash(root, source) !== operation.beforeHash)
      throw new Refused(`operation source precondition changed: ${source}`);
    if (operation.kind === 'create' && fileBytes(root, operation.path))
      throw new Refused(`create destination already exists: ${operation.path}`);
  }
  validateSuccessorSelection(plan, 'preflight');
}
