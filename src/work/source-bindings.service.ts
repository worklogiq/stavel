import { Refused } from '../filesystem/filesystem.service.js';
import type { SourceReference } from '../lifecycle/lifecycle.types.js';
import type { WorkReport } from './work.types.js';

/** Every source consulted while deriving a work effect participates in its sealed preconditions. */
export function bindWorkSources(
  report: WorkReport,
  inputs: Record<string, string | null>,
  references: SourceReference[] = [],
): void {
  for (const [name, sha256] of Object.entries(inputs)) {
    const prior = report.sources.find((source) => source.path === name);
    if (prior && prior.sha256 !== sha256)
      throw new Refused(`work source changed during discovery: ${name}`);
    if (!prior) report.sources.push({ path: name, sha256 });
  }
  if (references.length) {
    const existing = new Set(
      (report.sourceReferences ?? []).map((reference) => JSON.stringify(reference)),
    );
    report.sourceReferences ??= [];
    for (const reference of references) {
      const identity = JSON.stringify(reference);
      if (!existing.has(identity)) {
        report.sourceReferences.push(reference);
        existing.add(identity);
      }
    }
  }
}
