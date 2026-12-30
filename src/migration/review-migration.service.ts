import type { MigrationPlan, PlanOperation } from '../framework.types.js';
import { Refused, fileBytes, relativeName } from '../filesystem/filesystem.service.js';
import { CONFIGURATION_ENTRYPOINT as entry } from '../configuration/configuration-schema.service.js';
import { plain } from '../work/work.schema.js';

const checks = new WeakMap<MigrationPlan, () => void>();
const directory = '.stavel-config/';
const sha = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
function data(bytes: Buffer | null) {
  if (!bytes) return;
  try {
    return JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
  } catch {
    return;
  }
}
const content = (op: PlanOperation) => (op.content ? Buffer.from(op.content, 'base64') : null);
function extended(doc: ReturnType<typeof data>) {
  return doc?.schemaVersion === 2 && Array.isArray(doc.decisions);
}
const configurationPath = (p?: string) =>
  p?.toLowerCase().startsWith(directory) &&
  !p.toLowerCase().startsWith(directory + 'evidence/sha256/');
export function writesExtendedDecisions(op: PlanOperation) {
  if (!configurationPath(op.path)) return false;
  const doc = data(content(op));
  return extended(doc) || doc?.changeReviews !== undefined;
}
function historyWrite(op: PlanOperation) {
  return op.path.startsWith(directory) && data(content(op))?.changeReviews !== undefined;
}
export function reviewMarker(plan: MigrationPlan) {
  const value = plan.decisions?.changeReview;
  if (value === undefined) return;
  if (
    !plain(value) ||
    !sha(value.approval) ||
    typeof value.history !== 'string' ||
    !value.history.startsWith(directory) ||
    !value.history.endsWith('.json') ||
    typeof value.authority !== 'string' ||
    !value.authority.trim() ||
    plan.schemaVersion !== 6 ||
    plan.successorSelection ||
    plan.gitGuardActivation ||
    plan.decisions.issueImport ||
    plan.operations.some(
      (op) => !['create', 'update'].includes(op.kind) || !op.path.startsWith(directory),
    ) ||
    !plan.operations.some((op) => op.path === value.history && historyWrite(op))
  )
    throw new Refused('Invalid change review migration');
  return { history: value.history, approval: String(value.approval), authority: value.authority };
}

// Never infer approval from a serialized plan. The owner revalidates the exact selected batch.
export function checkedReview<T>(plan: MigrationPlan, verify: () => void, run: () => T): T {
  if (!reviewMarker(plan)) throw new Refused('Missing review migration identity');
  checks.set(plan, verify);
  try {
    return run();
  } finally {
    checks.delete(plan);
  }
}

export function guardReviewWriter(
  plan: MigrationPlan,
  snapshots?: import('../framework.types.js').MigrationJournal['files'],
) {
  const marker = reviewMarker(plan);
  if (marker) {
    const verify = checks.get(plan);
    if (!verify) throw new Refused('Apply the approved batch through changes review');
    verify();
    return;
  }
  const touched = plan.operations.filter((op) => [op.path, op.from].some(configurationPath));
  if (!touched.length) return;
  // Reconstruct the original checkout on recovery, including files already
  // replaced. Reading only the current disk loses a rollback's proposed bytes.
  const before = new Map(snapshots?.map((f) => [f.beforePath ?? f.path, f.before]));
  const initial = (name: string) => {
    const raw = before.get(name);
    return data(
      raw === undefined
        ? fileBytes(plan.root, name)
        : raw === null
          ? null
          : Buffer.from(raw, 'base64'),
    );
  };
  const prior = initial(entry);
  const decisions = prior?.topics?.decisions;
  const path = typeof decisions === 'string' ? directory + relativeName(decisions) : undefined;
  const topic = path ? initial(path) : undefined;
  const file =
    typeof topic?.reviewRef === 'string' ? directory + relativeName(topic.reviewRef) : undefined;
  for (const op of touched) {
    const next = data(content(op));
    const previous = configurationPath(op.from ?? op.path)
      ? initial(op.from ?? op.path)
      : undefined;
    if (
      (extended(previous) || extended(next)) &&
      (plan.schemaVersion !== 6 ||
        !extended(next) ||
        op.kind === 'move' ||
        (previous?.reviewRef !== undefined && previous.reviewRef !== next.reviewRef))
    )
      throw new Refused('Incompatible decision writer or review history downgrade');
    if (
      op.path === entry &&
      next?.topics?.decisions !== decisions &&
      typeof next?.topics?.decisions === 'string'
    ) {
      const redirected = directory + relativeName(next.topics.decisions);
      if (initial(redirected)?.reviewRef !== undefined)
        throw new Refused('Refuse review history redirection');
    }
    const names = [op.path, op.from].map((n) => n?.normalize('NFC').toLowerCase());
    const affects = (name: string) => names.includes(name.normalize('NFC').toLowerCase());
    if (
      next?.changeReviews !== undefined ||
      previous?.changeReviews !== undefined ||
      (file && affects(file)) ||
      (next?.reviewRef !== undefined &&
        (!path || op.path !== path || next.reviewRef !== topic?.reviewRef)) ||
      (topic?.schemaVersion === 2 &&
        ((affects(entry) && (op.path !== entry || next?.topics?.decisions !== decisions)) ||
          (path &&
            affects(path) &&
            (op.path !== path ||
              next?.reviewRef !== topic.reviewRef ||
              next?.schemaVersion !== 2))))
    )
      throw new Refused('Refuse review history downgrade or unapproved replacement');
  }
}
