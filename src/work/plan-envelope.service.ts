import {
  Refused,
  digest,
  fileHash,
  jsonText,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import { archiveDiscoveryInputs } from './archive-discovery.service.js';
import { settings } from './configuration.service.js';
import { ownerReference } from './references.service.js';
import type { WorkChange, WorkItem, WorkOptions, WorkPlan, WorkSource } from './work.types.js';

export function timestamp(options: WorkOptions): string {
  const value = options.now ?? new Date().toISOString();
  if (!Number.isFinite(Date.parse(value)))
    throw new Refused('work timestamp must be an ISO-compatible date');
  return value;
}

export function change(target: string, name: string, value: unknown): WorkChange | undefined {
  const content = jsonText(value);
  const beforeHash = fileHash(target, name);
  const afterHash = digest(content);
  return beforeHash === afterHash ? undefined : { path: name, beforeHash, afterHash, content };
}

export function plan(
  options: WorkOptions,
  operation: WorkPlan['operation'],
  sources: WorkSource[],
  changes: Array<WorkChange | undefined>,
): WorkPlan {
  const base = {
    schemaVersion: 1 as const,
    kind: 'stavel-work-plan' as const,
    ...settings(options),
    operation,
    mechanism: 'deterministic' as const,
    warnings: [] as string[],
    sources,
    changes: changes.filter((item): item is WorkChange => !!item),
  };
  validateDestinations(base.changes.map((item) => item.path));
  for (const item of base.changes)
    if (!base.sources.some((source) => source.path === item.path))
      base.sources.push({ path: item.path, sha256: item.beforeHash });
  for (const entry of base.changes) {
    if (entry.path.startsWith('.stavel-config/evidence/sha256/')) continue;
    const value = JSON.parse(entry.content) as Record<string, unknown>;
    if (Array.isArray(value.items))
      for (const item of value.items as WorkItem[])
        for (const field of ['record', 'tracker'])
          if (item[field] !== undefined) {
            const name = ownerReference(base.target, entry.path, item[field] as string);
            if (!base.sources.some((source) => source.path === name))
              base.sources.push({ path: name, sha256: fileHash(base.target, name) });
          }
  }
  const projected = base.sources
    .filter(
      (source) =>
        source.sha256 === null && !source.path.startsWith('.stavel-config/evidence/sha256/'),
    )
    .map((source) => source.path);
  for (const [path, sha256] of Object.entries(
    archiveDiscoveryInputs(base.target, projected, 'work'),
  ))
    if (!base.sources.some((source) => source.path === path)) base.sources.push({ path, sha256 });
  return { ...base, id: digest(jsonText(base)) };
}
