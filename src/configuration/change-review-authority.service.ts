import fs from 'node:fs';
import path from 'node:path';
import { contained, targetRoot } from '../filesystem/filesystem.service.js';
import { distributionIdentity } from '../distribution/identity.service.js';
import {
  fields,
  hash,
  list,
  nonempty,
  releaseBytes,
  releaseJson,
  requireData,
} from '../distribution/release-data.service.js';
import type { MigrationPlan } from '../framework.types.js';
import type { ReviewBatch } from '../distribution/release-history.service.js';

interface ReviewGrant {
  authority: string;
  approval: string;
  result: 'approved' | 'denied';
  revoked: boolean;
  expiresAt: string;
}
interface ReviewAuthority {
  schemaVersion: 1;
  repository: string;
  grants: ReviewGrant[];
  parents?: string[];
}
export interface ReviewMarker {
  history: string;
  authority: string;
  distribution: string;
  approval: string;
}
const sha = (v: unknown) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);

// The runner, never the candidate or preview, supplies the protected store.
// The host owns authentication, isolation and current non-rollback evidence.
function readAuthority(root: string) {
  const name = process.env.STAVEL_CHANGE_REVIEW_AUTHORITY;
  if (!name) return;
  requireData(
    path.isAbsolute(name),
    'Select a protected absolute review authority outside the checkout',
  );
  const folder = targetRoot(path.dirname(name)),
    leaf = path.basename(name);
  const file = contained(folder, leaf),
    relation = path.relative(root, file);
  requireData(
    (path.isAbsolute(relation) || relation.startsWith('..' + path.sep)) &&
      fs.statSync(file).nlink === 1,
    'Candidate cannot supply review authority',
  );
  const bytes = releaseBytes(folder, leaf, 1024 * 1024);
  requireData(bytes, 'Review authority unavailable');
  const store = releaseJson<ReviewAuthority>(bytes);
  fields(store, 'schemaVersion repository grants parents');
  requireData(
    store.schemaVersion === 1 &&
      store.repository === root &&
      list(store.grants, 4096) &&
      (store.parents === undefined || (list(store.parents, 4096) && store.parents.every(sha))),
    'Unsupported review authority',
  );
  for (const grant of store.grants) {
    fields(grant, 'authority approval result revoked expiresAt');
    requireData(
      nonempty(grant.authority) &&
        sha(grant.approval) &&
        typeof grant.revoked === 'boolean' &&
        ['approved', 'denied'].includes(grant.result) &&
        nonempty(grant.expiresAt) &&
        Number.isFinite(Date.parse(grant.expiresAt)) &&
        new Date(grant.expiresAt).toISOString() === grant.expiresAt,
      'Invalid review grant',
    );
  }
  return store;
}

function preserved(store: ReviewAuthority | undefined, digests: Set<string>) {
  requireData(
    store?.parents?.every((id) => digests.has(id)) ?? true,
    'Missing trusted review parents. Recover the verified batch union before reconciliation.',
  );
}

export function verifyReviewAncestry(root: string, batches: Iterable<string>) {
  const store = readAuthority(root);
  preserved(store, new Set(batches));
  return store?.parents?.length ? 'checked-parent-digests' : 'unverified';
}

export function reviewApproval(plan: MigrationPlan) {
  const { id: _id, createdAt: _clock, decisions, ...content } = plan;
  const marker = decisions.changeReview as ReviewMarker;
  fields(marker, 'history authority distribution approval');
  const { approval: _approval, ...identity } = marker;
  return hash({ ...content, decisions: { ...decisions, changeReview: identity } });
}

export function verifyReviewAuthority(
  root: string,
  approval: string,
  authority: string,
  plan?: MigrationPlan,
) {
  const store = readAuthority(root);
  const grants = store?.grants.filter((g) => g.authority === authority && g.approval === approval);
  requireData(
    grants?.length === 1 &&
      grants[0].result === 'approved' &&
      !grants[0].revoked &&
      Date.parse(grants[0].expiresAt) > Date.now(),
    'Require current protected approval of this exact change review',
  );
  if (!plan) return;
  const marker = plan.decisions.changeReview as ReviewMarker;
  requireData(
    plan.root === root &&
      plan.schemaVersion === 6 &&
      reviewApproval(plan) === approval &&
      marker.approval === approval &&
      marker.authority === authority,
    'Review approval does not cover these exact effects',
  );
  const op = plan.operations.find((o) => o.path === marker.history);
  requireData(
    op?.encoding === 'base64' && op.content && marker.history.startsWith('.stavel-config/'),
    'Missing approved history operation',
  );
  const body = releaseJson<{ changeReviews: ReviewBatch[] }>(Buffer.from(op.content, 'base64'));
  preserved(store, new Set(body.changeReviews.map((b) => b.digest)));
  requireData(
    distributionIdentity().fingerprint === marker.distribution,
    'Restore the approved review distribution before retrying',
  );
}
