import { jsonText, Refused } from '../filesystem/filesystem.service.js';
import type { PhilosophyConfiguration } from '../philosophies/philosophy-packs.types.js';
import type { PhilosophyPackPlanningOptions } from '../philosophies/philosophy-planning.types.js';

/** An explicit selection migration cannot leave contradictory standing policy behind. */
export function assertPhilosophySelectionPolicy(
  policy: PhilosophyConfiguration | undefined,
  packId: string,
  options: PhilosophyPackPlanningOptions,
): void {
  if (!options.selectionMigration || policy === undefined) return;
  const configured = policy.packs.find((pack) => pack.id === packId);
  const selected = (entries: Array<{ id: string; target: string }>) =>
    entries
      .map(({ id, target }) => ({ id, target }))
      .sort((left, right) => left.id.localeCompare(right.id, 'en'));
  const desired = selected(options.selections);
  const aligned = configured
    ? (desired.length > 0 || Boolean(configured.profiles?.length)) &&
      configured.source.repository === options.source.repository &&
      configured.source.ref === options.source.ref &&
      (configured.source.provider ?? 'github.com') === (options.source.provider ?? 'github.com') &&
      configured.source.directory === options.source.directory &&
      jsonText(selected(configured.selections)) === jsonText(desired)
    : desired.length === 0;
  if (!aligned)
    throw new Refused(
      'philosophy selection migration conflicts with standing policy; align configured selections first',
    );
}
