import type { MigrationPlan } from '../framework.types.js';
import type { WorkReport, WorkSummary } from '../work/work.types.js';

export function humanPreview(plan: MigrationPlan): string {
  const activation = plan.gitGuardActivation
    ? 'Local Git activation after file application: core.hooksPath => ' +
      plan.gitGuardActivation.hooksPath +
      ' (.git/config; no global/system changes).\n'
    : '';
  return (
    'Preview ' +
    plan.id.slice(0, 12) +
    ' for ' +
    plan.root +
    '\n' +
    `${plan.operations.length}` +
    ' file operations; no changes applied. Use --json for the full ' +
    'serialized plan.\n' +
    activation +
    '\n' +
    plan.operations
      .map((operation) => `${operation.kind.padEnd(6)} ${operation.path} (${operation.reason})`)
      .join('\n') +
    '\n'
  );
}

export function humanStatus(report: WorkReport, summary?: WorkSummary): string {
  const line = (value: string): string => value.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ');
  const output = [
    `Stavel status: ${report.state}`,
    `Repository: ${line(report.target)}`,
    report.backend === 'markdown'
      ? 'Work authority: repository Markdown records'
      : `Registry: ${line(report.registryFile)}`,
  ];
  if (summary) {
    const { counts } = summary;
    output.push(
      `${counts.total}` +
        ' total; ' +
        `${counts.open}` +
        ' open (' +
        `${counts.initiatives}` +
        ' initiatives, ' +
        `${counts.ideas}` +
        ' ideas); ' +
        `${counts.completed}` +
        ' completed; ' +
        `${counts.cancelled}` +
        ' cancelled.',
    );
    if (!counts.total) output.push('No work items are registered.');
    else if (!counts.open) output.push('No open work.');
    for (const [title, items] of [
      ['Initiatives', summary.initiatives],
      ['Ideas', summary.ideas],
    ] as const) {
      if (!items.length) continue;
      output.push('', `${title} (${items.length})`);
      for (const item of items) {
        output.push(
          `  ${item.capabilityId}/${item.id}: ${line(item.title)}`,
          '    Status: ' +
            line(item.status) +
            ' | Phase: ' +
            line(item.phase) +
            ' | Mode: ' +
            line(item.mode) +
            ' | Implementation: ' +
            line(item.implementationStatus),
          `    Next: ${line(item.nextAction)}`,
        );
        if (item.blockers.length)
          output.push(`    Blockers: ${item.blockers.map(line).join('; ')}`);
        output.push(`    Record: ${line(item.record)}`);
        if (item.tracker) output.push(`    Tracker: ${line(item.tracker)}`);
        output.push(`    Source: ${line(item.sourceFile)}`);
      }
    }
    output.push(
      '',
      'Declared work state; completion is not independently verified. ' +
        'Use --json for all records and source hashes.',
    );
  }
  if (report.issues.length)
    output.push('', ...report.issues.map((issue) => `Finding: ${line(issue)}`));
  return output.join('\n') + '\n';
}
