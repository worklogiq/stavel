import type { Asset, AssetCatalog, AssetDelivery, FrameworkConfig } from '../framework.types.js';
import { Refused, relativeName, validateDestinations } from '../filesystem/filesystem.service.js';

export function leanDelivery(config: FrameworkConfig): boolean {
  const value = config.documentation?.delivery;
  if (value !== undefined && !['lean', 'legacy'].includes(String(value)))
    throw new Refused('documentation.delivery must be lean or legacy');
  return value === 'lean';
}

/** One destination classifier; schema 1 retains its explicit legacy copy behavior. */
export function assetDelivery(
  catalog: AssetCatalog,
  asset: Asset,
  destination: AssetDelivery['destination'],
  config?: FrameworkConfig,
): AssetDelivery | undefined {
  // Release guidance belongs to the distribution even when legacy adoption copies framework files.
  if (destination === 'repository' && asset.source === 'config/changes.catalog.json')
    return undefined;
  if (destination === 'repository' && (!config || !leanDelivery(config))) {
    if (asset.role === 'git-hook-runtime') return undefined;
    return {
      destination,
      path: asset.target,
      ownership: asset.role === 'repository-template' ? 'seed' : 'managed',
      selection: 'legacy',
      purpose: 'Preserve the selected legacy adoption footprint.',
    };
  }
  if (catalog.schemaVersion === 1) {
    if (destination === 'skill')
      return {
        destination,
        path: asset.source,
        ownership: 'distribution',
        selection: 'core',
        purpose: 'Complete offline framework distribution.',
      };
    if (destination === 'runtime' && asset.role === 'git-hook-runtime')
      return {
        destination,
        path: asset.target,
        ownership: 'runtime',
        selection: 'on-demand',
        purpose: 'Selected Git protection runtime.',
        feature: 'gitProtection',
      };
    return undefined;
  }
  const delivery = asset.deliveries?.find((entry) => entry.destination === destination);
  if (!delivery || delivery.selection === 'legacy') return undefined;
  if (destination !== 'repository' || delivery.selection === 'core') return delivery;
  const selected = config?.documentation?.selectedTemplates;
  return Array.isArray(selected) &&
    selected.some((value) => value === asset.id || value === asset.source)
    ? delivery
    : undefined;
}

export function validateAssetCatalog(catalog: AssetCatalog): void {
  if (
    catalog.product !== 'stavel' ||
    ![1, 2].includes(catalog.schemaVersion) ||
    !Array.isArray(catalog.assets)
  )
    throw new Refused(
      'unsupported Stavel assets catalog; expected product stavel, schemaVersion 1 or 2 ' +
        'and assets array. Use the complete Stavel package or skill export.',
    );
  const ids = new Set<string>();
  for (const asset of catalog.assets) {
    relativeName(asset.source);
    relativeName(asset.target);
    if (typeof asset.role !== 'string' || !asset.role.trim())
      throw new Refused('unsupported asset role');
    if (catalog.schemaVersion === 1) continue;
    if (
      typeof asset.id !== 'string' ||
      !/^[a-z0-9][a-z0-9.-]*$/.test(asset.id) ||
      ids.has(asset.id)
    )
      throw new Refused('unsupported or duplicate asset identity');
    ids.add(asset.id);
    if (!Array.isArray(asset.deliveries) || !asset.deliveries.length)
      throw new Refused('unsupported asset delivery records');
    const destinations = new Set<string>();
    for (const entry of asset.deliveries) {
      if (
        !['skill', 'repository', 'runtime'].includes(entry.destination) ||
        destinations.has(entry.destination) ||
        !['distribution', 'managed', 'seed', 'runtime'].includes(entry.ownership) ||
        !['core', 'on-demand', 'legacy'].includes(entry.selection) ||
        typeof entry.purpose !== 'string' ||
        !entry.purpose.trim()
      )
        throw new Refused('unsupported or conflicting asset delivery');
      relativeName(entry.path);
      destinations.add(entry.destination);
      if (
        (entry.destination === 'skill' &&
          (entry.ownership !== 'distribution' ||
            entry.path !== asset.source ||
            entry.selection !== 'core')) ||
        (entry.destination === 'runtime' && (entry.ownership !== 'runtime' || !entry.feature)) ||
        (entry.destination === 'repository' && !['managed', 'seed'].includes(entry.ownership))
      )
        throw new Refused('asset delivery ownership does not match destination');
    }
    if (!destinations.has('skill'))
      throw new Refused('complete distribution must include every registered asset');
  }
  validateDestinations(catalog.assets.map((asset) => asset.source));
  for (const destination of ['repository', 'runtime'] as const)
    validateDestinations(
      catalog.assets.flatMap(
        (asset) =>
          asset.deliveries
            ?.filter((entry) => entry.destination === destination)
            .map((entry) => entry.path) ?? [],
      ),
    );
}
