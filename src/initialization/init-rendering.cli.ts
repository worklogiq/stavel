import type { InitSummaryChildren, InitSummarySessionReset } from './init-cli.types.js';
import { jsonText } from '../filesystem/filesystem.service.js';
import type { InitCliRequest } from './init-cli.types.js';
import { applyInitOrchestration } from './init-orchestration.service.js';
import type { InitOrchestrationPlan } from './init-orchestration.types.js';

export function previewDocument(
  plan: InitOrchestrationPlan,
  extras: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    state: 'preview',
    product: 'stavel',
    root: plan.root,
    operations: plan.repository.operations,
    plan,
    readiness: plan.repositoryReadiness,
    skills: plan.skills.inspection,
    ...(plan.sessionReset ? { sessionReset: plan.sessionReset } : {}),
    ...extras,
  };
}

export function humanSummary(
  plan: InitOrchestrationPlan,
  state: string,
  children?: InitSummaryChildren,
  sessionReset?: InitSummarySessionReset,
): string {
  const lines = [
    `Init: ${state}`,
    `Repository: ${plan.root}`,
    'Skills: ' +
      plan.skills.request.scope +
      ' / ' +
      plan.skills.request.hosts.join(', ') +
      ' at ' +
      plan.skills.root,
    `Order: ${plan.order.join(' then ')}`,
  ];
  const setup = plan.repository.decisions.bootstrap;
  if (setup) lines.push('Current setup choices (no shared review authorization)', jsonText(setup));
  if (children)
    for (const domain of ['repository', 'skills'] as const) {
      const child = children[domain];
      lines.push(
        domain +
          ': ' +
          child.state +
          '; ' +
          `${child.changed === null ? 'unknown number of' : child.changed}` +
          ' file changes' +
          (child.journal ? `; journal ${child.journal}` : ''),
      );
      if (child.guardJournal) lines.push(`${domain} guard recovery journal: ${child.guardJournal}`);
      if (child.message) lines.push(`${domain} finding: ${child.message}`);
    }
  else
    lines.push(
      'Planned repository operations: ' +
        `${plan.repository.operations.length}` +
        '; skill operations: ' +
        `${plan.skills.plan.operations.length}` +
        '. No changes applied.',
      'Use --preview --json to retain the complete sealed compound plan.',
    );
  for (const item of plan.skills.inspection.installations)
    lines.push(`${item.host}: ${item.absoluteDestination}`);
  if (plan.sessionReset)
    lines.push(
      'Selected session reset: ' +
        plan.sessionReset.file +
        (plan.sessionReset.beforeHash === null
          ? ' (already absent)'
          : ' (only after both children succeed)'),
    );
  if (sessionReset)
    lines.push(
      'Session reset: ' +
        sessionReset.state +
        (sessionReset.message ? `; ${sessionReset.message}` : ''),
    );
  lines.push('Installed bytes do not verify host discovery or invocation.');
  return lines.join('\n') + '\n';
}

export async function finish(
  plan: InitOrchestrationPlan,
  request: InitCliRequest,
  preset?: import('../guided/guided.types.js').GuidedInitResult['preset'],
): Promise<number> {
  const { flags, values, out, error } = request;
  const human = Boolean(request.ask) && !flags.has('json') && !flags.has('non-interactive');
  // Never expose a draft or ask for approval until both children pass preflight.
  // Direct application performs the same check internally, including on no-op plans.
  if (flags.has('preview') || flags.has('dry-run')) {
    const preflight = await applyInitOrchestration(plan, { dryRun: true });
    out(
      human
        ? humanSummary(plan, flags.has('dry-run') ? 'preflight passed; preview only' : 'preview') +
            (preset ? jsonText(preset) : '')
        : jsonText(
            previewDocument(plan, { preset, ...(flags.has('dry-run') ? { preflight } : {}) }),
          ),
    );
    return 0;
  }
  if (values.plan) await applyInitOrchestration(plan, { dryRun: true });
  const unchanged =
    plan.repository.operations.length === 0 &&
    !plan.repository.gitGuardActivation &&
    plan.skills.plan.operations.length === 0 &&
    (!plan.sessionReset || plan.sessionReset.beforeHash === null);
  if (unchanged) {
    const result = await applyInitOrchestration(plan);
    const state = result.ok ? 'already-initialized' : result.state;
    out(
      human
        ? humanSummary(plan, state, result.children, result.sessionReset)
        : jsonText({
            product: 'stavel',
            ...result,
            state,
            questions: [],
            changed: 0,
            readiness: result.verification?.repository.readiness ?? plan.repositoryReadiness,
            skills: result.verification?.skills ?? plan.skills.inspection,
            planId: plan.id,
          }),
    );
    return result.ok ? 0 : 1;
  }
  const ask = flags.has('json') || flags.has('non-interactive') ? undefined : request.ask;
  const automaticCompatibility = Boolean(values.name && request.answers);
  if (!flags.has('apply') && !values.plan && !automaticCompatibility)
    await applyInitOrchestration(plan, { dryRun: true });
  const shouldApply =
    flags.has('apply') ||
    Boolean(values.plan) ||
    automaticCompatibility ||
    (ask &&
      (
        await ask(
          'Review the complete init preview:\n' +
            jsonText({
              root: plan.root,
              order: plan.order,
              sessionReset: plan.sessionReset,
              repository: {
                root: plan.repository.root,
                operations: plan.repository.operations.map((operation) => ({
                  kind: operation.kind,
                  path: operation.path,
                  reason: operation.reason,
                })),
                gitActivation: plan.repository.gitGuardActivation,
              },
              skills: {
                root: plan.skills.root,
                scope: plan.skills.request.scope,
                hosts: plan.skills.request.hosts,
                operations: plan.skills.plan.operations.map((operation) => ({
                  kind: operation.kind,
                  path: operation.path,
                  reason: operation.reason,
                })),
              },
            }) +
            '\nApply this exact repository-then-skills preview? Type apply; any ' +
            'other response changes nothing.',
        )
      ).trim() === 'apply');
  if (!shouldApply) {
    out(
      human
        ? humanSummary(plan, 'preview only; unchanged')
        : jsonText(previewDocument(plan, { changed: 0 })),
    );
    return 0;
  }
  const result = await applyInitOrchestration(plan);
  const readiness = result.verification?.repository.readiness ?? plan.repositoryReadiness;
  out(
    human
      ? humanSummary(plan, result.state, result.children, result.sessionReset)
      : jsonText({
          product: 'stavel',
          ...result,
          readiness,
          changed: result.children.repository.changed,
          ...(result.children.repository.journal
            ? { journal: result.children.repository.journal }
            : {}),
          planId: plan.id,
          repositoryPlanId: plan.repository.id,
          skillsPlanId: plan.skills.id,
          result: {
            ...result.children.repository,
            ok: ['applied', 'satisfied'].includes(result.children.repository.state),
          },
        }),
  );
  if (!result.ok)
    error(
      'Init did not complete every child. Preserve the reported owning ' +
        'journals and a saved preview if available; completed children ' +
        'were not silently rolled back.\n',
    );
  return result.ok ? 0 : 1;
}
