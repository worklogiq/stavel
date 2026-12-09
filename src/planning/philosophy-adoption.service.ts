import { fileBytes, fileHash, digest, Refused } from '../filesystem/filesystem.service.js';
import { philosophyOwnership } from '../philosophies/philosophy-ownership.service.js';
import { preparePhilosophyPackInContext } from '../philosophies/philosophy-planning.service.js';
import { PhilosophyReviewRequired } from '../philosophies/philosophy-review.service.js';
import { philosophyMarkdownPath } from '../philosophies/manifest-validation.service.js';
import type { PlanningContext } from './planning.types.js';

/** Select the existing authority before framework defaults can seed competing policies. */
export function preparePhilosophyOwnership(context: PlanningContext): void {
  const request = context.options.philosophyPack;
  if (request !== undefined && (!request || typeof request !== 'object' || Array.isArray(request)))
    throw new Refused('init philosophy selection must be an explicit request object');
  const owned = philosophyOwnership(context.root);
  context.inputs['.stavel-config/philosophies.lock.json'] = fileHash(
    context.root,
    '.stavel-config/philosophies.lock.json',
  );
  context.philosophyOwnedPaths = owned.paths;
  context.existingPhilosophyOwnedPaths = new Set(owned.paths);
  context.packPhilosophyAuthority =
    context.inputs['.stavel-config/philosophies.lock.json'] !== null ||
    context.config.philosophies !== undefined ||
    context.options.philosophyPack !== undefined;
  const selections = context.options.philosophyPack?.selections;
  if (selections !== undefined && !Array.isArray(selections))
    throw new Refused('init philosophy request requires explicit selections');
  for (const selection of selections ?? [])
    context.philosophyOwnedPaths.add(
      philosophyMarkdownPath(selection.target, 'init philosophy target'),
    );
}

/** Reuse the adopter under pending policy, then merge its sealed payload before finalization. */
export function planRepositoryPhilosophies(
  context: PlanningContext,
  reservedTargets: string[],
): void {
  const existingPaths = new Map(
    [...(context.existingPhilosophyOwnedPaths ?? [])].map((name) => [
      name.normalize('NFC').toLowerCase(),
      name,
    ]),
  );
  for (const [name, proposed] of context.desired) {
    const owned = existingPaths.get(name.normalize('NFC').toLowerCase());
    if (!owned) continue;
    if (owned !== name)
      throw new Refused(`case alias of a pack-owned initialization path: ${name}`);
    const existing = fileBytes(context.root, owned);
    if (!existing?.equals(proposed))
      throw new Refused(
        `generic initialization cannot replace or restore a pack-owned file: ${name}`,
      );
    const hash = digest(existing);
    if (name in context.inputs && context.inputs[name] !== hash)
      throw new Refused(`stale pack-owned initialization input: ${name}`);
    context.inputs[name] = hash;
    context.desired.delete(name);
    context.reasons.delete(name);
  }
  const request = context.options.philosophyPack;
  if (!request) return;
  const reserved = new Set(
    ['AGENTS.md', 'stavel-agents.policy.md', ...reservedTargets].map((name) =>
      name.normalize('NFC').toLowerCase(),
    ),
  );
  for (const selection of request.selections)
    if (reserved.has(selection.target.normalize('NFC').toLowerCase()))
      throw new Refused(
        `reserved initialization instruction or framework target: ${selection.target}`,
      );
  const projectedFiles = new Map(
    [...context.desired].filter(
      ([name]) => name.endsWith('.md') && !context.philosophyOwnedPaths?.has(name),
    ),
  );
  const result = preparePhilosophyPackInContext(
    { ...request, root: context.root, mode: 'adopt' },
    { configuration: { ...context.resolved, config: context.config }, projectedFiles },
  );
  if (result.state === 'review-required') throw new PhilosophyReviewRequired(result.proposals);
  const { plan } = result;
  for (const [name, hash] of Object.entries(plan.inputs)) {
    if (name in context.inputs && context.inputs[name] !== hash)
      throw new Refused(`stale philosophy/init input: ${name}`);
    context.inputs[name] = hash;
  }
  for (const operation of plan.operations) {
    if (!operation.content || operation.kind === 'delete' || operation.from)
      throw new Refused('unsupported philosophy init transition');
    if (context.desired.has(operation.path))
      throw new Refused(
        `init philosophy ownership collides with repository effect: ${operation.path}`,
      );
    context.desired.set(operation.path, Buffer.from(operation.content, 'base64'));
    context.reasons.set(operation.path, operation.reason);
    context.philosophyOwnedPaths!.add(operation.path);
  }
  context.philosophySourceInventories = plan.sourceInventories;
  context.philosophyExecution = plan.execution;
  context.philosophyOperations = plan.operations;
}
