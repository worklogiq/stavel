import { validateContextPolicy } from './context-policy.service.js';
import { deliveryAuthority } from '../lifecycle/delivery-authority.service.js';
import { readPhilosophyLock } from '../philosophies/philosophy-lock.service.js';
import { inspectPhilosophyStatus } from '../philosophies/philosophy-status.service.js';
import {
  digest,
  fileBytes,
  fileHash,
  jsonText,
  Refused,
  relativeName,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { distributionIdentity } from '../distribution/identity.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import type { MigrationPlan } from '../framework.types.js';
import { meaningful, plain, sha256 } from '../lifecycle/execution-validation.service.js';
import { protectedReviewAuthority } from '../lifecycle/review-policy.service.js';
import { packagedConfigurationDefinitions } from './configuration-definitions.service.js';
import { policyInputs } from './policy-inputs.service.js';
import { selectPreset } from './preset.service.js';
import { resolveRepositoryConfiguration } from './repository-configuration.service.js';

const receipt = '.stavel-config/activation.json';
const hash = (value: unknown) => digest(jsonText(value));
function requireProof(value: unknown, reason: string): asserts value {
  if (!value) throw new Refused('Preset activation: ' + reason);
}
const routes = ['direct', 'resume', 'skill'];
const controls = ['design', 'plan', 'strict', 'exceptions', 'vibe', 'review', 'close'];
function canonical(scope: string) {
  return scope === 'repository' || scope === '.' ? '.' : relativeName(scope);
}

// A reviewed future selection is not a change to the currently protected controls.
function activationInputs(config: Parameters<typeof policyInputs>[0]) {
  const inputs = policyInputs(config);
  const topic = config.layout?.topics.workflow;
  if (topic) {
    const file = '.stavel-config/' + topic,
      bytes = fileBytes(config.root, file);
    requireProof(bytes && digest(bytes) === inputs[file], 'workflow changed');
    const doc = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
    if (doc.workflow?.context) delete doc.workflow.context.pending;
    inputs[file] = hash(doc);
  }
  return inputs;
}

// The host owns current mechanism observations, anti-rollback and verifier identity.
// Neither a tracked receipt nor candidate-controlled configuration can supply these.
function candidate(root: string, scope: string, active?: unknown) {
  const host = protectedReviewAuthority(root);
  const a = host?.policy.activation;
  requireProof(host && plain(a), 'protected mechanism policy unavailable');
  requireProof(
    host.policy.design === 'required-for-substantial' &&
      host.policy.allowTaskException === false &&
      meaningful(a.host) &&
      sha256(a.skill) &&
      sha256(a.source) &&
      meaningful(a.verifier) &&
      meaningful(a.operator) &&
      a.verifier.trim().toLowerCase() !== a.operator.trim().toLowerCase() &&
      host.grantors.includes(a.verifier) &&
      host.grantors.includes(a.operator),
    'missing independent verifier, operator, host or strict policy',
  );
  requireProof(a.scope === scope, 'protected scope differs');
  const delivery = deliveryAuthority(root);
  requireProof(
    delivery &&
      delivery.policyDigest === host.digest &&
      canonical(delivery.policy.scope ?? '.') === scope &&
      !delivery.policy.implementers.some(
        (i) => i.trim().toLowerCase() === String(a.verifier).trim().toLowerCase(),
      ),
    'independent protected delivery and closure policy required',
  );
  const source = locateDistribution();
  const config = resolveRepositoryConfiguration({
    root,
    packagedBaseline: source.config,
    packagedDefinitions: packagedConfigurationDefinitions(source),
    scope: scope === '.' ? undefined : scope,
  });
  const review = config.config.workflow?.review;
  requireProof(
    plain(review) && review.design === host.policy.design && review.allowTaskException !== true,
    'align repository design review with the protected profile before qualification',
  );
  const pending =
    active === undefined
      ? config.config.workflow?.context?.pending
      : validateContextPolicy({ schemaVersion: 1, pending: active }).pending;
  requireProof(pending, 'no configured preset');
  const selection = selectPreset(root, { profile: pending.selection, worklogiqDefaults: true });
  requireProof(
    selection?.pending && hash(selection.pending) === hash(pending),
    'locked profile changed',
  );
  const locked = readPhilosophyLock(root).packs.find((p) => p.id === pending.pack);
  requireProof(locked, 'missing selected pack');
  const targets = locked.selections.map(({ target }) => {
    const actual = fileHash(root, target);
    requireProof(actual, 'missing selected philosophy ' + target);
    return { target, actual };
  });
  const subject = hash({
    targets,
    repository: root,
    scope,
    pending,
    policy: host.digest,
    inputs: activationInputs(config),
    distribution: distributionIdentity(),
    runtime: process.versions.node,
    controls,
    routes,
  });
  return { host, a, pending, subject, scope, desired: config.config.workflow?.context?.pending };
}
type Candidate = ReturnType<typeof candidate>;
function grant(c: Candidate, rule: string, id: unknown, grantor: unknown) {
  const matches = c.host.grants.filter((g) => plain(g) && g.id === id);
  const g: unknown = matches[0];
  const now = Date.now();
  requireProof(
    matches.length === 1 &&
      meaningful(id) &&
      plain(g) &&
      g.rule === rule &&
      g.subject === c.subject &&
      g.grantor === grantor &&
      g.revoked === false &&
      meaningful(g.from) &&
      meaningful(g.until) &&
      Date.parse(g.from) <= now &&
      now < Date.parse(g.until) &&
      new Date(g.from).toISOString() === g.from &&
      new Date(g.until).toISOString() === g.until,
    'missing, expired or revoked ' + rule,
  );
  return g;
}
function qualified(c: Candidate, approval: unknown, prior: unknown) {
  const promotion = grant(c, 'preset-promotion', approval, c.a.operator);
  requireProof(
    promotion.prior === prior && (prior === null || sha256(prior)),
    'prior selection changed',
  );
  const qualification = grant(c, 'preset-qualification', promotion.qualification, c.a.verifier);
  const remaining = new Set(controls.flatMap((key) => routes.map((route) => key + '/' + route)));
  requireProof(Array.isArray(qualification.trials), 'missing verifier trials');
  for (const row of qualification.trials) {
    requireProof(
      plain(row) &&
        meaningful(row.control) &&
        meaningful(row.route) &&
        remaining.delete(row.control + '/' + row.route) &&
        sha256(row.positive) &&
        sha256(row.negative) &&
        row.positive !== row.negative,
      'missing or ambiguous positive and refusal evidence',
    );
  }
  requireProof(!remaining.size, 'missing trial ' + [...remaining].join(', '));
  return {
    schemaVersion: 1,
    scope: c.scope,
    profile: c.pending.profile,
    revision: c.pending.revision,
    selection: c.pending,
    subject: c.subject,
    prior,
    approval,
    evidence: hash({ qualification, promotion }),
  };
}

function read(bytes: Buffer) {
  const row: unknown = JSON.parse(bytes.toString('utf8'));
  requireProof(
    plain(row) && meaningful(row.scope) && jsonText(row) === bytes.toString('utf8'),
    'invalid activation receipt',
  );
  return row;
}
export function activationStatus(directory: string, scope = '.') {
  const root = targetRoot(directory);
  let proposedSubject: string | undefined,
    activated = false,
    subject: string | undefined;
  try {
    const bytes = fileBytes(root, receipt);
    activated = !!bytes;
    const lock = fileBytes(root, '.stavel/runtime/writer.lock');
    if (lock) {
      const writer: unknown = JSON.parse(lock.toString('utf8'));
      requireProof(
        plain(writer) && sha256(writer.planId) && writer.promotion !== true,
        'recover pending promotion before readiness',
      );
    }
    const row = bytes ? read(bytes) : undefined;
    const c = candidate(root, canonical(scope), row?.selection);
    subject = c.subject;
    if (c.desired && hash(c.desired) === hash(c.pending)) proposedSubject = c.subject;
    else if (c.desired) {
      try {
        proposedSubject = candidate(root, canonical(scope)).subject;
      } catch {
        /* Stale intent cannot displace a still-qualified selection. */
      }
    }
    requireProof(row, 'pending independent qualification and promotion');
    const expected = qualified(c, row.approval, row.prior);
    requireProof(hash(row) === hash(expected), 'receipt, evidence or subject drift');
    return {
      activated,
      effective: true,
      activation: 'effective',
      subject,
      proposedSubject,
      receipt: expected,
      scope: c.scope,
    };
  } catch (error) {
    return {
      activated,
      effective: false,
      activation: activated ? 'degraded' : 'blocked',
      subject,
      proposedSubject,
      scope,
      reason: (error as Error).message,
    };
  }
}

export function planActivation(options: { root: string; scope?: string; approval: string }) {
  const root = targetRoot(options.root);
  const c = candidate(root, canonical(options.scope ?? '.'));
  requireProof(
    inspectPhilosophyStatus({ root }).state === 'intact',
    'verify managed contents before promotion',
  );
  const prior = fileHash(root, receipt);
  const row = qualified(c, options.approval, prior);
  return mutationPlan({
    root,
    inputs: { [receipt]: prior },
    alignment: { confirmed: true, instruction: 'protected-promotion:' + options.approval },
    changes: [
      { path: receipt, content: jsonText(row), reason: 'Promote independently qualified preset' },
    ],
  });
}

export function guardActivation(plan: MigrationPlan, restore = false, previous?: Buffer | null) {
  const op = plan.operations.find(
    (o) => o.path.toLowerCase() === receipt || o.from?.toLowerCase() === receipt,
  );
  if (!op) return;
  requireProof(
    !op.from &&
      op.path === receipt &&
      plan.operations.length === 1 &&
      !plan.gitGuardActivation &&
      !plan.successorSelection &&
      op.content &&
      op.kind !== 'delete',
    'separate authorized selection required',
  );
  const row = read(Buffer.from(op.content, 'base64'));
  requireProof(meaningful(row.scope), 'invalid scope');
  const c = candidate(plan.root, row.scope, restore ? row.selection : undefined);
  if (restore) {
    const grants = c.host.grants.filter(
      (g) => plain(g) && g.rule === 'preset-restore' && g.promotion === row.approval,
    );
    requireProof(grants.length === 1, 'separate restoration authority required');
    const g = grant(c, 'preset-restore', grants[0].id, c.a.operator);
    requireProof(
      g.prior === op.beforeHash && (previous ? digest(previous) : null) === op.beforeHash,
      'restore selection mismatch',
    );
    if (previous) {
      const old = read(previous);
      requireProof(
        hash(old) ===
          hash(qualified(candidate(plan.root, row.scope, old.selection), old.approval, old.prior)),
        'prior selection is not compatible',
      );
    }
    return;
  }
  const expected = qualified(c, row.approval, op.beforeHash);
  requireProof(
    hash(expected) === hash(row) && op.afterHash === hash(expected),
    'stale activation evidence',
  );
}

// No selection means no enforcement credit. A protected host can require a selection
// independently of the checkout, including when a tracked receipt has disappeared.
export function requiresActivation(root: string) {
  const bytes = fileBytes(root, receipt);
  if (!bytes && !process.env.STAVEL_REVIEW_AUTHORITY) return;
  if (!bytes) {
    const host = protectedReviewAuthority(root);
    const policy = host?.policy.activation;
    if (!plain(policy) || policy.required !== true) return;
  }
  return true;
}
export function activationGate(root: string, scope = 'repository', sourceRoot?: string) {
  if (!requiresActivation(root)) return;
  if (sourceRoot)
    requireProof(
      hash(distributionIdentity(sourceRoot)) === hash(distributionIdentity()),
      'selected distribution differs from running verifier',
    );
  const status = activationStatus(root, scope);
  requireProof(status.effective, status.reason ?? 'enforcement unavailable');
  return status;
}
