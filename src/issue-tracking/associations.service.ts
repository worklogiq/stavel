import { digest, jsonText, Refused } from '../filesystem/filesystem.service.js';
import { guardReviewEffects } from '../lifecycle/review-effects.service.js';
import { bindWorkPlanInputs } from '../work/application.service.js';
import { archived } from '../work/query.service.js';
import { guardOrdinaryMutation } from '../work/selection-guards.service.js';
import { updateWorkPlan } from '../work/update.service.js';
import type { WorkPlan } from '../work/work.types.js';
import {
  checkEvidence,
  good,
  normalizeReference,
  required,
  requireKeys,
  validateEdges,
} from './association-identity.service.js';
import { projectAssociations } from './association-projection.service.js';
import type {
  AssociationEdit,
  AssociationReview,
  StoredAssociation,
  Locator,
} from './associations.types.js';
export { inspectAssociations } from './association-projection.service.js';

const fields = [
  'root',
  'scope',
  'sourceRoot',
  'owner',
  'workId',
  'at',
  'operation',
  'reference',
  'source',
  'reason',
  'disclosure',
  'legacy',
];
const allowed = {
  link: ['role', 'primary'],
  unlink: [],
  exclude: [],
  restore: [],
  replace: ['role', 'primary', 'previous'],
  move: ['previous', 'observation'],
  observe: ['observation'],
};
function validate(input: AssociationEdit) {
  if (!input || typeof input.operation !== 'string' || !Object.hasOwn(allowed, input.operation))
    throw new Refused('unsupported association operation');
  requireKeys(input, [...fields, ...allowed[input.operation]]);
  for (const value of [input.owner, input.workId, input.source, input.reason]) required(value);
  requireKeys(input.disclosure, ['approved', 'source']);
  if (input.disclosure.approved !== true)
    throw new Refused('review local association disclosure first');
  required(input.disclosure.source);
  if (
    (input.role !== undefined && input.role !== 'tracking' && input.role !== 'informational') ||
    (input.primary !== undefined && typeof input.primary !== 'boolean') ||
    (input.legacy !== undefined &&
      (!Array.isArray(input.legacy) || new Set(input.legacy).size !== input.legacy.length))
  )
    throw new Refused('invalid association role, primary or legacy selection');
}

function identityOf(edge: StoredAssociation): Locator {
  const { provider, instance, project, objectType, id, locator, url, key } = edge;
  return { provider, instance, project, objectType, id, locator, url, key };
}

function edit(
  edges: StoredAssociation[],
  input: AssociationEdit,
  target: Locator,
  previous: Locator | undefined,
  inputs: Record<string, string | null>,
) {
  const { operation, observation } = input;
  const current = edges.find((e) => e.key === target.key);
  const prior = edges.find((e) => e.key === previous?.key);
  if (operation === 'exclude') return;
  if (operation === 'link') {
    const role = input.role ?? 'tracking',
      primary = input.primary ?? false;
    if (current) {
      if (current.retired || current.role !== role || current.primary !== primary)
        throw new Refused('use explicit restore or replacement for existing association');
      return;
    }
    edges.push({ ...target, schemaVersion: 1, role, primary, retired: false, aliases: [] });
    return;
  }
  if (operation === 'move' || operation === 'observe') {
    const edge = operation === 'move' ? prior : current;
    if (!edge || edge.retired || !observation)
      throw new Refused('select an active association and cached observation');
    checkEvidence(input.root, observation, target, inputs);
    if (
      edge.observation &&
      Date.parse(edge.observation.observedAt) >= Date.parse(observation.observedAt)
    ) {
      if (operation === 'observe' && jsonText(observation) === jsonText(edge.observation)) return;
      throw new Refused('stale or contradictory association observation');
    }
    const old = edge.lastGood;
    if (
      old?.objectId &&
      (good(observation) || observation.objectId) &&
      (old.objectId !== observation.objectId || old.repositoryId !== observation.repositoryId)
    )
      throw new Refused('stable identity conflict requires review');
    if (operation === 'move') {
      if (
        current ||
        !old?.objectId ||
        !observation.objectId ||
        !['open', 'closed'].includes(observation.availability) ||
        target.provider !== edge.provider ||
        target.instance !== edge.instance ||
        target.objectType !== edge.objectType
      )
        throw new Refused('ambiguous move requires matching stable identity in one trust boundary');
      edge.aliases.push(identityOf(edge));
      Object.assign(edge, target);
    }
    edge.observation = observation;
    if (good(observation)) edge.lastGood = observation;
    return;
  }
  if (!current) throw new Refused('select an existing association');
  if (operation === 'restore') {
    if (!current.retired) throw new Refused('restore requires a retained tombstone');
    current.retired = false;
    return;
  }
  if (current.retired) throw new Refused('association already unlinked');
  if (operation === 'unlink') {
    current.retired = true;
    return;
  }
  if (previous) {
    if (
      !prior ||
      prior === current ||
      !prior.primary ||
      prior.retired ||
      input.primary !== true ||
      prior.provider !== current.provider ||
      prior.project !== current.project ||
      prior.instance !== current.instance
    )
      throw new Refused('select the actual primary displaced in this destination');
    prior.primary = false;
  }
  current.role = input.role ?? current.role;
  current.primary = input.primary ?? current.primary;
}

/** Replay the selected local transition from source, including membership and pending receipts. */
export function associationPlanAt(input: AssociationEdit, now: string): WorkPlan {
  validate(input);
  const { root, scope, sourceRoot, owner, workId, operation } = input;
  const { native, context, report, all, prior } = projectAssociations({
    root,
    scope,
    sourceRoot,
    owner,
    workId,
  });
  if (report.digest !== input.at) throw new Refused('stale association preview; inspect again');
  const target = normalizeReference(input.reference, context.destinations);
  const previous =
    input.previous === undefined
      ? undefined
      : normalizeReference(input.previous, context.destinations);
  const entry = native.items.find((row) => row.item.id === workId && row.capabilityId === owner);
  if (!entry || !report.items || archived(context.work, entry))
    throw new Refused('association requires an available non-archived native owner');
  const legacy = report.items
    .filter((e) => e.origin === 'legacy' && e.key === target.key)
    .map((e) => e.fingerprint!);
  if (
    jsonText([...legacy].sort()) !== jsonText([...(input.legacy ?? [])].sort()) ||
    (operation === 'exclude' && !legacy.length)
  )
    throw new Refused('select matching legacy fingerprints for adoption or exclusion');
  if (
    report.reason.some(
      (reason) =>
        !(
          reason.includes(': unresolved legacy role ') ||
          reason.includes(': legacy review required ')
        ) || !legacy.length,
    )
  )
    throw new Refused('incomplete association coverage: ' + report.reason.join('; '));
  const item = entry.item,
    review = item.associationReview as AssociationReview | undefined;
  const edges: StoredAssociation[] = review
    ? structuredClone(item.associations as StoredAssociation[])
    : [];
  if (
    !review &&
    Array.isArray(item.associations) &&
    item.associations.length &&
    report.items.some(
      (row) =>
        row.location === entry.sourceFile &&
        row.origin === 'legacy' &&
        !legacy.includes(row.fingerprint!),
    )
  )
    throw new Refused('review all prior association rows before replacement');
  const before = jsonText(edges);
  edit(edges, input, target, previous, report.inputs);
  validateEdges(edges);
  for (const row of report.items)
    if (
      row.origin === 'legacy' &&
      row.primary &&
      !legacy.includes(row.fingerprint!) &&
      edges.some(
        (edge) =>
          !edge.retired &&
          edge.primary &&
          edge.provider === row.provider &&
          edge.instance === row.instance &&
          edge.project === row.project,
      )
    )
      throw new Refused('legacy primary conflict; adopt or explicitly exclude prior primary first');
  if (input.observation?.objectId)
    for (const row of [...all, ...prior]) {
      if (
        !row.lastGood?.objectId ||
        row.provider !== target.provider ||
        row.instance !== target.instance ||
        row.objectType !== target.objectType
      )
        continue;
      const sameId =
        input.observation.objectId === row.lastGood.objectId &&
        input.observation.repositoryId === row.lastGood.repositoryId;
      const sameLocator =
        row.key === target.key || row.aliases?.some((alias) => alias.key === target.key);
      if ((sameLocator && !sameId) || (!sameLocator && sameId && row.key !== previous?.key))
        throw new Refused('conflicting stable identity across associations');
    }
  const noop = before === jsonText(edges) && !legacy.length;
  const associationReview: AssociationReview = {
    operation,
    at: input.at,
    source: input.source,
    reason: input.reason,
    disclosure: input.disclosure,
    key: target.key,
    adopted: [...(review?.adopted ?? []), ...legacy],
    legacyRows: report.items.filter((row) => row.fingerprint && legacy.includes(row.fingerprint)),
    ...(!review && item.associations ? { original: item.associations } : {}),
  };
  const changes = noop ? {} : { associations: edges, associationReview };
  const planned = updateWorkPlan(
    { ...context.work, now },
    { capabilityId: owner, itemId: workId, changes, source: input.source, reason: input.reason },
  );
  guardReviewEffects(context.root, planned.changes);
  guardOrdinaryMutation(context.root, planned.changes, planned.registryFile, true);
  const checked = bindWorkPlanInputs(planned, report.inputs, true);
  const { id: _id, ...body } = checked;
  const value = {
    ...body,
    schemaVersion: 3 as const,
    association: { input: { ...structuredClone(input), root: context.root }, now },
  };
  return { ...value, id: digest(jsonText(value)) };
}

export function planAssociation(input: AssociationEdit): WorkPlan {
  return associationPlanAt(input, new Date().toISOString());
}
