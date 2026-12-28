import { priorStoryAsset, priorStoryTemplate } from '../configuration/retired-story.service.js';
import { documentText } from '../markdown/document-metadata.service.js';
import path from 'node:path';
import { assetDelivery, leanDelivery } from '../distribution/asset-delivery.service.js';
import { Refused, fileBytes } from '../filesystem/filesystem.service.js';
import { rewriteMarkdownLinks } from '../markdown/markdown.service.js';
import { fixedFilenames, renameDocument } from '../naming/naming.service.js';
import { generateMetadata, remapAsset, setAudience } from './documents.service.js';
import type { PlannedCatalogAssets, PlanningContext } from './planning.types.js';
import { repositoryDeliveryLinks } from './delivery-links.service.js';
import { planLeanNavigation } from './lean-navigation.service.js';
import { selectRetiredAssets } from './retired-assets.service.js';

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
  const deliveries = distribution.catalog.assets.flatMap((asset) => {
    if (asset.source === priorStoryTemplate) return [];
    const delivery = assetDelivery(distribution.catalog, asset, 'repository', config);
    return delivery ? [{ asset, delivery }] : [];
  });
  const selected = config.documentation?.selectedTemplates;
  if (Array.isArray(selected))
    for (const id of selected) {
      if (id === priorStoryTemplate || id === priorStoryAsset) continue;
      if (
        !deliveries.some(
          ({ asset, delivery }) =>
            delivery.ownership === 'seed' && (asset.id === id || asset.source === id),
        )
      )
        throw new Refused(`unknown or unavailable selected repository template: ${String(id)}`);
    }
  for (const { asset, delivery } of deliveries) {
    const destination = remapAsset(delivery.path, frameworkRoot, config);
    const filename = path.posix.basename(destination);
    const typedDestination =
      destination.endsWith('.md') && !fixedFilenames.has(filename)
        ? renameDocument(destination, naming, config.documentation?.kinds ?? [])
        : destination;
    catalogMapping[asset.source] = typedDestination;
    if (context.philosophyOwnedPaths?.has(typedDestination)) {
      if (
        !asset.source.startsWith('docs/internal/philosophies/') ||
        !asset.source.endsWith('.philosophy.md')
      )
        throw new Refused(
          'reserved initialization instruction or framework target cannot be pack-owned: ' +
            typedDestination,
        );
      continue;
    }
    if (delivery.ownership === 'seed') repositoryTemplates.add(typedDestination);
    const bytes = fileBytes(distribution.root, asset.source);
    if (!bytes) throw new Refused(`missing source asset: ${asset.source}`);
    const existing = fileBytes(root, typedDestination);
    const priorTemplates = context.inspection.manifest?.repository_templates as
      Record<string, unknown> | undefined;
    const priorFiles = context.inspection.manifest?.files as Record<string, unknown> | undefined;
    if (
      delivery.ownership === 'seed' &&
      !existing &&
      (priorTemplates?.[typedDestination] || priorFiles?.[typedDestination])
    )
      throw new Refused(
        `repository-owned template is missing: ${typedDestination}; ` +
          'restore its customized bytes before repeat adoption',
      );
    if (desired.has(typedDestination)) continue;
    if (existing && delivery.ownership === 'seed') {
      desired.set(typedDestination, existing);
      preservedTemplates.add(typedDestination);
      reasons.set(typedDestination, 'preserve repository-owned template customization');
    } else if (existing && mode === 'migrate') {
      desired.set(typedDestination, existing);
      reasons.set(typedDestination, 'preserve existing accepted document content');
    } else {
      desired.set(typedDestination, bytes);
      reasons.set(typedDestination, delivery.purpose);
    }
  }
  if (leanDelivery(config)) {
    const home = frameworkRoot ?? config.documentation?.roots?.[0] ?? 'docs/internal';
    for (const source of [
      'docs/internal/index.md',
      'docs/internal/dev/project-profile.overview.md',
    ])
      catalogMapping[source] = source.endsWith('/index.md')
        ? remapAsset(source, home, config)
        : renameDocument(
            remapAsset(source, home, config),
            naming,
            config.documentation?.kinds ?? [],
          );
  }
  for (const { asset } of deliveries) {
    const destination = catalogMapping[asset.source];
    if (
      context.philosophyOwnedPaths?.has(destination) ||
      preservedTemplates.has(destination) ||
      origins[destination] ||
      (mode === 'migrate' && fileBytes(root, destination))
    )
      continue;
    if (destination.endsWith('.md')) {
      let text = (leanDelivery(config) ? repositoryDeliveryLinks : rewriteMarkdownLinks)(
        documentText(desired.get(destination)!, destination),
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
        config.documentation,
        new Date().toISOString().slice(0, 10),
      );
      desired.set(destination, Buffer.from(text));
    }
  }
  planLeanNavigation(context, catalogMapping);
  selectRetiredAssets(context, catalogMapping);
  return { catalogMapping, repositoryTemplates };
}
