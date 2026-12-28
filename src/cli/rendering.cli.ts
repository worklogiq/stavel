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
        (counts.defects ? ' ideas, ' + counts.defects + ' defects); ' : ' ideas); ') +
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
      ['Defects', summary.defects ?? []],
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
        if (item.checks)
          output.push(
            '    ' + [...item.checks.unresolved, ...item.checks.notes].map(line).join(' | '),
          );
        if (item.blockedBy?.length)
          output.push('    Waiting on: ' + item.blockedBy.map((id) => line(String(id))).join(', '));
        if (item.blockers.length)
          output.push(`    Blockers: ${item.blockers.map(line).join('; ')}`);
        output.push(`    Record: ${line(item.record)}`);
        if (item.tracker) output.push(`    Tracker: ${line(item.tracker)}`);
        output.push(`    Source: ${line(item.sourceFile)}`);
      }
    }
    if (summary.completedTasks?.length) output.push('', 'Completed TASKs');
    for (const task of summary.completedTasks ?? []) {
      const basis =
        task.completion === 'user-directed'
          ? 'done by request'
          : task.completion === 'reviewed'
            ? task.findings.length
              ? 'previously reviewed, now unverified'
              : 'reviewed'
            : 'unknown basis';
      const details = [
        basis,
        'implementation ' + task.implementationStatus,
        ...(task.checks?.unresolved ?? []),
        ...(task.checks?.notes ?? []),
        ...(task.residual.length ? [task.residual.length + ' outstanding criteria'] : []),
        ...task.blockers,
        ...task.findings.filter(
          (f) =>
            !task.checks?.unresolved.includes(f) &&
            ![
              'outstanding acceptance criteria',
              'unresolved blockers',
              'historical completion basis unknown',
              'done by request without a passing REVIEW',
            ].includes(f),
        ),
      ];
      output.push(
        '  ' + line(task.capabilityId + '/' + task.id) + ': ' + details.map(line).join(' | '),
      );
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
