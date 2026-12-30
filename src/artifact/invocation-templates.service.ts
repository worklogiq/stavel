import { Refused, fileBytes } from '../filesystem/filesystem.service.js';
import type { Distribution } from '../framework.types.js';
import type { ArtifactCatalog } from './artifact.types.js';

/** Invocation-only sources are discoverable without becoming standalone artifact commands. */
export function validateInvocationTemplates(catalog: ArtifactCatalog, distribution: Distribution) {
  const routes = catalog.invocationTemplates;
  if (routes === undefined && catalog.version === 1) return;
  if (!Array.isArray(routes)) throw new Refused('missing invocation template routes');
  const ids = new Set<string>();
  const paths = new Set(catalog.artifacts.map((a) => a.template));
  for (const item of routes) {
    if (
      !item ||
      typeof item.id !== 'string' ||
      !/^invocation\.[a-z][a-z0-9-]*$/.test(item.id) ||
      ids.has(item.id) ||
      paths.has(item.template) ||
      typeof item.route !== 'string' ||
      !item.route.trim()
    )
      throw new Refused('ambiguous or missing invocation template route');
    const asset = distribution.catalog.assets.find((a) => a.source === item.template);
    if (
      !asset ||
      !asset.source.endsWith('.template.md') ||
      !['template', 'repository-template'].includes(asset.role) ||
      !asset.deliveries?.some((d) => d.destination === 'skill') ||
      !fileBytes(distribution.root, asset.source)?.length
    )
      throw new Refused('missing portable invocation template: ' + item.id);
    ids.add(item.id);
    paths.add(item.template);
  }
  for (const asset of distribution.catalog.assets)
    if (asset.source.endsWith('.template.md') && !paths.has(asset.source))
      throw new Refused('unrouted template: ' + asset.source);
}
