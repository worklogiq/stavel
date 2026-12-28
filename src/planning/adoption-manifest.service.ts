import fs from 'node:fs';
import path from 'node:path';
import { leanDelivery } from '../distribution/asset-delivery.service.js';
import { releaseFile } from '../distribution/release-catalog.service.js';
import { readCatalog } from '../distribution/release.service.js';
import { bootstrapCoverage, bootstrapReceipt } from './bootstrap-coverage.service.js';
import {
  digest,
  fileBytes,
  jsonText,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import type {
  PlannedCatalogAssets,
  PlannedInstructionRouting,
  PlannedRepositoryDocuments,
  PlanningContext,
} from './planning.types.js';

/** Record a checked manifest payload without changing its installation decisions. */
export function recordManifestPayload(
  desired: Map<string, Buffer>,
  reasons: Map<string, string>,
  manifest: Record<string, unknown>,
  deliveredFiles?: ReadonlyMap<string, Buffer>,
): void {
  const payload = deliveredFiles?.size
    ? {
        ...manifest,
        files: {
          ...(manifest.files as Record<string, string>),
          ...Object.fromEntries([...deliveredFiles].map(([name, bytes]) => [name, digest(bytes)])),
        },
      }
    : manifest;
  desired.set('.stavel.json', Buffer.from(jsonText(payload)));
  reasons.set('.stavel.json', 'versioned adoption record and installed hashes');
}

export function recordAdoptionManifest(
  context: PlanningContext,
  assets: PlannedCatalogAssets,
  documents: PlannedRepositoryDocuments,
  routing: PlannedInstructionRouting,
): string {
  const {
    desired,
    configurationHome,
    mapping,
    root,
    distribution,
    config,
    options,
    track,
    decisions,
    reasons,
  } = context;
  const { repositoryTemplates } = assets;
  const { priorManifest, agentsExisting, entrypoint } = routing;
  const { entrypoints } = documents;
  validateDestinations([...desired.keys()]);
  const installedFiles: Record<string, string> = {};
  for (const [name, content] of desired)
    if (!repositoryTemplates.has(name) && !context.philosophyOwnedPaths?.has(name))
      installedFiles[name] = digest(content);
  const previousFiles = priorManifest?.files as Record<string, string> | undefined;
  for (const [name, hash] of Object.entries(previousFiles ?? {}))
    if (
      !(configurationHome === 'directory' && name === 'stavel.config.json') &&
      !repositoryTemplates.has(name) &&
      !context.philosophyOwnedPaths?.has(name) &&
      !context.retiredAssets?.[name] &&
      !mapping[name] &&
      fileBytes(root, name) &&
      !installedFiles[name]
    )
      installedFiles[name] = hash;
  const generatedBlocks = priorManifest?.generatedBlocks;
  const routingHash =
    generatedBlocks && typeof generatedBlocks === 'object' && !Array.isArray(generatedBlocks)
      ? (generatedBlocks as Record<string, unknown>)['AGENTS.md#routing']
      : undefined;
  const routingBlocks =
    agentsExisting
      ?.toString('utf8')
      .match(/<!-- stavel:generated routing -->[\s\S]*?<!-- \/stavel:generated routing -->/g) ?? [];
  const preserveRouting =
    entrypoint === 'stavel-agents.policy.md' &&
    priorManifest?.entrypoint === entrypoint &&
    priorManifest.integration_at_install === 'owned-routing-block' &&
    routingBlocks.length === 1 &&
    typeof routingHash === 'string' &&
    digest(routingBlocks[0]) === routingHash;
  const manifest = {
    ...(priorManifest && Object.hasOwn(priorManifest, 'bootstrap')
      ? { bootstrap: priorManifest.bootstrap }
      : {}),
    product: 'stavel',
    format: leanDelivery(config) ? 3 : 2,
    ...(leanDelivery(config)
      ? {
          delivery_profile: 'lean',
          catalog_schema: distribution.catalog.schemaVersion,
          repository_templates: {
            ...Object.fromEntries(
              Object.entries(
                (priorManifest?.repository_templates ?? {}) as Record<string, { source?: string }>,
              ).filter(([, v]) => v.source === 'docs/internal/templates/design/story.template.md'),
            ),
            ...Object.fromEntries(
              [...repositoryTemplates].map((name) => [
                name,
                {
                  source: Object.entries(assets.catalogMapping).find(
                    ([, target]) => target === name,
                  )?.[0],
                  seed_sha256:
                    (
                      priorManifest?.repository_templates as
                        Record<string, { seed_sha256: string }> | undefined
                    )?.[name]?.seed_sha256 ??
                    digest(
                      fileBytes(
                        distribution.root,
                        Object.entries(assets.catalogMapping).find(
                          ([, target]) => target === name,
                        )![0],
                      )!,
                    ),
                },
              ]),
            ),
          },
          retired_assets: {
            ...((priorManifest?.retired_assets as Record<string, unknown>) ?? {}),
            ...context.retiredAssets,
          },
        }
      : {}),
    framework_version: distribution.version,
    profile_version: `${config.id ?? 'default'}@${config.version ?? 1}`,
    framework_path: path.posix.dirname(entrypoints.index),
    project_name: options.name,
    track,
    entrypoint,
    integration_at_install:
      entrypoint === 'AGENTS.md' ? 'direct' : preserveRouting ? 'owned-routing-block' : 'pending',
    ...(preserveRouting ? { generatedBlocks } : {}),
    entrypoints,
    alignment: options.answers.alignment,
    decisions,
    files: installedFiles,
  };
  if (
    !priorManifest &&
    track === 'greenfield' &&
    context.mode === 'bootstrap' &&
    context.resolved.kind === 'absent' &&
    !context.inspection.files.length &&
    (!fs.existsSync(root) || !fs.readdirSync(root).length) &&
    distribution.catalog.assets.some((asset) => asset.source === releaseFile)
  ) {
    const { catalog, catalogDigest } = readCatalog(options.sourceRoot);
    manifest.bootstrap = bootstrapReceipt(manifest, catalog, catalogDigest, options.answers);
    context.bootstrap = bootstrapCoverage(manifest, catalog, catalogDigest);
  }
  recordManifestPayload(desired, reasons, manifest);
  return manifest.profile_version;
}
