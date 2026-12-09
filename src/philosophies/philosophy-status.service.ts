import { Refused, targetRoot } from '../filesystem/filesystem.service.js';
import {
  PhilosophyCacheError,
  readAcceptedPhilosophyCache,
  readAcceptedPhilosophyProfile,
} from './philosophy-cache.service.js';
import { philosophyEnvelope, philosophyIncludeTarget } from './philosophy-composition.service.js';
import {
  philosophyLockPath,
  readPhilosophyLock,
  requiredPhilosophyBytes,
} from './philosophy-lock.service.js';
import type { PhilosophyStatusReport } from './philosophy-planning.types.js';

export function inspectPhilosophyStatus(options: { root: string }): PhilosophyStatusReport {
  const root = targetRoot(options.root);
  const report: PhilosophyStatusReport = { root, state: 'not-adopted', packs: [], diagnostics: [] };
  let lock: ReturnType<typeof readPhilosophyLock>;
  try {
    lock = readPhilosophyLock(root);
  } catch (error) {
    report.state = 'invalid';
    report.diagnostics.push({
      ruleId: 'philosophy-lock',
      severity: 'error',
      path: philosophyLockPath,
      message: error instanceof Error ? error.message : String(error),
    });
    return report;
  }
  if (!lock.packs.length) return report;
  report.state = 'intact';
  for (const pack of [...lock.packs].sort((left, right) => left.id.localeCompare(right.id, 'en'))) {
    let cache: ReturnType<typeof readAcceptedPhilosophyCache> | undefined;
    try {
      cache = readAcceptedPhilosophyCache(root, pack);
    } catch (error) {
      report.state = 'modified';
      report.diagnostics.push({
        ruleId: 'philosophy-cache',
        severity: 'error',
        path:
          error instanceof PhilosophyCacheError
            ? error.path
            : `${pack.cachePath}/philosophy-pack.json`,
        message: error instanceof Error ? error.message : String(error),
      });
    }
    const targets = pack.selections.map((selection) => {
      let intact = false;
      try {
        const text = requiredPhilosophyBytes(root, selection.target).toString('utf8');
        if (cache) {
          const document = cache.manifest.documents.find((item) => item.id === selection.id)!;
          const includeTarget = philosophyIncludeTarget(
            selection.target,
            `${pack.cachePath}/${document.path}`,
          );
          const envelope = philosophyEnvelope(text, includeTarget);
          if (envelope.sha256 !== selection.managedSha256)
            throw new Refused('accepted philosophy managed content changed');
          intact = true;
        }
      } catch (error) {
        report.state = 'modified';
        report.diagnostics.push({
          ruleId: 'philosophy-managed-content',
          severity: 'error',
          path: selection.target,
          message: error instanceof Error ? error.message : String(error),
        });
      }
      return { id: selection.id, target: selection.target, intact };
    });
    const profiles = pack.profiles?.map((profile) => {
      let intact = false;
      try {
        readAcceptedPhilosophyProfile(root, pack.id, profile);
        intact = true;
      } catch (error) {
        report.state = 'modified';
        report.diagnostics.push({
          ruleId: 'philosophy-profile',
          severity: 'error',
          path: `${profile.cachePath}/philosophy-pack.json`,
          message: error instanceof Error ? error.message : String(error),
        });
      }
      return { id: profile.id, version: profile.version, intact };
    });
    report.packs.push({
      id: pack.id,
      version: pack.version,
      source: { ...pack.source },
      targets,
      ...(profiles === undefined ? {} : { profiles }),
    });
  }
  return report;
}
