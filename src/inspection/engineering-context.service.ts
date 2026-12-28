import { reviewDelivery } from '../lifecycle/delivery-review.service.js';
import os from 'node:os';
import path from 'node:path';
import {
  digest,
  fileHash,
  jsonText,
  Refused,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { inspectRepository } from './repository-inspection.service.js';
import { contextChanges, modularProjects } from './context-changes.service.js';
import { collectContext } from './context-evidence.service.js';
import { contextPage } from './context-page.service.js';
import { ContextSelectionError, contextStage } from '../configuration/context-policy.service.js';
import { readEngineeringIntent } from '../philosophies/engineering-intent.service.js';
import { currentProposal } from '../lifecycle/confirmation-authority.service.js';
import { resolvePlanConfirmation } from '../lifecycle/plan-confirmation.service.js';
import type { PlanConfirmation } from '../lifecycle/plan-confirmation.types.js';
import { checkScope, stringValue } from '../philosophies/concept-policy.service.js';
import type { ConfigurationScope } from '../configuration/configuration.types.js';
import type {
  EngineeringContextOptions,
  EngineeringContext,
  ContextQuestion,
} from './engineering-context.types.js';

export { ContextSelectionError };
const sha = (value: unknown) => digest(jsonText(value));
const distinct = (values: string[]) => [...new Set(values)].sort();

function validate(options: EngineeringContextOptions) {
  const strings = (
    'root scope sourceRoot track stage mode intent intentRef proposalRef packetManifest ' +
    'base owner concept text at cursor'
  ).split(' ');
  if (
    !options ||
    typeof options !== 'object' ||
    Array.isArray(options) ||
    !stringValue(options.root) ||
    Object.entries(options).some(([k, v]) =>
      strings.includes(k) ? v !== undefined && !stringValue(v) : !['changed', 'limit'].includes(k),
    ) ||
    (options.limit !== undefined &&
      (!Number.isSafeInteger(options.limit) || options.limit < 1 || options.limit > 100)) ||
    (options.changed !== undefined && typeof options.changed !== 'boolean') ||
    (options.intent !== undefined && options.intentRef !== undefined) ||
    (options.track !== undefined && !['greenfield', 'existing', 'research'].includes(options.track))
  )
    throw new ContextSelectionError('Invalid engineering context selection');
  if (options.scope) checkScope(options.scope);
}

function evaluate(options: EngineeringContextOptions, principal: string) {
  const root = targetRoot(options.root);
  const distribution = locateDistribution(options.sourceRoot);
  const inspect = (scope: string) =>
    inspectRepository({ root, sourceRoot: options.sourceRoot, scope, track: options.track });
  let selection = readEngineeringIntent(root, options);
  // Resolve reviewed legacy names before selecting a protected proposal and its scope.
  const legacy =
    !selection && options.stage?.includes(':') ? inspect(options.scope ?? 'repository') : undefined;
  const requested = legacy
    ? contextStage(root, legacy.configuration.config.workflow?.context, options.stage, options.mode)
        .stage
    : options.stage;
  if (
    !selection &&
    (options.proposalRef ||
      requested === 'execute' ||
      options.mode?.toLowerCase().startsWith('execute'))
  ) {
    try {
      const { revision } = currentProposal({
        root,
        proposalRef: options.proposalRef,
        packetManifest: options.packetManifest,
        scope: options.scope,
      });
      selection = readEngineeringIntent(root, {
        scope: options.scope,
        intentRef: revision.intentRef,
      });
      options = {
        ...options,
        intentRef: revision.intentRef,
        packetManifest: options.packetManifest ?? revision.packetManifest,
      };
    } catch {
      // Retain diagnostic coverage on loss of authority. No inferred consent.
    }
  }
  const scope = options.scope ?? selection?.intent.scope ?? 'repository';
  const changes = contextChanges(root, options.changed === true, options.base);
  const inspection = legacy && scope === (options.scope ?? 'repository') ? legacy : inspect(scope);
  const nested = inspection.files
    .filter((f) => f.path.endsWith('/stavel.config.json'))
    .map((f) => path.posix.dirname(f.path))
    .concat(modularProjects(root));
  const inside = (file: string, prefix: string) => file === prefix || file.startsWith(prefix + '/');
  if (
    nested.some(
      (p) =>
        scope === 'repository' ||
        inside(scope, p) ||
        inside(p, scope) ||
        changes?.paths.some((f) => inside(f, p)),
    )
  )
    throw new ContextSelectionError(
      'Multiple project roots; select the intended project explicitly',
    );
  const config = inspection.configuration.config;
  const stages = contextStage(root, config.workflow?.context, options.stage, options.mode);
  const { stage } = stages;
  if (legacy && requested !== stage)
    throw new ContextSelectionError('Stage mapping changed across scopes');
  const declared = (config.workflow?.scopes ?? []) as ConfigurationScope[];
  const scopes = new Set([scope]);
  const sources = config.philosophies?.concepts;
  const related = distinct([
    ...declared.map((s) => s.path ?? s.id),
    ...Object.keys(sources?.surfaces ?? {}),
    ...(sources?.bindings ?? []).map((b) => b.scope),
    ...(sources?.omissions ?? []).map((o) => o.scope),
  ]);
  const pathOf = (name: string) => declared.find((s) => s.id === name)?.path ?? name;
  const impacts = changes?.paths ?? [];
  const affectedOwners = inspection.capabilities.owners.filter((o) =>
    impacts.some(
      (p) =>
        o.source === p ||
        o.observed.includes(p) ||
        Object.values(o.roles).some((r) => r.binding?.ref.split('#')[0] === p),
    ),
  );
  for (const candidate of related) {
    if (candidate === 'org' || candidate === 'repository' || pathOf(candidate) === pathOf(scope))
      continue;
    const path = pathOf(candidate);
    if (
      scope === 'repository' ||
      pathOf(scope).startsWith(path + '/') ||
      path.startsWith(pathOf(scope) + '/') ||
      impacts.some((p) => p === path || p.startsWith(path + '/')) ||
      affectedOwners.some((o) => o.observed.some((p) => p.startsWith(path + '/')))
    )
      scopes.add(path);
  }
  if (scopes.size > 64)
    throw new Refused('Excessive scope inventory; cannot verify all affected scopes');
  const views = [...scopes].map((s) =>
    collectContext(
      options,
      s === scope ? inspection : inspect(s),
      s,
      changes,
      stage,
      distribution,
      s === scope,
    ),
  );
  const primary = views[0];
  const intent = primary.guidance.intent;
  if (primary.guidance.historyDigest !== selection?.historyDigest)
    throw new Refused('Engineering intent changed during assessment');
  const mode = views.some((v) => v.mode === 'enforce')
    ? 'enforce'
    : views.some((v) => v.mode === 'warn')
      ? 'warn'
      : 'off';
  const delivery = ['execute', 'review', 'close'].includes(stage);
  const confirmationNeeded = stage === 'execute' || !!options.proposalRef;
  const verdictNeeded = stage === 'close';
  const confirmation: PlanConfirmation = confirmationNeeded
    ? resolvePlanConfirmation({
        root,
        sourceRoot: options.sourceRoot,
        scope,
        proposalRef: options.proposalRef,
        packetManifest: options.packetManifest,
        intentRef: selection?.intent.source,
        paths: changes?.paths,
        surfaces: distinct(views.flatMap((v) => v.guidance.surfaces.map((s) => s.surface))),
      })
    : { state: 'not-assessed', execution: 'unverified' };
  if (confirmation.subject && confirmation.intentRef !== intent?.source)
    throw new Refused('Proposal origin changed during inspection');
  // A bounded standalone plan is a legitimate planning source even without native work.
  const issues = views.flatMap((v) =>
    v.issues.filter(
      (i) => !(i.code === 'planning' && confirmation.subject && v.planning === 'absent'),
    ),
  );
  if (confirmationNeeded && !['confirmed', 'not-required'].includes(confirmation.state))
    issues.push({
      code: 'confirmation-' + confirmation.state,
      source: scope,
      reason: confirmation.reason ?? 'Retain proposal and obtain verified consent',
      mandatory: true,
    });
  if (stage === 'execute' && confirmation.execution !== 'verified')
    issues.push({
      code: 'execution-unverified',
      source: scope,
      reason: 'Separate current execution authority required',
      mandatory: true,
    });
  const verdict: EngineeringContext['verdict'] = !verdictNeeded
    ? { state: 'not-assessed' }
    : reviewVerdict(options, scope);
  if (verdictNeeded && verdict.state !== 'passed')
    issues.push({
      code: 'review-' + verdict.state,
      source: scope,
      reason: verdict.blockers?.[0] ?? 'Independent current verdict required before closure',
      mandatory: true,
    });
  if (delivery && changes && !changes.paths.length)
    issues.push({
      code: 'empty-change',
      source: scope,
      reason: 'No evaluated changes for the selected candidate',
      mandatory: true,
    });
  if (delivery && !changes && stage !== 'execute')
    issues.push({
      code: 'diff-unavailable',
      source: scope,
      reason: 'Review needs the actual diff and merge base',
      mandatory: true,
    });
  const coverage = views.some((v) => v.requiredNative)
    ? 'unavailable'
    : views.some((v) => v.partial)
      ? 'partial'
      : 'complete';
  const blockers = distinct(issues.map((i) => i.source + ' ' + i.reason));
  const mandatory = issues.some((i) => i.mandatory);
  const result: EngineeringContext['gate']['result'] =
    stage === 'inventory'
      ? 'inventory'
      : mandatory
        ? 'blocked'
        : mode === 'off'
          ? 'skipped'
          : !blockers.length
            ? 'satisfied'
            : mode === 'warn'
              ? 'warning'
              : 'blocked';
  const hasDesign = views.some((v) =>
    v.rows.some((r) => r.kind === 'role' && r.id.endsWith(':design')),
  );
  const design =
    hasDesign &&
    coverage === 'complete' &&
    !views.some((v) =>
      v.issues.some((issue) => !['planning', 'verification', 'packet'].includes(issue.code)),
    );
  const owners = distinct(views.flatMap((v) => v.owners));
  const unresolved = distinct(views.flatMap((v) => v.decisions.unresolved));
  const unknown = distinct(views.flatMap((v) => v.decisions.unknown));
  const guidance = primary.guidance;
  const nextAction = issues.length
    ? 'Resolve ' + blockers[0] + ' and re-evaluate affected evidence.'
    : 'Inspect the applicable guidance and obtain separate authority before any effect.';
  const summaries = views.map(({ inputsDigest, scope, governing, mode }) => ({
    scope,
    governing,
    mode,
    inputsDigest,
  }));
  const revision = sha({ head: inspection.gitHistory?.head, files: inspection.files, changes });
  const inputsDigest = sha({
    version: 1,
    principal,
    root,
    revision,
    selection,
    stages,
    summaries,
    changes,
    issues,
    coverage,
    track: options.track,
    proposalRef: options.proposalRef,
    confirmation,
    verdict,
    packetManifest: options.packetManifest,
    distribution: distribution.version,
    // Portable assembly canonicalizes the same asset catalog. Distribution integrity
    // still binds exact delivered bytes separately from this engineering decision.
    assets: sha(distribution.catalog),
    catalogs: ['config/decisions.catalog.json', 'config/artifacts.catalog.json'].map((f) =>
      fileHash(distribution.root, f),
    ),
  });
  return {
    root,
    scope,
    views,
    stages,
    primary,
    guidance,
    coverage,
    mode,
    result,
    design,
    issues,
    blockers,
    owners,
    unresolved,
    unknown,
    nextAction,
    summaries,
    revision,
    inputsDigest,
    changes,
    confirmation,
    verdict,
  } as const;
}

function present(
  options: EngineeringContextOptions,
  principal: string,
  current: ReturnType<typeof evaluate>,
): EngineeringContext {
  const {
    scope,
    views,
    stages,
    primary,
    guidance,
    coverage,
    mode,
    result,
    design,
    issues,
    blockers,
    owners,
    unresolved,
    unknown,
    nextAction,
    summaries,
    revision,
    inputsDigest,
    changes,
    confirmation,
    verdict,
  } = current;
  const page = contextPage(options, views, stages.stage, inputsDigest, principal);
  const { associations } = primary;
  const selected = page.rows.filter((r) => r.scope === scope);
  const values = <T>(kind: string) =>
    selected.filter((r) => r.kind === kind).map((r) => r.details as T);
  const { stage } = stages;
  const roles = Object.fromEntries(
    Object.entries(primary.roles).map(([id, value]) => [
      primary.owners.length === 1 ? id.split(':')[1] : id,
      value,
    ]),
  );
  const guidanceSources = Object.fromEntries(
    primary.subjects.map((s) => [
      s.id,
      s.sources
        .filter((b) => !b.displaced)
        .map((b) => (b.source && b.source.kind !== 'pack' ? b.source.ref : (b.path ?? b.id))),
    ]),
  );
  const diagnostics: EngineeringContext['diagnostics'] = issues.slice(0, 100).map((i) => ({
    code: i.code,
    severity: result === 'blocked' || i.mandatory ? 'error' : 'warning',
    stage,
    source: i.source,
    reason: i.reason,
    recovery: 'Reconcile the cited authority and rerun context.',
  }));
  return {
    schemaVersion: 1,
    revision,
    inputsDigest,
    scope,
    ...stages,
    changes,
    intent: guidance.intent,
    intentRef: guidance.intentRef,
    owners,
    governing: primary.governing,
    scopes: summaries,
    inspectionCoverage: coverage,
    work: values('work'),
    workState: primary.workState,
    associations: {
      coverage: associations.coverage,
      scope: associations.scope,
      items: associations.items === null ? null : values('association'),
      historical: values('association-history'),
      reason: associations.reason,
      receipts: values('receipt'),
      absenceEstablished: associations.absenceEstablished,
      remoteFreshness: 'unknown',
      evidenceRevision: associations.evidenceRevision,
    },
    guidance: guidanceSources,
    roles,
    planning: primary.planning === 'absent' && confirmation.subject ? 'observed' : primary.planning,
    observedSurfaces: distinct(
      views.flatMap((v) =>
        v.guidance.surfaces.filter((s) => s.origin !== 'proposed').map((s) => s.surface),
      ),
    ),
    proposedSurfaces: guidance.intent?.proposedSurfaces ?? [],
    excluded: guidance.excluded,
    conflicts: views.flatMap((v) => v.guidance.conflicts),
    addedObligations: guidance.addedObligations,
    unresolvedSources: distinct(views.flatMap((v) => v.guidance.unresolvedSources)),
    reassess: distinct(views.flatMap((v) => v.guidance.reassess)),
    alignment: unresolved.length ? 'incomplete' : unknown.length ? 'unknown' : 'complete',
    questionCatalog: primary.decisions.questionCatalog,
    unresolved,
    unknown,
    questions: values<ContextQuestion>('question'),
    confirmation,
    verdict,
    gate: { stage, mode, result },
    readiness: {
      tool: true,
      authoring: coverage !== 'unavailable',
      design,
      execute:
        stage === 'execute' &&
        confirmation.execution === 'verified' &&
        coverage === 'complete' &&
        blockers.length === 0,
    },
    authorized: false,
    blockers: blockers.slice(0, 100),
    blockerCount: blockers.length,
    diagnostics,
    nextAction,
    ...page,
  };
}

/** Cross-check an entire joined observation once, not just files returned by the selected page. */
export function resolveEngineeringContext(options: EngineeringContextOptions): EngineeringContext {
  validate(options);
  const user = os.userInfo();
  const principal = sha([user.uid, user.username, user.homedir]);
  const current = evaluate(options, principal);
  const report = present(options, principal, current);
  if (evaluate(options, principal).inputsDigest !== current.inputsDigest)
    throw new Refused(
      'Context inventory changed during inspection; re-read against a stable candidate',
    );
  if (Buffer.byteLength(jsonText(report)) > 1024 * 1024)
    throw new Refused('Context metadata exceeds 1 MiB');
  return report;
}

function reviewVerdict(
  options: EngineeringContextOptions,
  scope: string,
): EngineeringContext['verdict'] {
  if (!options.changed || !options.base || options.intent)
    return {
      state: 'unverifiable',
      blockers: ['Select a base and use a verified intent reference for review'],
    };
  try {
    const { state, subject, blockers } = reviewDelivery({
      root: options.root,
      base: options.base,
      scope,
      sourceRoot: options.sourceRoot,
      intentRef: options.intentRef,
      proposalRef: options.proposalRef,
      packetManifest: options.packetManifest,
    });
    return { state, subject, blockers };
  } catch {
    return {
      state: 'unverifiable',
      blockers: ['Review inputs or authority unavailable. Inspect review status.'],
    };
  }
}
