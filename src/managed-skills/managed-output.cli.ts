import { jsonText } from '../filesystem/filesystem.service.js';
import type { ManagedSkillsMutationResult } from './managed-cli.types.js';
import type { applyManagedSkills } from './managed-skills.service.js';
import type { ManagedSkillsInspection, ManagedSkillsPlan } from './managed-skills.types.js';

export function line(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ');
}

export function humanInspection(report: ManagedSkillsInspection): string {
  const output = [
    `Stavel skills (${report.scope}): ${line(report.root)}`,
    `Source: Stavel ${line(report.frameworkVersion)} at ${line(report.sourceRoot)}`,
    `Source fingerprint: ${report.sourceFingerprint}`,
  ];
  output.push(`Source kind ${report.reference.kind}, provenance ${report.reference.provenance}`);
  if (report.inputRequired)
    output.push(
      'Host selection is required. Use --agent codex,claude-code to select one or both hosts.',
    );
  for (const item of report.installations) {
    output.push(`${item.host}: ${item.state} — ${line(item.absoluteDestination)}`);
    output.push(
      `  Disk ${item.integrity}, reference ${item.freshness}, loaded session ${item.active}`,
    );
    if (item.receipt)
      output.push(
        `  Installed: Stavel ${line(item.receipt.frameworkVersion)}; ` +
          `fingerprint ${item.receipt.sourceFingerprint}`,
      );
    for (const finding of item.findings) output.push(`  Finding: ${line(finding)}`);
    if (item.additions.length) output.push(`  Unowned additions: ${item.additions.length}`);
    if (item.state === 'stale')
      output.push('  Use stavel update explicitly to refresh this installation.');
  }
  if (report.recovery) {
    output.push(
      'Recovery required: ' +
        line(report.recovery.journal) +
        '; ' +
        (report.recovery.managedPlanAvailable
          ? 'the original managed plan is available in the journal. Use skills ' +
            'resume or skills rollback with --journal and an explicit ' +
            '--user-home or project --scope/--target.'
          : 'use the retained original --plan with skills resume or skills rollback.'),
    );
    if (report.recovery.finding)
      output.push(`  Recovery finding: ${line(report.recovery.finding)}`);
  }
  output.push(...report.notes);
  return output.join('\n') + '\n';
}

export function renderMutation(
  action: string,
  wrapper: ManagedSkillsPlan,
  result: ReturnType<typeof applyManagedSkills>,
  out: (text: string) => void,
  json: boolean,
): void {
  const state = wrapper.residuals.length
    ? 'completed-with-residuals'
    : result.changed
      ? 'complete'
      : 'unchanged';
  const source = {
    root: wrapper.sourceRoot,
    frameworkVersion: wrapper.inspection.frameworkVersion,
    fingerprint: wrapper.sourceFingerprint,
  };
  const installations: ManagedSkillsMutationResult['installations'] =
    wrapper.inspection.installations.map((item) => ({
      host: item.host,
      destination: item.destination,
      previousVersion: item.receipt?.frameworkVersion ?? null,
      ...(action === 'remove'
        ? {}
        : { installedVersion: source.frameworkVersion, sourceFingerprint: source.fingerprint }),
      discovery: 'unverified',
      invocation: 'unverified',
    }));
  if (json) {
    const report: ManagedSkillsMutationResult = {
      state,
      operation: action,
      root: wrapper.root,
      scope: wrapper.request.scope,
      hosts: wrapper.request.hosts,
      source,
      installations,
      residuals: wrapper.residuals,
      result,
    };
    out(jsonText(report));
  } else
    out(
      'Managed skills ' +
        action +
        ': ' +
        state +
        ' (' +
        wrapper.request.scope +
        '); ' +
        `${result.changed}` +
        ' file changes.\n' +
        `Source: Stavel ${line(source.frameworkVersion)} at ${line(source.root)}\n` +
        `Source fingerprint: ${source.fingerprint}\n` +
        installations
          .map(
            (item) =>
              `${item.host}: ${line(item.destination)}` +
              (item.installedVersion ? `; installed Stavel ${line(item.installedVersion)}` : ''),
          )
          .join('\n') +
        '\n' +
        (wrapper.residuals.length
          ? `Preserved residuals:\n${wrapper.residuals.map(line).join('\n')}\n`
          : '') +
        'Host discovery and invocation remain unverified.\n',
    );
}
