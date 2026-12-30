import { readPhilosophyLock, philosophyLockPath } from './philosophy-lock.service.js';
import type { PhilosophyConsumerLock } from './philosophy-planning.types.js';

/** Pack-owned source and envelopes must never be restored as full-file framework seed assets. */
export function philosophyOwnership(root: string) {
  return philosophyLockOwnership(readPhilosophyLock(root));
}

export function philosophyLockOwnership(lock: PhilosophyConsumerLock) {
  const targets = new Set(lock.packs.flatMap((pack) => pack.selections.map((item) => item.target)));
  const paths = new Set([
    philosophyLockPath,
    ...targets,
    ...lock.packs.flatMap((pack) => [
      ...(pack.retained ?? []).flatMap((p) =>
        ['philosophy-pack.json', ...Object.keys(p.contentHashes)].map(
          (name) => p.cachePath + '/' + name,
        ),
      ),
      ...(pack.selectionProfile ? [pack.selectionProfile.cachePath + '/philosophy-pack.json'] : []),
      `${pack.cachePath}/philosophy-pack.json`,
      ...Object.keys(pack.contentHashes).map((name) => `${pack.cachePath}/${name}`),
      ...(pack.profiles ?? []).map((profile) => `${profile.cachePath}/philosophy-pack.json`),
    ]),
  ]);
  return { lock, targets, paths, hasPacks: lock.packs.length > 0 };
}
