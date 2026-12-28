import { assessWork, taskVerification } from './assessment.service.js';
import { Refused } from '../filesystem/filesystem.service.js';
import { ownerReference } from './references.service.js';
import type { WorkReport, WorkSummary, WorkSummaryItem } from './work.types.js';

/** Transient presentation of declared work; never infer completion or change source state. */
export function summarizeWork(report: WorkReport): WorkSummary {
  if (report.state === 'missing' || report.state === 'invalid')
    throw new Refused(`cannot summarize ${report.state} work: ${report.issues.join('; ')}`);
  const summary: WorkSummary = {
    counts: {
      total: report.items.length,
      open: 0,
      initiatives: 0,
      ideas: 0,
      completed: 0,
      cancelled: 0,
    },
    byStatus: {},
    initiatives: [],
    ideas: [],
  };
  const statuses = new Map<string, number>();
  const reference = (source: string, value: string): string => {
    const fragment = value.indexOf('#');
    return (
      ownerReference(report.target, source, value) + (fragment < 0 ? '' : value.slice(fragment))
    );
  };
  for (const { capabilityId, sourceFile, item } of report.items) {
    statuses.set(item.status, (statuses.get(item.status) ?? 0) + 1);
    const entry: WorkSummaryItem = {
      ...(item.workType === 'task' && item.verification !== undefined
        ? { checks: taskVerification(item.verification) }
        : {}),
      capabilityId,
      sourceFile,
      id: item.id,
      title: item.title,
      status: item.status,
      phase: item.phase,
      mode: item.mode,
      implementationStatus: item.implementationStatus,
      blockers: [...item.blockers],
      nextAction: item.nextAction,
      record: reference(sourceFile, item.record),
      ...(typeof item.tracker === 'string' ? { tracker: reference(sourceFile, item.tracker) } : {}),
      ...(Array.isArray(item.dependencies) ? { dependencies: [...item.dependencies] } : {}),
      ...(Array.isArray(item.blockedBy) ? { blockedBy: [...item.blockedBy] } : {}),
      ...(typeof item.completedSlices === 'number'
        ? { completedSlices: item.completedSlices, totalSlices: item.totalSlices }
        : {}),
    };
    if (item.status === 'completed' || item.status === 'cancelled') {
      summary.counts[item.status]++;
      if (item.status === 'completed' && item.workType === 'task') {
        const { completion, findings, residual } = assessWork(report.target, capabilityId, item);
        (summary.completedTasks ??= []).push({
          ...entry,
          completion: completion!,
          findings,
          residual,
          verification: item.verification,
        });
      }
      continue;
    }
    if (item.workType === 'defect') (summary.defects ??= []).push(entry);
    else (item.workType === 'idea' ? summary.ideas : summary.initiatives).push(entry);
  }
  const sort = (a: WorkSummaryItem, b: WorkSummaryItem): number =>
    a.capabilityId.localeCompare(b.capabilityId, 'en') || a.id.localeCompare(b.id, 'en');
  summary.initiatives.sort(sort);
  summary.ideas.sort(sort);
  summary.byStatus = Object.fromEntries([...statuses].sort(([a], [b]) => a.localeCompare(b, 'en')));
  summary.counts.initiatives = summary.initiatives.length;
  summary.counts.ideas = summary.ideas.length;
  if (summary.defects) summary.counts.defects = summary.defects.sort(sort).length;
  summary.counts.open =
    summary.counts.initiatives + summary.counts.ideas + (summary.counts.defects ?? 0);
  return summary;
}
