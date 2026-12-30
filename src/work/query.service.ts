import { isDeepStrictEqual } from 'node:util';
import { projectAssociations } from '../issue-tracking/association-projection.service.js';
import { Refused, digest, fileBytes, relativeName } from '../filesystem/filesystem.service.js';
import type { WorkViews } from './markdown-dependencies.service.js';
import { assessWork } from './assessment.service.js';
import { readWorkSources } from './reader.service.js';
import { ownerReference } from './references.service.js';
import { identity, plain, text } from './work.schema.js';
import type { WorkOptions, WorkQuery, WorkReport } from './work.types.js';

type Entry = WorkReport['items'][number];
const types = ['idea', 'task', 'defect'];
const order = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const qualified = (entry: Entry) => entry.capabilityId + ':' + entry.item.id;

export function selectIdentity(report: WorkReport, selector: string, capabilityId?: string) {
  text(selector, 'itemId');
  const entries = report.items.filter((e) => !capabilityId || e.capabilityId === capabilityId);
  const exact = entries.filter((e) => e.item.id === selector || qualified(e) === selector);
  const matches = exact.length
    ? exact
    : entries.filter((e) => e.item.title === selector || e.item.id.endsWith(selector));
  if (matches.length > 1)
    throw new Refused(
      'ambiguous native work selector; use an exact owner:id: ' + matches.map(qualified).join(', '),
    );
  return matches[0];
}

export function archived(options: WorkOptions, entry: Entry) {
  const root = options.archiveRoot ?? 'docs/internal/_archive';
  return Boolean(
    entry.item.archive ||
    entry.item.historicalReadOnly ||
    ownerReference(options.target, entry.sourceFile, entry.item.record).startsWith(root + '/'),
  );
}

function compareOrientation(
  root: string,
  orientation: NonNullable<WorkQuery['orientation']>,
  entries: Entry[],
) {
  if (
    !plain(orientation) ||
    typeof orientation.source !== 'string' ||
    !Array.isArray(orientation.ids) ||
    orientation.ids.some((id) => typeof id !== 'string' || !id.trim())
  )
    throw new Refused('orientation requires a local source and claimed ids');
  const source = relativeName(orientation.source);
  const bytes = fileBytes(root, source);
  if (
    Object.keys(orientation).some((k) => !['source', 'ids', 'claims'].includes(k)) ||
    (orientation.claims !== undefined && !Array.isArray(orientation.claims))
  )
    throw new Refused('unsupported orientation claims');
  // Excerpts locate human interpretations. Never infer delivery or activation from prose.
  const body = bytes?.toString('utf8');
  const comparisons = (orientation.claims ?? []).map((claim) => {
    if (
      !plain(claim) ||
      !['phase', 'status', 'implementationStatus'].includes(claim.field) ||
      ![claim.excerpt, claim.value, claim.id].every((v) => typeof v === 'string' && v.trim()) ||
      !orientation.ids.includes(claim.id)
    )
      throw new Refused('invalid orientation delivery claim');
    const matches = entries.filter((e) => e.item.id === claim.id);
    const entry = matches.length === 1 ? matches[0] : undefined;
    const state =
      !entry || !body?.includes(claim.excerpt)
        ? 'unverified'
        : entry.item[claim.field] === claim.value
          ? 'consistent'
          : 'contradiction';
    return {
      id: claim.id,
      field: claim.field,
      claim: claim.value,
      excerptSha256: digest(claim.excerpt),
      state,
      actual: entry?.item[claim.field],
      sourceFile: entry?.sourceFile,
      record: entry && ownerReference(root, entry.sourceFile, entry.item.record),
      tracker:
        entry?.item.tracker && typeof entry.item.tracker === 'string'
          ? ownerReference(root, entry.sourceFile, entry.item.tracker)
          : undefined,
    };
  });
  const actual = new Set(entries.map((e) => e.item.id));
  const claims = new Set(orientation.ids);
  const unknown = [...claims].filter((id) => !actual.has(id));
  const omitted = [...actual].filter((id) => !claims.has(id));
  return {
    source,
    sha256: bytes ? digest(bytes) : null,
    unknown,
    omitted,
    comparisons,
    state: !bytes
      ? 'missing'
      : comparisons.some((c) => c.state !== 'consistent') ||
          unknown.length ||
          omitted.length ||
          actual.size !== entries.length ||
          claims.size !== orientation.ids.length
        ? 'stale'
        : 'consistent',
  };
}

/** Preserve the unfiltered read model. Page only after validation across all current and historical owners. */
export function queryWork(options: WorkOptions, query: WorkQuery = {}) {
  if (
    !plain(query as unknown) ||
    Object.keys(query).some(
      (key) =>
        ![
          'limit',
          'cursor',
          'capabilityId',
          'itemId',
          'status',
          'workType',
          'archive',
          'orientation',
        ].includes(key),
    )
  )
    throw new Refused('unsupported work query');
  const { limit = 50, archive = 'all', cursor, capabilityId, itemId, status, workType } = query;
  if (!Number.isInteger(limit) || limit < 1 || limit > 200)
    throw new Refused('work limit must be an integer from 1 to 200');
  if (
    !['all', 'current', 'archived'].includes(archive) ||
    (workType !== undefined && ![...types, 'legacy'].includes(workType))
  )
    throw new Refused('unsupported workType or archive filter');
  if (capabilityId !== undefined) identity(capabilityId, 'capabilityId');
  if (status !== undefined) text(status, 'status');
  if (options.projectId !== undefined || options.authorityId !== undefined) {
    identity(options.projectId, 'projectId');
    identity(options.authorityId, 'authorityId');
  }
  const namespace = options.projectId
    ? { projectId: options.projectId, authorityId: options.authorityId }
    : { localOnly: true };
  const edges: WorkViews = new Map();
  const report = readWorkSources(options, edges);
  const { issues, state } = report;
  const coverage =
    ['ready', 'empty'].includes(state) || (state === 'migration-needed' && report.registry)
      ? 'complete'
      : 'incomplete';
  const base = { namespace, coverage, state, issues };
  if (coverage === 'incomplete')
    return { ...base, items: [], total: null, nextCursor: undefined, orientation: undefined };
  const orientation =
    query.orientation === undefined
      ? undefined
      : compareOrientation(report.target, query.orientation, report.items);
  if (orientation && orientation.state !== 'consistent')
    issues.push(
      'orientation ' +
        orientation.state +
        ': ' +
        orientation.source +
        '; configured sources govern',
    );
  const selected = itemId === undefined ? undefined : selectIdentity(report, itemId, capabilityId);

  const filtered = report.items
    .filter((entry) => {
      const { item } = entry;
      const kind = types.includes(String(item.workType)) ? item.workType : 'legacy';
      return (
        (itemId === undefined || selected === entry) &&
        (!workType || kind === workType) &&
        (!capabilityId || capabilityId === entry.capabilityId) &&
        (!status || status === item.status) &&
        (archive === 'all' || archived(options, entry) === (archive === 'archived'))
      );
    })
    .sort((a, b) => order(a.capabilityId, b.capabilityId) || order(a.item.id, b.item.id));
  const associations = filtered.some(
    ({ item, links }) =>
      item.associationReview ||
      item.associations ||
      links?.length ||
      item.story ||
      item.externalStory ||
      item.externalIssues ||
      item.tombstones ||
      options.associationFields?.length,
  )
    ? projectAssociations({
        root: report.target,
        scope: options.associationScope,
        sourceRoot: options.sourceRoot,
      })
    : undefined;
  if (associations) {
    const local = associations.context.work;
    if (
      local.registryFile !== report.registryFile ||
      (local.backend ?? 'legacy-json') !== (options.backend ?? 'legacy-json') ||
      ['projectId', 'authorityId', 'owners', 'roots'].some(
        (key) =>
          !isDeepStrictEqual(local[key as keyof WorkOptions], options[key as keyof WorkOptions]),
      )
    )
      throw new Refused(
        'association work scope differs from selected native registry or namespace',
      );
  }
  const projection = associations?.report;
  const revision = digest(
    JSON.stringify([
      namespace,
      projection?.digest,
      report.sources,
      options.roots,
      options.archiveRoot,
      capabilityId,
      itemId,
      status,
      workType,
      archive,
      orientation,
    ]),
  );
  let offset = 0;
  if (cursor !== undefined) {
    if (typeof cursor !== 'string' || !/^\d+\.[a-f0-9]{64}$/.test(cursor))
      throw new Refused('invalid work cursor');
    offset = Number(cursor.split('.')[0]);
    if (offset >= filtered.length || cursor !== offset + '.' + digest(revision + offset))
      throw new Refused('stale work cursor; restart discovery');
  }
  const items = filtered.slice(offset, offset + limit).map((entry) => {
    const { item, sourceFile } = entry;
    const locate = (ref: string) => ownerReference(report.target, sourceFile, ref);
    const promoted =
      item.workType === 'task' &&
      typeof item.sourceIdea === 'string' &&
      item.history?.some(
        (event) => plain(event) && plain(event.changes) && event.changes.workType === 'task',
      );
    return {
      ...entry,
      archived: archived(options, entry),
      assessment: assessWork(report.target, entry.capabilityId, item),
      sourceSha256: report.sources.find((s) => s.path === sourceFile)?.sha256,
      edges: {
        ...edges.get(entry)!,
        ...(promoted ? { promotedFrom: locate(item.sourceIdea as string) } : {}),
        ...(item.sourceContext ? { discoveredDuring: item.sourceContext } : {}),
        implementedThrough: [
          locate(item.record),
          ...(typeof item.packetFile === 'string' ? [item.packetFile] : []),
          ...(typeof item.tracker === 'string' ? [locate(item.tracker)] : []),
        ],
        ...(projection
          ? {
              externallyTrackedBy: {
                coverage: projection.coverage,
                ...(!item.associationReview && !archived(options, entry) && entry.links?.length
                  ? { links: entry.links }
                  : {}),
                associations:
                  projection.items?.filter(
                    (row) => row.owner === entry.capabilityId && row.workId === item.id,
                  ) ?? null,
                historical: projection.historical.filter(
                  (row) => row.owner === entry.capabilityId && row.workId === item.id,
                ),
                remoteFreshness: projection.remoteFreshness,
              },
            }
          : {}),
      },
    };
  });
  const next = offset + items.length;
  return {
    ...base,
    orientation,
    items,
    total: filtered.length,
    ...(next < filtered.length ? { nextCursor: next + '.' + digest(revision + next) } : {}),
  };
}
