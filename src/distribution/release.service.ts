import { bootstrapCoverage } from '../planning/bootstrap-coverage.service.js';
import fs from 'node:fs';
import embedded from '../../config/changes.catalog.json' with { type: 'json' };
import {
  digest,
  contained,
  fileHash,
  Refused,
  targetRoot,
  jsonText,
} from '../filesystem/filesystem.service.js';
import { locateDistribution } from './distribution.service.js';
import { inspectManagedSkills } from '../managed-skills/inspection.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import {
  resolveEngineeringContext,
  ContextSelectionError,
} from '../inspection/engineering-context.service.js';
import type { EngineeringContext } from '../inspection/engineering-context.types.js';
import { loadManifest } from '../inspection/manifest.service.js';
import { readPhilosophyLock } from '../philosophies/philosophy-lock.service.js';
import { inspectPhilosophyStatus } from '../philosophies/philosophy-status.service.js';
import type { ComparisonInput, comparePack } from '../philosophies/pack-comparison.service.js';
import {
  hash,
  identifier,
  includes,
  compare,
  requireData,
  releaseBytes,
  releaseJson,
} from './release-data.service.js';
import {
  publisher,
  releaseFile,
  validateCatalog,
  type ReleaseCatalog,
  type ReleaseFacts,
} from './release-catalog.service.js';
import { observedReviews, projectHistory } from './review-state.service.js';
import { dispositions } from './release-history.service.js';
import { projectRelease } from './release-projection.service.js';

export interface ChangeOptions {
  root: string;
  sourceRoot?: string;
  scope?: string;
  intent?: string;
  intentRef?: string;
  view?: 'all' | 'recommended';
  journal?: string;
  operation?: 'history' | 'explain';
  decision?: (typeof dispositions)[number];
  id?: string;
  limit?: number;
  cursor?: string;
  upstream?: ComparisonInput;
}

export function readCatalog(sourceRoot?: string) {
  const dist = locateDistribution(sourceRoot);
  const bytes = releaseBytes(dist.root, releaseFile);
  requireData(bytes, 'missing release catalog');
  const catalog = releaseJson<ReleaseCatalog>(bytes);
  // Treat a selected asset as data, never as its own publisher or route authority.
  requireData(
    hash(catalog) === hash(embedded) &&
      (dist.catalog as { version?: string }).version === dist.version &&
      dist.catalog.assets.some((a) => a.source === releaseFile),
    'catalog differs from executing reader',
  );
  const registered = new Set(
    dist.catalog.assets.filter((a) => a.source.endsWith('.md')).map((a) => a.source),
  );
  const docs = new Set(
    catalog.changes
      .flatMap((e) => e.docs)
      .filter((d) => registered.has(d) && fileHash(dist.root, d)),
  );
  const ordered = validateCatalog(catalog, {
    target: dist.version,
    docs,
    questions: new Set(dist.questions.map((q) => q.id)),
  });
  return { dist, catalog, ordered, catalogDigest: digest(bytes) };
}

export function publicReleaseSummary(sourceRoot?: string) {
  const { catalog, catalogDigest, ordered } = readCatalog(sourceRoot);
  return {
    source: catalog.source,
    target: catalog.target,
    catalog: catalog.revision,
    catalogDigest,
    supportedFrom: catalog.supportedFrom,
    changes: ordered,
  };
}
function compareSelectedPack(root: string, upstream: ComparisonInput) {
  const report = inspectPhilosophyStatus({ root, upstream });
  const c = report.upstream?.comparison as ReturnType<typeof comparePack> | undefined;
  requireData(
    c && report.upstream?.state === 'compared' && report.state === 'intact',
    'pack evidence unavailable',
  );
  return {
    id: c.id,
    basis: c.basis,
    version: c.version,
    manifestSha256: c.manifestSha256,
    sourceDigest: hash(c.source),
    subjects: c.subjects.map(
      ({ id, state, version, governingCandidate, incompatible, proposed }) => ({
        id,
        state,
        version,
        governingCandidate,
        proposed,
        blocked: !!incompatible,
      }),
    ),
    additions: c.additions.map(({ id, omissions }) => ({ id, omitted: !!omissions.length })),
    profiles: c.profiles.map(({ id, version, state }) => ({ id, version, state })),
    scopes: c.scopes.map(({ scope, state, head, revision }) => ({ scope, state, head, revision })),
    governing: { state: c.governing.state, revision: c.governing.revision },
    impacts: c.impacts,
    activation: c.activation,
  };
}

function selection(o: ChangeOptions) {
  if (
    !o ||
    typeof o.root !== 'string' ||
    !o.root.trim() ||
    Object.keys(o).some(
      (k) =>
        ![
          'root',
          'sourceRoot',
          'scope',
          'intent',
          'intentRef',
          'journal',
          'operation',
          'decision',
          'view',
          'id',
          'limit',
          'cursor',
          'upstream',
        ].includes(k),
    ) ||
    (o.journal !== undefined && (o.operation !== 'history' || !o.journal || !o.id)) ||
    (o.operation !== undefined && !['history', 'explain'].includes(o.operation)) ||
    (o.view !== undefined && (!['recommended', 'all'].includes(o.view) || o.operation)) ||
    (o.operation === 'explain' && !identifier(o.id)) ||
    (o.id !== undefined && (!o.operation || !identifier(o.id))) ||
    (o.decision !== undefined &&
      (o.operation !== 'history' || !dispositions.includes(o.decision))) ||
    (o.limit !== undefined && (!Number.isSafeInteger(o.limit) || o.limit < 1 || o.limit > 100)) ||
    (o.intent !== undefined && o.intentRef !== undefined) ||
    (o.upstream !== undefined &&
      (!o.upstream ||
        !o.upstream.source ||
        typeof o.upstream.packRoot !== 'string' ||
        Object.keys(o.upstream).some((k) => !['packRoot', 'source'].includes(k))))
  )
    throw new ContextSelectionError('Invalid changes selection');
}
function page<T>(rows: T[], options: ChangeOptions, assessment: string) {
  const { cursor, limit = 100, operation, view, id, decision } = options;
  const key = hash({ assessment, limit, operation, view, id, decision });
  const token = (n: number) => n + '.' + digest(key + ':' + n);
  const offset = cursor === undefined ? 0 : Number(String(cursor).split('.')[0]);
  requireData(
    cursor === undefined ||
      (Number.isSafeInteger(offset) &&
        offset > 0 &&
        offset < rows.length &&
        cursor === token(offset)),
    'Invalid or stale changes cursor',
  );
  let used = 0;
  const items: T[] = [];
  for (const row of rows.slice(offset, offset + limit)) {
    const size = Buffer.byteLength(jsonText(row));
    requireData(size <= 65536, 'Release item exceeds page budget');
    if (used + size > 65536) break;
    items.push(row);
    used += size;
  }
  const end = offset + items.length;
  return { items, total: rows.length, nextCursor: end < rows.length ? token(end) : null };
}
function installation(root: string) {
  const manifest = loadManifest(root);
  const origin =
    typeof manifest?.framework_version === 'string' ? manifest.framework_version : null;
  const setup: ReleaseFacts['setup'] = manifest
    ? !fs.existsSync(contained(root, String(manifest.entrypoint)))
      ? 'partial'
      : Number(manifest.format) === 2
        ? 'legacy'
        : 'existing'
    : !fs.existsSync(root) || !fs.readdirSync(root).length
      ? 'fresh'
      : 'unknown';
  return { origin, setup, manifest };
}
function inspect(options: ChangeOptions) {
  const root = targetRoot(options.root);
  const { sourceRoot, intent, intentRef } = options;
  const { catalog, dist, ordered, catalogDigest } = readCatalog(sourceRoot);
  if (options.id && !ordered.some((e) => e.id === options.id))
    throw new ContextSelectionError('Unknown change identity');
  const skills = inspectManagedSkills({
    root,
    scope: 'project',
    sourceRoot,
    hosts: ['codex', 'claude-code'],
  });
  const identity = skills.reference;
  requireData(
    identity.versionSource !== 'legacy-fallback' &&
      (!identity.declaredPackageVersion || identity.declaredPackageVersion === catalog.target),
  );
  const installations = skills.installations.map(
    ({ host, installedFingerprint, freshness, state, integrity, active, receipt }) => ({
      host,
      installedFingerprint,
      freshness,
      state,
      integrity,
      active,
      version: receipt?.frameworkVersion ?? null,
    }),
  );
  const blockers: string[] = [];
  const installationFacts = installation(root);
  const { setup } = installationFacts;
  let { origin } = installationFacts;
  if (origin)
    try {
      compare(origin, catalog.target);
    } catch {
      origin = null;
      blockers.push(
        'Unrecognized installation version. Compare supported transitions before migration.',
      );
    }
  if (origin && (!includes(catalog.supportedFrom, origin) || compare(origin, catalog.target) > 0))
    blockers.push(
      'Unsupported origin. Inspect with a compatible version before changing configuration.',
    );
  const legacyLint = fs.existsSync(contained(root, 'stavel.lint.json'));
  let context: EngineeringContext | undefined;
  if (legacyLint)
    blockers.push(
      'Retired stavel.lint.json blocks configuration. Reconcile rule selections and debt before migration.',
    );
  else
    context = resolveEngineeringContext({
      root,
      sourceRoot,
      scope: options.scope,
      intent,
      intentRef,
    });
  const scope = context?.scope ?? options.scope ?? 'repository';
  const resolution =
    context &&
    resolveRepositoryConfiguration({
      root,
      scope,
      packagedBaseline: dist.config,
      packagedDefinitions: packagedConfigurationDefinitions(dist),
    });
  const policy = resolution?.config;
  const use = policy?.workflow?.context?.use ?? 'engineering';
  const issue = policy?.workflow?.issueTracking;
  const pins = policy?.philosophies?.packs ?? [];
  const retained = readPhilosophyLock(root).packs.length > 0;
  const baseline = resolution?.baseline;
  const facts: Partial<ReleaseFacts> = { setup, scope, legacyLint };
  if (context && resolution && baseline) {
    const external =
      !!issue &&
      (!!Object.keys(issue.destinations ?? {}).length ||
        !!(issue.task?.enabled || issue.idea?.enabled || issue.defect?.enabled));
    Object.assign(facts, {
      use,
      philosophies:
        !!policy?.philosophies ||
        (use === 'engineering' && setup !== 'fresh' && setup !== 'unknown'),
      packs: !!pins.length || retained,
      external,
      baseline: baseline.id + '@' + baseline.version,
      schema: resolution.decisionSchema ?? 1,
      surface: [...context.observedSurfaces, ...context.proposedSurfaces],
    });
  }
  const ownerBlockers: Record<string, string[]> = {};
  if (facts.external)
    ownerBlockers['tracking.exchange'] = [
      'independent-host-qualification-and-authorization-required',
    ];
  if (context?.governing.state === 'conflicting')
    ownerBlockers['philosophy.governing'] = ['governing-conflict'];
  if (baseline?.path && baseline.version !== dist.config.version) {
    ownerBlockers['configuration.modular'] = ['baseline-pinned'];
    ownerBlockers['configuration.guided'] = ['baseline-pinned'];
  }
  if (policy?.workflow?.stories?.generation === 'always')
    ownerBlockers['work.story-retirement'] = ['legacy-policy-requires-resolution'];
  const historyFile = resolution?.reviewRef;
  const { events, historyDigest, ancestry } = observedReviews(root, historyFile, catalog, blockers);
  let pack: ReturnType<typeof compareSelectedPack> | undefined;
  if (options.upstream)
    try {
      pack = compareSelectedPack(root, options.upstream);
    } catch {
      blockers.push(
        'Pack comparison unavailable. Check the selected publisher, pin and local candidate.',
      );
    }
  if (pack?.scopes.some((s) => s.state === 'conflicting') || pack?.subjects.some((s) => s.blocked))
    ownerBlockers['philosophy.pins'] = ['pack-conflict'];
  const rows = projectRelease(catalog, ordered, {
    scope,
    origin,
    pinnedBaseline: baseline?.path ? facts.baseline : undefined,
    facts,
    events,
    blockers: ownerBlockers,
    configured: {
      'philosophy.governing': context?.governing.state === 'effective',
      'philosophy.pins': !!pins.length || retained,
      'tracking.exchange': Object.values(issue?.destinations ?? {}).some(
        (d) => !!d.bindings?.['issue.create'],
      ),
      'configuration.modular': resolution?.kind === 'configured-directory',
    },
  });
  const { receipt, history } = projectHistory(root, scope, events, rows, options);
  const bootstrap =
    scope === 'repository' &&
    (setup === 'existing' || setup === 'legacy') &&
    context?.inspectionCoverage === 'complete' &&
    context.alignment === 'complete' &&
    resolution?.kind !== 'absent' &&
    !blockers.length
      ? bootstrapCoverage(installationFacts.manifest, catalog, catalogDigest)
      : undefined;
  const visible = rows.filter((e) =>
    options.id
      ? e.id === options.id
      : options.view === 'all' ||
        (setup !== 'fresh' &&
          !(
            bootstrap &&
            !options.view &&
            !e.fromRange &&
            e.action === 'optional' &&
            e.applicable === 'yes' &&
            !e.blockers.length &&
            e.decision === 'unreviewed'
          ) &&
          e.pending &&
          (options.view !== 'recommended' ||
            e.action !== 'optional' ||
            e.recommended ||
            !!e.blockers.length)),
  );
  const selectionDigest = context?.inputsDigest ?? null;
  const coverageUnknown = rows.some((r) => r.applicable === 'unknown' || r.decision === 'conflict');
  const reviewed =
    !!historyFile &&
    !blockers.length &&
    !coverageUnknown &&
    rows.some((r) => r.applicable === 'yes') &&
    rows
      .filter((r) => r.applicable === 'yes' && (!r.supersededBy || r.action === 'required'))
      .every((r) => r.settled);
  const assessment = hash({
    source: publisher,
    origin,
    scope,
    catalogDigest,
    historyDigest,
    ancestry,
    receipt,
    bootstrap,
    selectionDigest,
    installations,
    distribution: identity.fingerprint,
    baseline,
    pack,
    rows,
    blockers,
  });
  const result =
    options.operation === 'history'
      ? page(history, options, assessment)
      : page(visible, options, assessment);
  requireData(
    fileHash(dist.root, releaseFile) === catalogDigest,
    'Distribution changed during assessment',
  );
  if (historyFile && historyDigest)
    requireData(
      digest(releaseBytes(root, historyFile)!) === historyDigest,
      'Review changed during assessment',
    );
  return {
    version: 1 as const,
    source: publisher,
    scope,
    origin,
    setup,
    bootstrap,
    runtime: catalog.target,
    catalog: catalog.revision,
    catalogDigest,
    distribution: identity.fingerprint,
    identity,
    executing: skills.executing,
    installations,
    pack,
    assessment,
    historyDigest,
    ancestry,
    context: selectionDigest,
    baseline,
    questionCatalog: context?.questionCatalog,
    alignment: context?.alignment ?? 'unknown',
    unresolved: context?.unresolved ?? [],
    unknown: context?.unknown ?? [],
    blockers,
    coverage: blockers.length ? ('incomplete' as const) : ('complete' as const),
    reviewCoverage: reviewed
      ? 'matching-local-decisions'
      : coverageUnknown || !historyDigest
        ? 'unknown'
        : 'partial',
    reviews: historyFile ? (historyDigest ? 'local-unverified' : 'unknown') : 'not-recorded',
    authorized: false,
    ...result,
  };
}
export function discoverChanges(options: ChangeOptions) {
  selection(options);
  try {
    const result = inspect(options);
    requireData(Buffer.byteLength(jsonText(result)) <= 1024 * 1024);
    return result;
  } catch (error) {
    if (error instanceof ContextSelectionError) throw error;
    return {
      version: 1 as const,
      source: publisher,
      scope: options.scope ?? 'repository',
      coverage: 'incomplete' as const,
      alignment: 'unknown' as const,
      unresolved: [],
      unknown: [],
      items: [],
      total: 0,
      nextCursor: null,
      authorized: false,
      blockers: [
        error instanceof Refused && error.message === 'Invalid or stale changes cursor'
          ? error.message
          : 'Release assessment unavailable. Verify the distribution, settings, history and scope.',
      ],
    };
  }
}
export type ChangeReport = ReturnType<typeof discoverChanges>;
