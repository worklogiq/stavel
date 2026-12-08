import fs from 'node:fs';
import path from 'node:path';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { assetDelivery, leanDelivery } from '../distribution/asset-delivery.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { repositoryFrameworkLicense } from '../distribution/license-provenance.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import {
  Refused,
  contained,
  digest,
  fileBytes,
  fileHash,
  relativeName,
} from '../filesystem/filesystem.service.js';
import { augmentGitGuardPlan } from '../git-guard/installation.service.js';
import { loadManifest } from '../inspection/manifest.service.js';
import { fixedFilenames, renameDocument } from '../naming/naming.service.js';
import { repositoryDeliveryLinks } from '../planning/delivery-links.service.js';
import { remapAsset, setAudience } from '../planning/documents.service.js';
import { leanNavigationDocuments } from '../planning/lean-navigation.service.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import { planWorkMigration } from '../work/migration.service.js';
import { philosophyOwnership } from '../philosophies/philosophy-ownership.service.js';
import type {
  MissingPinnedAssetsOptions,
  PreviewInitializationCompletionOptions,
  PreviewInitializationCompletionResult,
} from './initialization.types.js';

/** Exact recovery is available only when both installed ownership and source bytes agree. */
export function missingPinnedAssets(options: MissingPinnedAssetsOptions): Map<string, Buffer> {
  const manifest = loadManifest(options.root);
  const packOwnership = philosophyOwnership(options.root);
  const missing = Object.entries((manifest?.files as Record<string, string>) ?? {}).filter(
    ([name]) => !packOwnership.paths.has(name) && !fs.existsSync(contained(options.root, name)),
  );
  const restorations = new Map<string, Buffer>();
  if (!missing.length) return restorations;

  const distribution = locateDistribution(options.sourceRoot);
  const entrypoints = manifest?.entrypoints;
  if (
    entrypoints !== undefined &&
    (!entrypoints || typeof entrypoints !== 'object' || Array.isArray(entrypoints))
  )
    throw new Refused('installed setup has invalid entrypoints');
  const index = (entrypoints as Record<string, unknown> | undefined)?.index;
  if (index !== undefined && typeof index !== 'string')
    throw new Refused('installed setup has invalid index entrypoint');
  const licenseName = path.posix.join(
    index === undefined
      ? String(manifest?.framework_path)
      : path.posix.dirname(relativeName(index)),
    'LICENSE',
  );
  contained(options.root, licenseName);
  const sourceLicense = fileBytes(distribution.root, 'LICENSE');
  const licenseCandidates = sourceLicense
    ? [
        repositoryFrameworkLicense(sourceLicense),
        ...(packOwnership.hasPacks ? [] : [sourceLicense]),
      ]
    : [];
  const resolved = resolveRepositoryConfiguration({
    root: options.root,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
  });
  const config =
    manifest?.format === 2
      ? {
          ...resolved.config,
          documentation: { ...resolved.config.documentation, delivery: 'legacy' },
        }
      : resolved.config;
  const mapping: Record<string, string> = {};
  for (const asset of distribution.catalog.assets) {
    const delivery = assetDelivery(distribution.catalog, asset, 'repository', config);
    if (!delivery) continue;
    const mapped = remapAsset(delivery.path, String(manifest?.framework_path), config);
    mapping[asset.source] =
      mapped.endsWith('.md') && !fixedFilenames.has(path.posix.basename(mapped))
        ? renameDocument(
            mapped,
            config.documentation?.naming ?? { shape: 'typed', identifierCase: 'kebab' },
            [],
          )
        : mapped;
  }
  const selectedPaths = Object.values(mapping);
  const entries = manifest?.entrypoints as Record<string, string> | undefined;
  for (const [role, source] of Object.entries(distribution.catalog.entrypoints ?? {}))
    if (entries?.[role]) mapping[source] = entries[role];
  const sources = new Map<string, Buffer>();
  if (leanDelivery(config))
    for (const bytes of leanNavigationDocuments(
      config,
      String(manifest?.project_name),
      String(manifest?.framework_path),
      selectedPaths,
      mapping,
    ).values())
      sources.set(digest(bytes), bytes);
  for (const asset of distribution.catalog.assets) {
    const delivery = assetDelivery(distribution.catalog, asset, 'repository', config);
    if (!delivery || delivery.ownership === 'seed' || asset.source === 'LICENSE') continue;
    const bytes = fileBytes(distribution.root, asset.source);
    if (bytes !== null) sources.set(digest(bytes), bytes);
    if (bytes && leanDelivery(config) && asset.source.endsWith('.md')) {
      let text = repositoryDeliveryLinks(
        bytes.toString('utf8'),
        asset.source,
        mapping[asset.source],
        mapping,
      );
      if (
        (config.documentation?.audiences as string[] | undefined)?.length === 1 &&
        (config.documentation?.audiences as string[])[0] === 'internal'
      )
        text = setAudience(text, 'internal');
      const regenerated = Buffer.from(text);
      sources.set(digest(regenerated), regenerated);
    }
  }
  for (const [name, expected] of missing) {
    if (name === licenseName) {
      const bytes = licenseCandidates.find((candidate) => digest(candidate) === expected);
      if (bytes) restorations.set(name, bytes);
      continue;
    }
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
