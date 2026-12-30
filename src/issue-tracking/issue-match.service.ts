import { Refused } from '../filesystem/filesystem.service.js';
import { archived } from '../work/query.service.js';
import { plain } from '../work/work.schema.js';
import { normalizeReference } from './association-identity.service.js';
import { projectAssociations } from './association-projection.service.js';
import { hashValue } from './issue-host.service.js';
import { readIssues } from './issue-read.service.js';
import type {
  IssueComparison,
  IssueReadHost,
  IssueObject,
  IssueSelection,
  IssueMatch,
  IssueRow,
} from './issue-exchange.types.js';

const tokens = (text: string) =>
  new Set(
    text
      .normalize('NFKC')
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? [],
  );
function overlap(a: string, b: string) {
  const left = tokens(a),
    right = tokens(b);
  const count = [...left].filter((word) => right.has(word)).length;
  return count > 0 && count === left.size && count === right.size
    ? 'same title'
    : count > 1 && count >= Math.max(left.size, right.size) * 0.6
      ? 'similar title'
      : undefined;
}

export async function matchIssues(options: IssueSelection, host?: IssueReadHost) {
  const source = await readIssues(options, host);
  const { root, sourceRoot, scope } = options;
  const local = projectAssociations({ root, sourceRoot, scope });
  const { report, native, context } = local;
  const { selected, rows: remote, repositoryId } = source;
  if (hashValue(selected.context.resolution.inputs) !== hashValue(context.resolution.inputs))
    source.issues.push('issue policy changed during comparison');
  const { dest } = selected;
  const reason = [...source.issues];
  if (report.coverage !== 'complete') reason.push('local association coverage ' + report.coverage);
  const coverage =
    selected.state === 'disabled'
      ? 'disabled'
      : !source.pages
        ? 'unavailable'
        : reason.length
          ? 'partial'
          : 'complete';
  const rows: IssueRow[] = [];
  const edges = [...(report.items ?? []), ...report.historical];
  const requestId = (item: IssueObject) =>
    'import-' +
    hashValue({
      project: context.work.projectId,
      authority: context.work.authorityId,
      provider: dest?.provider,
      instance: dest?.instance,
      repositoryId,
      type: 'issue',
      objectId: item.objectId,
    });
  const active = new Set(report.items);
  const byId = new Map<string, IssueMatch[]>();
  const ambiguous = new Set<string>();
  for (const issue of remote.values()) {
    if (issue.type === 'pull-request') continue;
    const ref = normalizeReference(issue.url),
      matches: IssueMatch[] = [];
    let marker = false;
    for (const edge of edges) {
      const prior = edge.lastGood;
      const same = edge.key === ref.key || edge.aliases?.some((alias) => alias.key === ref.key);
      const stable = prior?.repositoryId === repositoryId && prior?.objectId === issue.objectId;
      if (!same && !stable) continue;
      if (edge.origin === 'receipt') {
        marker = true;
        continue;
      }
      if (
        !same ||
        (same && prior?.objectId && !stable) ||
        edge.role !== 'tracking' ||
        !active.has(edge)
      )
        ambiguous.add(issue.id);
      const known = native.items.find(
        (w) => w.capabilityId === edge.owner && w.item.id === edge.workId,
      );
      matches.push({
        workId: edge.workId,
        owner: edge.owner,
        archived: !!known && archived(context.work, known),
        status: known?.item.status ?? 'unknown',
        reason: !same
          ? 'stable identity moved'
          : !active.has(edge)
            ? 'historical association'
            : edge.role === 'tracking'
              ? 'tracking association'
              : 'informational link',
      });
    }
    const exact = matches.length > 0;
    for (const entry of native.items) {
      const { item, capabilityId: owner } = entry;
      if (matches.some((m) => m.owner === owner && m.workId === item.id)) continue;
      const prior = plain(item.capture) && item.capture.requestId === requestId(issue);
      const found = prior
        ? 'prior import request'
        : !exact &&
          (overlap(item.title, issue.title) ||
            (issue.component && issue.component === owner ? 'component owner' : undefined) ||
            (plain(item.capture) && item.capture.source === issue.url
              ? 'source reference'
              : undefined));
      if (!found) continue;
      if (prior) ambiguous.add(issue.id);
      matches.push({
        workId: item.id,
        owner,
        archived: archived(context.work, entry),
        status: item.status,
        reason: found,
      });
    }
    if (marker || issue.body?.includes('stavel:operation=')) ambiguous.add(issue.id);
    byId.set(issue.id, matches);
    if (options.direction !== 'inbound') continue;
    const excluded = issue.state === 'closed' && !options.includeClosed;
    const state = excluded
      ? 'excluded'
      : ambiguous.has(issue.id) || (!exact && matches.length > 1)
        ? 'ambiguous'
        : exact
          ? 'associated'
          : matches.length
            ? 'possible-match'
            : 'missing';
    rows.push({
      id: issue.id,
      url: issue.url,
      remoteState: issue.state,
      revision: issue.revision,
      state,
      matches,
      reason: excluded
        ? 'closed issue excluded'
        : marker
          ? 'prior receipt requires review'
          : ambiguous.has(issue.id)
            ? 'identity, history or marker requires review'
            : (matches[0]?.reason ?? 'no local match in selected scope'),
    });
  }
  for (const id of source.selectedIds)
    if (!remote.has(id))
      rows.push({ id, state: 'inaccessible', matches: [], reason: 'exact issue unavailable' });
  if (options.direction === 'outbound') {
    for (const entry of native.items) {
      const { item, capabilityId } = entry;
      if (item.workType !== options.workflow) continue;
      const owned = edges.filter((e) => e.owner === capabilityId && e.workId === item.id);
      const here = owned.filter(
        (e) =>
          e.project === dest?.project.toLowerCase() &&
          e.instance === 'https://' + dest.instance &&
          e.provider === dest.provider,
      );
      const matches = [...byId].flatMap(([id, list]) =>
        list
          .filter((m) => m.owner === capabilityId && m.workId === item.id)
          .map((m) => ({ ...m, workId: id })),
      );
      const excluded =
        archived(context.work, entry) || ['completed', 'cancelled'].includes(item.status);
      const tracked = here.some((e) => active.has(e) && e.role === 'tracking');
      const state = excluded
        ? 'excluded'
        : tracked
          ? 'tracked'
          : here.length || report.receipts.length || coverage !== 'complete' || !options.all
            ? 'unresolved'
            : Array.isArray(item.localOnly) && item.localOnly.includes(options.destination)
              ? 'local-only'
              : matches.length
                ? 'possible-match'
                : 'unlinked';
      rows.push({
        id: item.id,
        state,
        matches,
        reason: excluded ? 'archived or closed local work' : state,
        otherDestinations: [
          ...new Set(owned.filter((e) => !here.includes(e)).map((e) => e.project)),
        ],
      });
    }
  }
  const comparison: IssueComparison = {
    coverage,
    reason,
    rows,
    pages: source.pages,
    continuation: source.continuation,
    manual: !!options.manual,
    route: source.route?.binding,
    repositoryId,
    digest: hashValue({
      options: { ...options, root: context.root },
      coverage,
      reason,
      rows,
      policy: selected.policyDigest,
      route: source.route,
      stamp: source.stamp,
      local: report.digest,
      remote: [...remote.values()],
      pages: source.pages,
      continuation: source.continuation,
    }),
  };
  return { comparison, local, source, requestId };
}
