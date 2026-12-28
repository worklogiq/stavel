import { Refused, targetRoot, digest, fileBytes } from '../filesystem/filesystem.service.js';
import {
  comparePack,
  inspectOrientation,
  type ComparisonInput,
} from './pack-comparison.service.js';
import { pinFor } from './philosophy-lock.service.js';
import { checkRequirements } from './subject-pins.service.js';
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

export function inspectPhilosophyStatus(options: {
  root: string;
  upstream?: ComparisonInput;
}): PhilosophyStatusReport {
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
  if (!lock.packs.length && !options.upstream && !fileBytes(root, '.stavel/runtime/writer.lock'))
    return report;
  report.state = 'intact';
  report.upstream = { state: 'unknown' };
  if (fileBytes(root, '.stavel/runtime/writer.lock')) {
    report.state = 'invalid';
    report.diagnostics.push({
      ruleId: 'philosophy-recovery',
      severity: 'error',
      path: philosophyLockPath,
      message: 'Recover pending transaction before asserting readiness',
    });
    return report;
  }
  report.provenance = [];
  if (!lock.packs.length) report.state = 'not-adopted';
  for (const pack of [...lock.packs].sort((left, right) => left.id.localeCompare(right.id, 'en'))) {
    let cache: ReturnType<typeof readAcceptedPhilosophyCache> | undefined;
    try {
      cache = readAcceptedPhilosophyCache(root, pack);
      const rows = inspectOrientation(root, pack);
      report.provenance.push(...rows);
      for (const row of rows)
        if (row.state === 'stale')
          report.diagnostics.push({
            ruleId: 'philosophy-provenance',
            severity: 'warning',
            path: row.path,
            message: 'Review stale reading authority: ' + row.target,
          });
      checkRequirements(
        cache.manifest.documents,
        (pack.profiles ?? []).map((p) => ({
          id: p.id,
          ...readAcceptedPhilosophyProfile(root, pack.id, p),
        })),
      );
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
      const pin = pinFor(pack, selection.id);
      let authoredChanged: boolean | undefined;
      try {
        const text = requiredPhilosophyBytes(root, selection.target).toString('utf8');
        if (cache) {
          const document = cache.manifest.documents.find((item) => item.id === selection.id)!;
          const includeTarget = philosophyIncludeTarget(
            selection.target,
            pin.cachePath + '/' + document.path,
          );
          const envelope = philosophyEnvelope(text, includeTarget);
          if (selection.authoredSha256)
            authoredChanged =
              digest(text.slice(0, envelope.start) + text.slice(envelope.end)) !==
              selection.authoredSha256;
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
      return {
        id: selection.id,
        target: selection.target,
        intact,
        ...(lock.schemaVersion === 2
          ? { source: pin.source, version: pin.version, authoredChanged }
          : {}),
      };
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
      ...(pack.omissions ? { omissions: pack.omissions } : {}),
      ...(pack.selectionProfile ? { selectionProfile: pack.selectionProfile } : {}),
      source: { ...pack.source },
      targets,
      ...(profiles === undefined ? {} : { profiles }),
    });
  }
  if (options.upstream) {
    try {
      report.upstream = {
        state: 'compared',
        comparison: comparePack(root, lock.packs, options.upstream),
      };
    } catch (error) {
      const reason = error instanceof Refused ? error.message : 'Local candidate unavailable';
      report.upstream = { state: 'unavailable', reason };
      report.diagnostics.push({
        ruleId: 'philosophy-upstream',
        severity: 'warning',
        path: philosophyLockPath,
        message: reason,
      });
    }
  }
  return report;
}
