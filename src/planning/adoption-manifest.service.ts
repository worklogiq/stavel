import path from 'node:path';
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
    if (!repositoryTemplates.has(name)) installedFiles[name] = digest(content);
  const previousFiles = priorManifest?.files as Record<string, string> | undefined;
  for (const [name, hash] of Object.entries(previousFiles ?? {}))
    if (
      !(configurationHome === 'directory' && name === 'stavel.config.json') &&
      !repositoryTemplates.has(name) &&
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
    product: 'stavel',
    format: 2,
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
  desired.set('.stavel.json', Buffer.from(jsonText(manifest)));
  reasons.set('.stavel.json', 'versioned adoption record and installed hashes');
  return manifest.profile_version;
}
