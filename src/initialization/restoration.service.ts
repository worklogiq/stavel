import fs from 'node:fs';
import { locateDistribution } from '../distribution/distribution.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import {
  Refused,
  contained,
  digest,
  fileBytes,
  fileHash,
} from '../filesystem/filesystem.service.js';
import { augmentGitGuardPlan } from '../git-guard/installation.service.js';
import { loadManifest } from '../inspection/manifest.service.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import { planWorkMigration } from '../work/migration.service.js';
import type {
  MissingPinnedAssetsOptions,
  PreviewInitializationCompletionOptions,
  PreviewInitializationCompletionResult,
} from './initialization.types.js';

/** Exact recovery is available only when both installed ownership and source bytes agree. */
export function missingPinnedAssets(options: MissingPinnedAssetsOptions): Map<string, Buffer> {
  const manifest = loadManifest(options.root);
  const missing = Object.entries((manifest?.files as Record<string, string>) ?? {}).filter(
    ([name]) => !fs.existsSync(contained(options.root, name)),
  );
  const restorations = new Map<string, Buffer>();
  if (!missing.length) return restorations;

  const distribution = locateDistribution(options.sourceRoot);
  const sources = new Map<string, Buffer>();
  for (const asset of distribution.catalog.assets) {
    if (asset.role === 'repository-template') continue;
    const bytes = fileBytes(distribution.root, asset.source);
    if (bytes !== null) sources.set(digest(bytes), bytes);
  }
  for (const [name, expected] of missing) {
    const bytes = sources.get(expected);
    if (bytes !== undefined) restorations.set(name, bytes);
  }
  return restorations;
}

export function previewInitializationCompletion(
  options: PreviewInitializationCompletionOptions,
): PreviewInitializationCompletionResult {
  const { readiness } = options;
  if (options.alignment?.confirmed !== true || !options.alignment.instruction?.trim())
    throw new Refused(
      'actual alignment and its instruction source are required before a setup repair ' + 'preview',
    );
  if (
    readiness.state !== 'partial' ||
    !readiness.gaps.length ||
    readiness.gaps.some((gap) => !gap.repairable)
  )
    throw new Refused(
      'initialization has gaps requiring explicit owner decisions or unavailable original' +
        ' bytes; restore or map the affected owned records before retrying',
    );
  for (const [name, hash] of Object.entries(readiness.inputs))
    if (fileHash(readiness.root, name) !== hash)
      throw new Refused(`stale initialization readiness: ${name}`);
  const restorations = missingPinnedAssets({
    root: readiness.root,
    sourceRoot: options.sourceRoot,
  });
  const changes = [...restorations].map(([path, content]) => ({
    path,
    content,
    reason: 'restore exact missing manifest-owned setup asset without replacing amendments',
  }));
  if (readiness.gaps.some((gap) => gap.id === 'work:registry')) {
    const migration = planWorkMigration(
      workOptionsForConfiguration(readiness.root, readiness.config),
    );
    for (const change of migration.changes)
      changes.push({
        path: change.path,
        content: Buffer.from(change.content),
        reason: 'apply supported preserving work schema migration during setup completion',
      });
  }
  const base = mutationPlan({
    root: readiness.root,
    alignment: options.alignment,
    changes,
    inputs: readiness.inputs,
  });
  const selected = augmentGitGuardPlan(base, {
    config: readiness.config,
    sourceRoot: options.sourceRoot,
    bundlePath: options.guardBundlePath,
  });
  return {
    plan: selected.plan,
    ...(selected.activation ? { guardActivation: selected.activation } : {}),
  };
}
