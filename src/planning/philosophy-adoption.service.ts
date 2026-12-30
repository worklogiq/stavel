import { requirePhilosophyAlignment } from '../philosophies/philosophy-request.service.js';
import { fileBytes, fileHash, digest, Refused } from '../filesystem/filesystem.service.js';
import { philosophyOwnership } from '../philosophies/philosophy-ownership.service.js';
import { preparePhilosophyPackInContext } from '../philosophies/philosophy-planning.service.js';
import { PhilosophyReviewRequired } from '../philosophies/philosophy-review.service.js';
import { philosophyMarkdownPath } from '../philosophies/manifest-validation.service.js';
import type { PlanningContext } from './planning.types.js';
import { validatePhilosophyConfiguration } from '../configuration/philosophy-configuration.service.js';
import { capturePhilosophySource } from '../philosophies/philosophy-source.service.js';
import { philosophyCacheRoot } from '../philosophies/philosophy-lock.service.js';
import {
  mergePhilosophyProfileConfigurations,
  repositoryProfileOverrides,
} from '../configuration/philosophy-profiles.service.js';
import { merge } from '../configuration/configuration-values.service.js';

/** Select the existing authority before framework defaults can seed competing policies. */
export function preparePhilosophyOwnership(context: PlanningContext): void {
  const request = context.options.philosophyPack;
  if (request !== undefined && (!request || typeof request !== 'object' || Array.isArray(request)))
    throw new Refused('init philosophy selection must be an explicit request object');
  if (request) {
    if (Object.hasOwn(request, 'allowDowngrade'))
      throw new Refused('init philosophy request cannot authorize downgrades');
    requirePhilosophyAlignment(request);
  }
  if (request?.profiles !== undefined) {
    const captured = capturePhilosophySource(
      request.packRoot,
      request.source,
      request.selections.map((item) => item.id),
      request.profiles,
      request.kindMappings,
    );
    const packId = captured.inspection.manifest.id;
    const previous = context.config.philosophies?.packs ?? [];
    const selected = {
      id: packId,
      source: {
        repository: request.source.repository,
        ref: request.source.ref,
        ...(request.source.directory ? { directory: request.source.directory } : {}),
        ...(request.source.provider ? { provider: request.source.provider } : {}),
      },
      selections: request.selections.map(({ id, target }) => ({ id, target })),
      profiles: [...request.profiles].sort(),
    };
    const policy = validatePhilosophyConfiguration({
      ...context.config.philosophies,
      packs: [...previous.filter((item) => item.id !== packId), selected].sort((a, b) =>
        a.id.localeCompare(b.id, 'en'),
      ),
    });
    const repository = merge(
      repositoryProfileOverrides(context.resolved),
      context.normalizedAnswers.configuration ?? {},
      { source: 'aligned init configuration', layer: 'explicit' },
      {},
    ) as typeof context.config;
    const profiled = mergePhilosophyProfileConfigurations({
      base: context.config,
      repository,
      profiles: request.profiles.map((id) => ({
        packId,
        profile: {
          id,
          version: captured.inspection.manifest.version,
          source: request.source,
          manifestSha256: captured.inspection.manifestSha256,
          cachePath: `${philosophyCacheRoot}/${packId}/${captured.inspection.manifestSha256}`,
        },
        configuration: captured.inspection.manifest.profiles!.find((item) => item.id === id)!
          .configuration,
      })),
      provenance: {},
    });
    context.philosophyProfileBase = mergePhilosophyProfileConfigurations({
      base: context.resolved.profileBase ?? context.resolved.baselineProfile,
      repository,
      profiles: request.profiles.map((id) => ({
        packId,
        profile: {
          id,
          version: captured.inspection.manifest.version,
          source: request.source,
          manifestSha256: captured.inspection.manifestSha256,
          cachePath: `${philosophyCacheRoot}/${packId}/${captured.inspection.manifestSha256}`,
        },
        configuration: captured.inspection.manifest.profiles!.find((item) => item.id === id)!
          .configuration,
      })),
      provenance: {},
    });
    context.config = merge(
      profiled,
      repository,
      { source: 'aligned init repository overrides', layer: 'repository' },
      {},
    ) as typeof context.config;
    context.config.philosophies = policy;
  }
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
  const projectedConfigurationFiles = new Map(
    [...context.desired].filter(
      ([name]) =>
        name === 'stavel.config.json' ||
        (name.startsWith('.stavel-config/') && name.endsWith('.json')),
    ),
  );
  const result = preparePhilosophyPackInContext(
    { ...request, root: context.root, mode: 'adopt' },
    {
      configuration: { ...context.resolved, config: context.config },
      projectedFiles,
      projectedConfigurationFiles,
    },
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
