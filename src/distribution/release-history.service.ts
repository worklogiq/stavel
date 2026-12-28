import { checkScope } from '../philosophies/concept-policy.service.js';
import {
  compare,
  includes,
  fields,
  hash,
  identifier,
  list,
  nonempty,
  releaseJson,
  requireData,
  revision,
  version,
} from './release-data.service.js';
import {
  validateClause,
  semantics,
  type ReleaseCatalog,
  type Clause,
} from './release-catalog.service.js';

export const dispositions = ['evaluate', 'decline', 'defer', 'acknowledge', 'adopt'] as const;
export interface ReviewItem {
  id: string;
  revision: number;
  semantics: string;
  basis: string;
  parents: string[];
  decision: (typeof dispositions)[number];
  option?: string;
  reason?: string;
  revisit?: Clause | { fromVersion: string };
}
export interface ReviewBatch {
  digest: string;
  source: string;
  scope: string;
  target: string;
  catalog: number;
  distribution: string;
  catalogDigest: string;
  assessment: string;
  requestDigest?: string;
  authority: string;
  items: ReviewItem[];
}
export const eventId = (digest: string, id: string) => hash([digest, id]);
export interface ReviewEvent {
  event: string;
  batch: string;
  source: string;
  scope: string;
  target: string;
  catalog: number;
  item: ReviewItem;
  tip: boolean;
}
const sha = (v: unknown) => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);

// History is a content-addressed DAG. Order on disk and local timestamps have no authority.
export function readReviewHistory(bytes: Buffer, catalog: ReleaseCatalog) {
  const doc = releaseJson<{ schemaVersion: number; changeReviews: ReviewBatch[] }>(bytes);
  fields(doc, 'schemaVersion changeReviews');
  requireData(
    doc.schemaVersion === 1 && Array.isArray(doc.changeReviews) && doc.changeReviews.length <= 4096,
    'unsupported review schema or capacity',
  );
  const events = new Map<string, ReviewEvent>(),
    entries = new Map(catalog.changes.map((e) => [e.id, e]));
  const meanings = new Map<string, string>();
  let count = 0;
  for (const batch of doc.changeReviews) {
    fields(
      batch,
      'digest source scope target catalog distribution catalogDigest assessment requestDigest authority items',
    );
    const { digest, ...body } = batch;
    requireData(
      digest === hash(body) &&
        (batch.requestDigest === undefined || sha(batch.requestDigest)) &&
        batch.source === catalog.source &&
        nonempty(batch.authority) &&
        nonempty(batch.scope) &&
        revision(batch.catalog) &&
        batch.catalog <= catalog.revision &&
        [batch.assessment, batch.distribution, batch.catalogDigest].every(sha),
      'unsupported review identity',
    );
    checkScope(batch.scope);
    requireData(compare(batch.target, catalog.target) <= 0, 'newer review target');
    requireData(
      Array.isArray(batch.items) && batch.items.length > 0 && (count += batch.items.length) <= 4096,
    );
    const seen = new Set<string>();
    for (const item of batch.items) {
      fields(item, 'id revision semantics basis parents decision option reason revisit');
      const { id, decision, parents, revisit } = item,
        e = entries.get(id);
      requireData(
        e &&
          compare(e.introduced, batch.target) <= 0 &&
          (item.revision !== e.revision || includes(e.targetRange, batch.target)) &&
          !seen.has(id) &&
          revision(item.revision) &&
          item.revision <= e.revision &&
          sha(item.semantics) &&
          sha(item.basis) &&
          list(parents) &&
          parents.every(sha) &&
          dispositions.includes(decision),
        'invalid review event',
      );
      seen.add(id);
      const key = id + ':' + item.revision;
      requireData(
        (item.revision !== e.revision || item.semantics === semantics(e)) &&
          (!meanings.has(key) || meanings.get(key) === item.semantics),
        'conflicting review semantics',
      );
      meanings.set(key, item.semantics);
      requireData(
        item.reason === undefined
          ? decision !== 'decline' && decision !== 'defer'
          : nonempty(item.reason) && item.reason.length <= 512,
      );
      requireData(
        decision === 'adopt'
          ? identifier(item.option) &&
              (item.revision !== e.revision || e.options?.some((o) => o.id === item.option))
          : item.option === undefined,
      );
      if (revisit !== undefined) {
        requireData(decision !== 'evaluate');
        requireData(revisit && typeof revisit === 'object' && Object.keys(revisit).length === 1);
        if ('fromVersion' in revisit) version(revisit.fromVersion);
        else validateClause(revisit);
      }
      const event = eventId(digest, id);
      events.set(event, {
        event,
        batch: digest,
        source: batch.source,
        scope: batch.scope,
        target: batch.target,
        catalog: batch.catalog,
        item,
        tip: decision !== 'evaluate',
      });
    }
  }
  const counts = new Map<string, number>(),
    children = new Map<string, string[]>();
  for (const event of events.values()) {
    counts.set(event.event, event.item.parents.length);
    for (const id of event.item.parents) {
      const parent = events.get(id);
      requireData(
        parent &&
          parent.scope === event.scope &&
          parent.item.id === event.item.id &&
          parent.item.decision !== 'evaluate' &&
          parent.item.revision <= event.item.revision,
        'invalid review parent',
      );
      if (event.item.decision !== 'evaluate') parent.tip = false;
      if (!children.has(id)) children.set(id, []);
      children.get(id)!.push(event.event);
    }
  }
  const order = [...events.keys()].filter((id) => !counts.get(id)).sort();
  for (let i = 0; i < order.length; i++)
    for (const child of (children.get(order[i]) ?? []).sort()) {
      const next = counts.get(child)! - 1;
      counts.set(child, next);
      if (!next) order.push(child);
    }
  requireData(order.length === events.size, 'cyclic review history');
  return order.map((id) => events.get(id)!);
}
