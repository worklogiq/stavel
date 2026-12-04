import path from 'node:path';
import { Refused, fileBytes } from '../filesystem/filesystem.service.js';
import { rewriteMarkdownLinks } from '../markdown/markdown.service.js';
import { fixedFilenames, renameDocument } from '../naming/naming.service.js';
import { generateMetadata, remapAsset, setAudience } from './documents.service.js';
import type { PlannedCatalogAssets, PlanningContext } from './planning.types.js';

export function planCatalogAssets(context: PlanningContext): PlannedCatalogAssets {
  const {
    distribution,
    frameworkRoot,
    config,
    naming,
    root,
    desired,
    reasons,
    mode,
    origins,
    decisions,
    normalizedAnswers,
    projectOwner,
  } = context;
  const catalogMapping: Record<string, string> = {};
  const repositoryTemplates = new Set<string>();
  const preservedTemplates = new Set<string>();
  for (const asset of distribution.catalog.assets) {
    if (asset.role === 'git-hook-runtime') continue;
    const destination = remapAsset(asset.target, frameworkRoot, config);
    const filename = path.posix.basename(destination);
    const typedDestination =
      destination.endsWith('.md') && !fixedFilenames.has(filename)
        ? renameDocument(destination, naming, config.documentation?.kinds ?? [])
        : destination;
    catalogMapping[asset.source] = typedDestination;
    if (asset.role === 'repository-template') repositoryTemplates.add(typedDestination);
    const bytes = fileBytes(distribution.root, asset.source);
    if (!bytes) throw new Refused(`missing source asset: ${asset.source}`);
    const existing = fileBytes(root, typedDestination);
    if (desired.has(typedDestination)) continue;
    if (existing && asset.role === 'repository-template') {
      desired.set(typedDestination, existing);
      preservedTemplates.add(typedDestination);
      reasons.set(typedDestination, 'preserve repository-owned template customization');
    } else if (existing && mode === 'migrate') {
      desired.set(typedDestination, existing);
      reasons.set(typedDestination, 'preserve existing accepted document content');
    } else {
      desired.set(typedDestination, bytes);
      reasons.set(typedDestination, `portable asset: ${asset.role}`);
    }
  }
  for (const asset of distribution.catalog.assets) {
    if (asset.role === 'git-hook-runtime') continue;
    const destination = catalogMapping[asset.source];
    if (
      preservedTemplates.has(destination) ||
      origins[destination] ||
      (mode === 'migrate' && fileBytes(root, destination))
    )
      continue;
    if (destination.endsWith('.md')) {
      let text = rewriteMarkdownLinks(
        desired.get(destination)!.toString('utf8'),
        asset.source,
        destination,
        catalogMapping,
      );
      if (decisions['documentation.audiences'] === 'internal') text = setAudience(text, 'internal');
      text = generateMetadata(
        text,
        destination,
        normalizedAnswers,
        config.documentation?.states,
        projectOwner,
      );
      desired.set(destination, Buffer.from(text));
    }
  }
  return { catalogMapping, repositoryTemplates };
}
