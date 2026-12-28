import {
  Refused,
  digest,
  fileHash,
  jsonText,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import type { MutationChange } from '../effects/effects.types.js';
import { archiveDiscoveryInputs } from './archive-discovery.service.js';
import { bindWorkSources } from './source-bindings.service.js';
import { settings } from './configuration.service.js';
import type { WorkOptions, WorkPlan, WorkReport } from './work.types.js';

export function markdownWorkPlan(
  options: WorkOptions,
  report: WorkReport,
  operation: WorkPlan['operation'],
  proposed: MutationChange[],
): WorkPlan {
  const changes = proposed
    .map((entry) => {
      if (entry.content === null) throw new Refused('native work plans preserve source documents');
      const bytes = Buffer.from(entry.content),
        beforeHash = fileHash(report.target, entry.path);
      return {
        path: entry.path,
        beforeHash,
        afterHash: digest(bytes),
        content: bytes.toString('base64'),
        encoding: 'base64' as const,
      };
    })
    .filter((entry) => entry.beforeHash !== entry.afterHash);
  validateDestinations(changes.map((entry) => entry.path));
  const projected = changes
    .filter((entry) => entry.beforeHash === null && entry.path.toLowerCase().endsWith('.md'))
    .map((e) => e.path);
  bindWorkSources(report, archiveDiscoveryInputs(report.target, projected, 'work'));
  const sources = structuredClone(report.sources);
  for (const entry of changes)
    if (!sources.some((source) => source.path === entry.path))
      sources.push({ path: entry.path, sha256: entry.beforeHash });
  const body = {
    schemaVersion: 2 as const,
    kind: 'stavel-work-plan' as const,
    backend: 'markdown' as const,
    ...settings(options),
    operation,
    mechanism: 'deterministic' as const,
    warnings: [],
    sources,
    sourceInventories: report.sourceInventories,
    ...(report.sourceReferences?.length ? { sourceReferences: report.sourceReferences } : {}),
    changes,
  };
  return { ...body, id: digest(jsonText(body)) };
}

export function markdownComposition(value: WorkPlan) {
  return {
    inputs: Object.fromEntries(value.sources.map((source) => [source.path, source.sha256])),
    sourceInventories: value.sourceInventories,
    sourceReferences: value.sourceReferences,
    changes: value.changes.map((entry) => ({
      path: entry.path,
      content: Buffer.from(entry.content, entry.encoding === 'base64' ? 'base64' : 'utf8'),
      reason: `compose native Markdown work ${value.operation}`,
    })),
  };
}
