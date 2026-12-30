import { isDeepStrictEqual as same } from 'node:util';
import { fileHash, jsonText, Refused, targetRoot } from '../filesystem/filesystem.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import { planDigest } from '../planning/plan-digest.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { checkedReview } from '../migration/review-migration.service.js';
import { inspectRepository } from '../inspection/repository-inspection.service.js';
import { checkScope } from '../philosophies/concept-policy.service.js';
import { readCatalog } from '../distribution/release.service.js';
import { publisher } from '../distribution/release-catalog.service.js';
import {
  fields,
  hash,
  list,
  nonempty,
  releaseBytes,
  releaseJson,
  requireData,
} from '../distribution/release-data.service.js';
import {
  readReviewHistory,
  type ReviewBatch,
  type ReviewItem,
  type ReviewEvent,
} from '../distribution/release-history.service.js';
import { pendingWriter, reviewLedger } from '../distribution/review-state.service.js';
import { CONFIGURATION_ENTRYPOINT as entry } from './configuration-schema.service.js';
import { packagedConfigurationDefinitions } from './configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from './repository-configuration.service.js';
import { reviewApproval, verifyReviewAuthority } from './change-review-authority.service.js';
import { reviewAssessment, type ReviewRow } from './change-review-assessment.service.js';
import type { MigrationPlan } from '../framework.types.js';
export { previewAdoption, type AdoptionOptions } from './change-adoption.service.js';

export interface ChangeReviewInput {
  source: string;
  scope: string;
  authority: string;
  intentRef?: string;
  items: Omit<ReviewItem, 'semantics' | 'parents'>[];
}
interface ReviewOptions {
  root: string;
  sourceRoot?: string;
}
export interface ChangeReviewPreview {
  version: 1;
  state: 'preview' | 'unchanged' | 'read-only';
  input: ChangeReviewInput;
  batch: ReviewBatch | null;
  approval: string | null;
  effects: Pick<
    MigrationPlan['operations'][number],
    'path' | 'kind' | 'beforeHash' | 'afterHash'
  >[];
  reason?: string;
}

const directory = '.stavel-config/';
function selection(input: ChangeReviewInput) {
  fields(input, 'source scope authority intentRef items');
  requireData(
    input.source === publisher &&
      nonempty(input.scope) &&
      nonempty(input.authority) &&
      /^[a-z][\w.-]*:[a-zA-Z0-9._/-]{1,160}$/.test(input.authority) &&
      (input.intentRef === undefined || nonempty(input.intentRef)) &&
      list(input.items, 4096) &&
      input.items.length,
    'Select explicit release keys, scope and a protected authority reference',
  );
  checkScope(input.scope);
  const seen = new Set<string>();
  for (const i of input.items) {
    fields(i, 'id revision basis decision option reason revisit');
    requireData(!seen.has(i.id), 'Repeated release key');
    seen.add(i.id);
    if (['decline', 'defer'].includes(i.decision))
      requireData(nonempty(i.reason), 'A decline or deferral needs a short non-sensitive reason');
    if (i.reason !== undefined)
      requireData(
        nonempty(i.reason) &&
          i.reason.length <= 512 &&
          !/(?:https?:\/\/|[A-Z]:\\|password\s*[:=]|token\s*[:=]|bearer\s+|-----BEGIN)/i.test(
            i.reason,
          ),
        'Provide a short non-sensitive reason',
      );
  }
}

function material(input: ChangeReviewInput, rows: ReviewRow[], events: ReviewEvent[]) {
  const current = new Map(rows.map((r) => [r.id, r]));
  const previous = new Map(events.map((ev) => [ev.event, ev.item]));
  const evaluations = new Set(
    events
      .filter((e) => e.scope === input.scope && e.item.decision === 'evaluate')
      .map((e) => hash(e.item)),
  );
  const items: ReviewItem[] = [];
  for (const i of input.items) {
    const row = current.get(i.id);
    requireData(
      row &&
        row.source === input.source &&
        row.scope === input.scope &&
        i.revision === row.revision &&
        i.basis === row.basis &&
        row.available,
      'Unknown or stale review key, revision or basis',
    );
    requireData(
      i.decision === 'evaluate' ||
        (row.applicable === 'yes' && (!row.supersededBy || row.action === 'required')),
      'Evaluate unresolved applicability before deciding',
    );
    requireData(
      row.action !== 'required' || !['decline', 'defer'].includes(i.decision),
      'A required safeguard cannot be waived',
    );
    const item = { ...i, semantics: row.semantics, parents: row.tips };
    const prior = row.tips.length === 1 ? previous.get(row.tips[0]) : undefined;
    if (
      i.decision === 'evaluate'
        ? evaluations.has(hash(item))
        : prior &&
          prior.basis === i.basis &&
          prior.revision === i.revision &&
          prior.decision === i.decision &&
          prior.option === i.option &&
          same(prior.revisit, i.revisit)
    )
      continue;
    items.push(item);
  }
  return items.sort((a, b) => a.id.localeCompare(b.id, 'en'));
}

// Pure union for recovery from trusted parent copies. No replacement or automatic
// winner: incomparable tips can only be joined by a new explicit disposition.
export function mergeReviewHistories(inputs: Buffer[], sourceRoot?: string) {
  requireData(
    Array.isArray(inputs) &&
      inputs.length >= 1 &&
      inputs.length <= 32 &&
      inputs.every(Buffer.isBuffer),
  );
  const { catalog } = readCatalog(sourceRoot);
  const union = new Map<string, ReviewBatch>();
  for (const bytes of inputs) {
    readReviewHistory(bytes, catalog);
    for (const batch of releaseJson<{ changeReviews: ReviewBatch[] }>(bytes).changeReviews)
      union.set(batch.digest, batch);
  }
  const next = Buffer.from(
    jsonText({
      schemaVersion: 1,
      changeReviews: [...union.values()].sort((a, b) => a.digest.localeCompare(b.digest, 'en')),
    }),
  );
  readReviewHistory(next, catalog);
  return next;
}

function prepare(
  options: ReviewOptions,
  input: ChangeReviewInput,
): { preview: ChangeReviewPreview; plan?: MigrationPlan } {
  selection(input);
  const root = targetRoot(options.root);
  requireData(
    !pendingWriter(root),
    'Writer pending. Recover the original journal before reviewing.',
  );
  const { scope, intentRef, source, authority } = input;
  const { report, rows } = reviewAssessment({
    root,
    sourceRoot: options.sourceRoot,
    scope,
    intentRef,
  });
  requireData(report.coverage === 'complete', report.blockers.join(' '));
  const { catalog, dist, catalogDigest } = readCatalog(options.sourceRoot);
  requireData(
    catalogDigest === report.catalogDigest &&
      report.distribution &&
      report.catalog === catalog.revision,
  );
  const inspection = inspectRepository({ root, sourceRoot: options.sourceRoot, scope });
  const before = inspection.configuration;
  const prior = reviewLedger(root, before.reviewRef, catalog);
  requireData(prior.historyDigest === report.historyDigest, 'History changed during assessment');
  const items = material(input, rows, prior.events);
  const preview: ChangeReviewPreview = {
    version: 1,
    state: 'unchanged',
    input,
    batch: null,
    approval: null,
    effects: [],
  };
  if (!items.length) return { preview };
  const assessment = hash({
    inputs: report.assessment,
    selected: items.map(({ id, revision, semantics, basis, parents }) => ({
      id,
      revision,
      semantics,
      basis,
      parents,
    })),
  });
  const body = {
    source,
    scope,
    target: catalog.target,
    catalog: catalog.revision,
    distribution: report.distribution,
    catalogDigest,
    assessment,
    // Bind even settled choices omitted from the material event list.
    requestDigest: hash(input),
    authority,
    items,
  };
  const batch = (preview.batch = { ...body, digest: hash(body) });
  const output = Buffer.from(
    jsonText({ schemaVersion: 1, changeReviews: [...prior.batches, batch] }),
  );
  // Enforce aggregate capacity, item semantics and DAG integrity before building any effects.
  readReviewHistory(output, catalog);
  if (
    before.kind !== 'configured-directory' ||
    before.config.workflow?.context?.use === 'checks-only'
  ) {
    return {
      preview: {
        ...preview,
        state: 'read-only',
        reason:
          'Preservation requires a compatible decisions topic in a configured engineering repository.',
      },
    };
  }
  const history = before.reviewRef ?? directory + 'change-reviews.config.json';
  const topic = before.layout?.topics.decisions;
  const decisions = directory + (topic ?? 'decisions.config.json');
  const files = new Map<string, Buffer>([[history, output]]);
  const inputs = {
    ...Object.fromEntries(inspection.files.map((f) => [f.path, f.hash])),
    ...before.inputs,
    [history]: prior.historyDigest,
  };
  if (!before.reviewRef) {
    requireData(fileHash(root, history) === null, 'Refuse to replace unreferenced review history');
    if (!topic) {
      requireData(fileHash(root, decisions) === null, 'Refuse to replace an unreferenced topic');
      inputs[decisions] = null;
      const record = releaseJson<Record<string, unknown>>(releaseBytes(root, entry)!);
      files.set(
        entry,
        Buffer.from(
          jsonText({
            ...record,
            topics: { ...before.layout?.topics, decisions: decisions.slice(directory.length) },
          }),
        ),
      );
    }
    const previous = topic
      ? releaseJson<Record<string, unknown>>(releaseBytes(root, decisions)!)
      : { decisions: [] };
    files.set(
      decisions,
      Buffer.from(
        jsonText({ ...previous, schemaVersion: 2, reviewRef: history.slice(directory.length) }),
      ),
    );
  }
  const after = resolveRepositoryConfiguration({
    root,
    scope,
    packagedBaseline: dist.config,
    packagedDefinitions: packagedConfigurationDefinitions(dist),
    preview: files,
  });
  requireData(
    after.reviewRef === history &&
      same(before.config, after.config) &&
      same(before.decisions, after.decisions),
    'Review must preserve all policy and existing decisions',
  );
  const plan = mutationPlan({
    root,
    version: catalog.target,
    profileVersion: before.baseline.id + '@' + before.baseline.version,
    inputs,
    alignment: { confirmed: true, instruction: authority },
    changes: [...files].map(([path, content]) => ({
      path,
      content,
      reason: 'Preserve explicit release decision history',
    })),
  });
  requireData(plan.schemaVersion === 6, 'Review requires a compatible migration writer');
  const marker = { history, authority, distribution: body.distribution, approval: '' };
  plan.decisions.changeReview = marker;
  marker.approval = reviewApproval(plan);
  plan.id = planDigest(plan);
  preview.state = 'preview';
  preview.approval = marker.approval;
  preview.effects = plan.operations.map(({ path, kind, beforeHash, afterHash }) => ({
    path,
    kind,
    beforeHash,
    afterHash,
  }));
  return { preview, plan };
}

export function previewChangeReview(options: ReviewOptions & { input: ChangeReviewInput }) {
  return prepare(options, options.input).preview;
}

export function applyChangeReview(
  options: ReviewOptions & { preview: ChangeReviewPreview },
  test?: { failAfterOperations?: number },
) {
  const { preview } = options;
  fields(preview, 'version state input batch approval effects reason');
  requireData(
    preview.version === 1 && preview.state !== 'read-only',
    'Review storage is unavailable',
  );
  const root = targetRoot(options.root);
  selection(preview.input);
  requireData(!pendingWriter(root), 'Recover the original journal first');
  // A transport retry can arrive after a later review. Never append again or
  // represent an older event as the current effective decision.
  if (preview.batch) {
    const { digest: stored, ...body } = preview.batch;
    requireData(
      stored === hash(body) &&
        preview.input.source === body.source &&
        preview.input.authority === body.authority &&
        preview.input.scope === body.scope,
      'Invalid review preview',
    );
    const { catalog } = readCatalog(options.sourceRoot);
    const before = inspectRepository({
      root,
      sourceRoot: options.sourceRoot,
      scope: body.scope,
    }).configuration;
    const prior = reviewLedger(root, before.reviewRef, catalog);
    if (prior.batches.some((b) => b.digest === stored)) {
      requireData(body.requestDigest === hash(preview.input), 'Altered or unbound review replay');
      return { state: 'already-recorded' as const, changed: 0, batch: stored };
    }
  }
  const fresh = prepare(options, preview.input);
  requireData(
    hash(fresh.preview) === hash(preview),
    'Stale or altered review preview. Reassess current evidence and decisions.',
  );
  const { plan } = fresh;
  if (!plan) return { state: 'unchanged' as const, changed: 0 };
  const approval = fresh.preview.approval!;
  const verify = () => verifyReviewAuthority(root, approval, preview.input.authority, plan);
  const result = checkedReview(plan, verify, () =>
    applyPlan(plan, { failAfterOperations: test?.failAfterOperations }),
  );
  const history = fresh.preview.effects.find(
    (e) => e.path === (plan.decisions.changeReview as { history: string }).history,
  )!;
  if (fileHash(root, history.path) !== history.afterHash)
    throw new Refused('Review output changed. Inspect the journal before retrying.');
  return { ...result, state: 'recorded' as const, batch: preview.batch!.digest, approval };
}
