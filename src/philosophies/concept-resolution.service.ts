import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { digest, jsonText, targetRoot } from '../filesystem/filesystem.service.js';
import {
  conceptCatalog,
  checkScope,
  insist,
  list,
  stringValue,
  fields,
} from './concept-policy.service.js';
import {
  orderBindings,
  passage,
  resolveGoverning,
  resolveSubject,
} from './concept-sources.service.js';
import {
  engineeringSurfaces,
  readEngineeringIntent,
  scopeApplies,
} from './engineering-intent.service.js';
import type {
  ConceptOptions,
  ConceptPolicy,
  ConceptResult,
  SurfaceTrigger,
} from './concept.types.js';

function closure(
  catalog: ReturnType<typeof conceptCatalog>,
  baseline: string[],
  surfaces: SurfaceTrigger[],
) {
  const { definitions, canonical } = catalog;
  const triggers = new Map<string, Set<string>>();
  const unknown = new Set<string>();
  function requireConcept(key: string, reason: string) {
    const id = canonical(key);
    const existing = triggers.get(id);
    if (existing) {
      existing.add(reason);
      return;
    }
    triggers.set(id, new Set([reason]));
    for (const prerequisite of definitions.get(id)!.requires ?? [])
      requireConcept(prerequisite, 'required by ' + id);
  }
  for (const name of baseline) requireConcept(name, 'baseline');
  for (const { surface, origin, source } of surfaces) {
    const reason = origin + ' ' + surface + ' from ' + source;
    let recognized = false;
    for (const d of definitions.values())
      if (d.when?.surface === surface) {
        recognized = true;
        requireConcept(d.id, reason);
      }
    if (surface === 'schema-change') {
      recognized = true;
      requireConcept('data.persistence', reason);
    }
    if (surface === 'protected-data') {
      recognized = true;
      requireConcept('security.authorization', reason);
      requireConcept('privacy', reason);
    }
    if (!recognized) unknown.add(surface);
  }
  return { triggers, obligations: [...triggers.keys()].sort(), unknown: [...unknown].sort() };
}

function pageStart(cursor: string | undefined, fingerprint: string, count: number) {
  if (cursor === undefined) return 0;
  const parsed = /^([a-f0-9]{64})\.([1-9]\d*)$/.exec(cursor);
  insist(
    parsed && parsed[1] === fingerprint && Number(parsed[2]) < count,
    'Invalid or stale philosophy cursor',
  );
  return Number(parsed[2]);
}

export function resolvePhilosophies(options: ConceptOptions): ConceptResult {
  return previewPhilosophies(options, undefined);
}

/** Internal configuration what-if only. Current reads never accept candidate bytes. */
export function previewPhilosophies(
  options: ConceptOptions,
  preview: ReadonlyMap<string, Buffer> | undefined,
): ConceptResult {
  const root = targetRoot(options.root);
  const { intent, historyDigest } = readEngineeringIntent(root, options) ?? {};
  const requested = checkScope(options.scope ?? intent?.scope ?? 'repository');
  const stage = options.stage ?? 'inventory';
  insist(
    [
      'inventory',
      'design',
      'plan',
      'execute',
      'execute-strict',
      'review',
      'close',
      'check',
    ].includes(stage),
    'Unsupported philosophy stage',
  );
  const distribution = locateDistribution(options.sourceRoot);
  const config = resolveRepositoryConfiguration({
    root,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
    scope: requested,
    preview,
  });
  const scopes = (config.config.workflow?.scopes ??
    []) as import('../configuration/configuration.types.js').ConfigurationScope[];
  insist(
    !scopes.some((s) => s.configuration.philosophies?.concepts !== undefined),
    'Use explicit scoped concept bindings in the repository philosophy configuration',
  );
  const pathOf = (value: string) => checkScope(scopes.find((s) => s.id === value)?.path ?? value);
  for (const { id, path } of scopes)
    if (path && id !== path) {
      insist(
        !['org', 'repository'].includes(id) &&
          !['org', 'repository'].includes(path) &&
          !scopes.some((other) => other.id !== id && (other.id === path || other.path === path)),
        'Ambiguous or reserved philosophy scope: ' + id,
      );
    }
  const scope = pathOf(requested);
  const policy: ConceptPolicy = config.config.philosophies?.concepts ?? { schemaVersion: 1 };
  if (intent && policy.project) insist(intent.project === policy.project, 'Wrong intent project');
  const mode = policy.mode ?? 'warn';
  const applicable = (s: string) => scopeApplies(pathOf(s), scope);
  const bindings = (policy.bindings ?? [])
    .filter((b) => applicable(b.scope))
    .map((b) => ({ ...b, scope: pathOf(b.scope) }))
    .sort(orderBindings);
  const governing = resolveGoverning(root, distribution, bindings, scope);
  const catalog = conceptCatalog(policy);
  const { canonical, definitions } = catalog;
  const diagnostics = [...governing.findings];
  const aliases = new Set<string>();
  function resolveId(key: string) {
    const id = canonical(key);
    if (key !== id) aliases.add('Deprecated concept ' + key + ' resolves to ' + id);
    return id;
  }
  const candidates = list(options.candidates, 'candidate surfaces');
  for (const item of candidates) {
    fields(item, ['surface', 'reason'], 'candidate');
    insist(
      stringValue(item.surface) && stringValue(item.reason),
      'Candidate requires a surface and reason',
    );
  }
  const configured: Record<string, string[]> = Object.create(null);
  for (const [owner, values] of Object.entries(policy.surfaces ?? {})) {
    (configured[pathOf(owner)] ??= []).push(...values);
  }
  const surfaces = engineeringSurfaces(config, { ...policy, surfaces: configured }, scope, intent);
  const baseline = (policy.baseline ?? []).map(resolveId);
  const { triggers, obligations, unknown } = closure(catalog, baseline, surfaces);
  const before = closure(
    catalog,
    baseline,
    surfaces.filter((s) => s.origin !== 'proposed'),
  );
  const addedObligations = obligations.filter((id) => !before.triggers.has(id));
  const recommendations = [
    ...new Set(
      obligations
        .flatMap((id) => definitions.get(id)!.recommends ?? [])
        .map(resolveId)
        .filter((id) => !triggers.has(id)),
    ),
  ].sort();
  const excluded = (policy.omissions ?? []).filter((o) => applicable(o.scope));
  const conflicts = excluded.flatMap((o) =>
    o.concepts
      .map(resolveId)
      .filter((id) => triggers.has(id))
      .map((concept) => ({
        omitted: o.id,
        trigger: definitions.get(concept)!.when?.surface ?? [...triggers.get(concept)!].sort()[0],
        concept,
      })),
  );
  const subjects = obligations.map((id) =>
    resolveSubject(
      root,
      distribution,
      governing,
      id,
      bindings.filter(
        (b) => b.role === 'subject' && b.disposition !== 'proposed' && resolveId(b.concept!) === id,
      ),
      [...triggers.get(id)!].sort(),
      conflicts.some((c) => c.concept === id),
    ),
  );
  const unresolvedSources = subjects.filter((s) => s.state !== 'verified').map((s) => s.id);
  for (const s of subjects)
    for (const problem of s.findings) diagnostics.push(s.id + ': ' + problem);
  for (const surface of unknown) diagnostics.push('Unmapped engineering surface: ' + surface);
  const alignmentFindings = (policy.findings ?? [])
    .filter((f) => applicable(f.scope))
    .map((f) => {
      const subject = subjects.find((s) => s.id === resolveId(f.subject));
      let stale =
        subject?.revision !== f.subjectRevision || governing.revision !== f.governingRevision;
      try {
        passage(root, f.evidence.ref, f.evidence.sha256);
      } catch {
        stale = true;
      }
      diagnostics.push(
        f.subject +
          ': ' +
          (stale ? 'Stale alignment evidence. ' : '') +
          f.observation +
          ' ' +
          f.nextAction,
      );
      return { ...f, stale, alignment: 'conflicting' as const, governedBy: governing.head };
    });
  const inputsDigest = digest(
    jsonText({
      schemaVersion: 1,
      stage,
      scope,
      project: policy.project,
      mode,
      intent,
      historyDigest,
      catalog: [...definitions.values()],
      surfaces,
      bindings,
      governing,
      subjects,
      excluded,
      alignmentFindings,
    }),
  );
  if (options.at !== undefined)
    insist(
      options.at === inputsDigest,
      'Stale philosophy digest. Reassess affected decisions and evidence.',
    );
  const filter = options.concept === undefined ? undefined : resolveId(options.concept);
  const text =
    options.text === undefined || options.text === governing.head
      ? undefined
      : resolveId(options.text);
  if (options.text !== undefined) {
    insist(options.at, 'Text retrieval requires the current digest via --at');
    insist(
      !text ||
        subjects.some(
          (s) => s.id === text && s.state === 'verified' && (!filter || filter === s.id),
        ),
      'Requested text is not a verified applicable answer',
    );
  }
  const display = subjects.filter((s) => !filter || s.id === filter);
  const fingerprint = digest(jsonText([inputsDigest, filter, options.text]));
  const start = pageStart(options.cursor, fingerprint, display.length);
  const limit = options.limit ?? 100;
  insist(Number.isSafeInteger(limit) && limit >= 1 && limit <= 100, 'Expected limit from 1 to 100');
  const end = start + limit;
  const page = display.slice(start, end);
  if (text)
    insist(
      page.some((s) => s.id === text),
      'Requested text is outside the current page',
    );
  for (const s of page) if (s.id !== text) for (const source of s.sources) delete source.text;
  if (candidates.length)
    diagnostics.push('Candidate surfaces require confirmation before claiming coverage');
  const incomplete = diagnostics.length > 0;
  const result =
    stage === 'inventory' || options.list
      ? 'inventory'
      : incomplete
        ? mode === 'enforce'
          ? 'blocked'
          : 'warning'
        : 'satisfied';
  diagnostics.push(...[...aliases].sort());
  return {
    schemaVersion: 1,
    scope,
    stage,
    inputsDigest,
    intent,
    intentRef: intent?.source,
    historyDigest,
    surfaces,
    candidates,
    governing,
    obligations,
    addedObligations,
    recommendations,
    subjects: page,
    excluded,
    conflicts,
    alignmentFindings,
    relationships: subjects.map(({ id, state, revision, governedBy, governingRevision }) => ({
      id,
      state,
      revision,
      governedBy,
      governingRevision,
    })),
    reassess:
      incomplete || intent
        ? [
            ...new Set(conflicts.map((c) => c.omitted + '-exclusion')),
            'design',
            'plan',
            'confirmation',
            'review',
          ]
        : [],
    unresolvedSources,
    diagnostics,
    ok: result !== 'blocked',
    gate: { stage, mode, result },
    nextAction: incomplete
      ? 'Resolve gaps and conflicts with their owners. Reassess design, plan, confirmation and review.'
      : 'Recheck current authority and independent evidence before claiming readiness.',
    nextCursor: end < display.length ? fingerprint + '.' + end : null,
    ...(options.list
      ? {
          catalog: [...definitions.values()].filter((d) => !options.enabled || triggers.has(d.id)),
          bindings: bindings.filter(
            (b) =>
              !options.enabled ||
              (b.disposition !== 'proposed' &&
                (b.role === 'governing' || triggers.has(canonical(b.concept!)))),
          ),
        }
      : {}),
  };
}
