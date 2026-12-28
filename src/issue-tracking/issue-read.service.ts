import { Refused, fileBytes, digest, relativeName } from '../filesystem/filesystem.service.js';
import { normalizeReference, requireKeys } from './association-identity.service.js';
import { selection, qualify, authorizeRead, label, hashValue } from './issue-host.service.js';
import type {
  IssuePage,
  IssueObject,
  IssueReadHost,
  IssueRequest,
  IssueRoute,
  IssueSelection,
} from './issue-exchange.types.js';

const maxBytes = 1024 * 1024,
  maxItems = 100,
  maxPages = 32;
const reject = (): never => {
  throw new Refused('invalid or misdirected issue evidence');
};
export const selectKeys = [
  'root',
  'scope',
  'sourceRoot',
  'audience',
  'workflow',
  'destination',
  'direction',
  'all',
  'external',
  'includeClosed',
  'manual',
];

export function validatePage(
  page: IssuePage,
  project: string,
  instance: string,
  audience: string,
  route?: IssueRoute,
) {
  requireKeys(page, [
    'schemaVersion',
    'repositoryId',
    'project',
    'instance',
    'principal',
    'audience',
    'observedAt',
    'revision',
    'complete',
    'next',
    'items',
  ]);
  if (
    page.schemaVersion !== 1 ||
    page.project !== project ||
    page.instance !== instance ||
    page.audience !== audience ||
    (route && (page.repositoryId !== route.repositoryId || page.principal !== route.principal)) ||
    typeof page.complete !== 'boolean' ||
    !Array.isArray(page.items) ||
    page.items.length > maxItems ||
    Buffer.byteLength(JSON.stringify(page)) > maxBytes
  )
    reject();
  for (const id of [page.revision, page.principal, page.repositoryId]) label(id);
  if (
    typeof page.observedAt !== 'string' ||
    !Number.isFinite(Date.parse(page.observedAt)) ||
    Date.parse(page.observedAt) > Date.now() ||
    new Date(page.observedAt).toISOString() !== page.observedAt.replace(/(?<!\.\d{3})Z$/, '.000Z')
  )
    reject();
  if (
    page.next !== null &&
    (typeof page.next !== 'string' || !/^[a-zA-Z0-9=_-]{1,512}$/.test(page.next))
  )
    reject();
  for (const item of page.items) {
    requireKeys(item, [
      'type',
      'id',
      'objectId',
      'url',
      'revision',
      'state',
      'title',
      'body',
      'labels',
      'component',
    ]);
    if (
      (item.type !== 'issue' && item.type !== 'pull-request') ||
      typeof item.id !== 'string' ||
      !/^[1-9]\d*$/.test(item.id) ||
      (item.state !== 'open' && item.state !== 'closed') ||
      typeof item.title !== 'string' ||
      !item.title.trim() ||
      item.title.length > 1024 ||
      (item.body !== undefined && (typeof item.body !== 'string' || item.body.length > 65536)) ||
      (item.labels !== undefined &&
        (!Array.isArray(item.labels) ||
          item.labels.length > 100 ||
          item.labels.some((x) => typeof x !== 'string' || x.length > 128))) ||
      (item.component !== undefined &&
        (typeof item.component !== 'string' || item.component.length > 128))
    )
      reject();
    label(item.revision);
    label(item.objectId);
    const expected =
      'https://' +
      instance +
      '/' +
      project +
      '/' +
      (item.type === 'issue' ? 'issues' : 'pull') +
      '/' +
      item.id;
    if (typeof item.url !== 'string' || item.url.toLowerCase() !== expected.toLowerCase()) reject();
  }
}

async function call(host: IssueReadHost, request: IssueRequest): Promise<IssuePage> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      new Promise<never>((_, fail) => {
        timer = setTimeout(
          () => {
            controller.abort();
            fail(Error());
          },
          Math.max(1, request.deadline - Date.now()),
        );
      }),
      host
        .read(structuredClone(request), controller.signal)
        .then((response) => structuredClone(response)),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export async function readIssues(options: IssueSelection, host?: IssueReadHost) {
  requireKeys(options, selectKeys);
  if (
    (options.direction !== 'inbound' && options.direction !== 'outbound') ||
    typeof options.destination !== 'string' ||
    (options.includeClosed !== undefined && typeof options.includeClosed !== 'boolean') ||
    (options.all !== undefined && options.all !== true) ||
    (options.all === true) === (options.external !== undefined) ||
    (options.external !== undefined &&
      (!Array.isArray(options.external) ||
        !options.external.length ||
        options.external.length > maxPages))
  )
    throw new Refused('select an explicit issue direction, destination and list or all');
  const selected = selection(options);
  const { context, state, dest, policyDigest } = selected;
  const rows = new Map<string, IssueObject>(),
    objects = new Map<string, string>(),
    seen = new Set<string>();
  const inputs: Record<string, string> = {};
  const issues: string[] = [];
  let route: IssueRoute | undefined,
    pages = 0,
    continuation: string | undefined,
    stamp: string | undefined,
    repositoryId: string | undefined,
    selectedIds: string[] = [];
  const finish = () => ({
    selected,
    rows,
    issues,
    route,
    pages,
    inputs,
    continuation,
    repositoryId,
    stamp,
    selectedIds,
  });
  if (state !== 'selected' || !dest) {
    issues.push(state);
    return finish();
  }
  if (dest.provider !== 'github' || dest.instance !== 'github.com') {
    issues.push('unsupported destination schema');
    return finish();
  }
  selectedIds = (options.external ?? []).map((raw) => {
    if (typeof raw !== 'string') reject();
    const locator = normalizeReference(
      /^[1-9]\d*$/.test(raw) ? '#' + raw : raw.replace(/^github:/, ''),
      [dest.project],
    );
    if (locator.project !== dest.project.toLowerCase()) reject();
    return locator.id;
  });
  if (new Set(selectedIds).size !== selectedIds.length)
    throw new Refused('duplicate selected issue');
  const capability = options.all ? 'issue.list' : 'issue.read';
  const deadline = Date.now() + 30000;
  let manualPage: IssuePage | undefined;
  if (options.manual !== undefined) {
    requireKeys(options.manual, ['source', 'sha256']);
    const name = relativeName(options.manual.source);
    if (!name.endsWith('.json') || /^(\.stavel|\.verification)\//i.test(name))
      throw new Refused('select reviewed local JSON evidence');
    const bytes = fileBytes(context.root, name);
    if (
      !bytes ||
      bytes.length > maxBytes ||
      digest(bytes) !== options.manual.sha256 ||
      !Buffer.from(bytes.toString('utf8')).equals(bytes)
    )
      throw new Refused('manual issue evidence missing or stale');
    inputs[name] = options.manual.sha256;
    try {
      manualPage = JSON.parse(bytes.toString('utf8'));
    } catch {
      throw new Refused('malformed manual issue evidence');
    }
  } else {
    try {
      route = qualify(context.root, dest, capability, options.audience, host);
    } catch (error) {
      issues.push(error instanceof Refused ? error.message : 'host unavailable');
      return finish();
    }
  }
  const requests = options.all || options.manual ? [undefined] : selectedIds;
  try {
    for (const id of requests) {
      let cursor: string | undefined;
      do {
        if (pages >= maxPages || Date.now() >= deadline)
          throw new Refused('delegated read limit reached');
        let page: IssuePage;
        if (options.manual) page = manualPage!;
        else {
          if (selection(options).policyDigest !== policyDigest) reject();
          const request: Omit<IssueRequest, 'decision'> = {
            schemaVersion: 1 as const,
            deadline: Math.min(deadline, Date.now() + 5000),
            maxBytes,
            maxItems,
            capability,
            binding: route!.binding,
            project: dest.project,
            instance: dest.instance,
            repositoryId: route!.repositoryId,
            principal: route!.principal,
            audience: options.audience,
            states: ['open', 'closed'] as ['open', 'closed'],
            ...(cursor ? { cursor } : {}),
            ...(id ? { id } : {}),
          };
          const decision = hashValue({ policyDigest, request, route });
          authorizeRead(host!, options, dest, route!, capability, decision);
          if (selection(options).policyDigest !== policyDigest) reject();
          page = await call(host!, { ...request, decision });
          if (selection(options).policyDigest !== policyDigest) reject();
          if (
            Date.now() > request.deadline ||
            hashValue(qualify(context.root, dest, capability, options.audience, host)) !==
              hashValue(route)
          )
            reject();
        }
        validatePage(page, dest.project, dest.instance, options.audience, route);
        const identity = hashValue([
          page.repositoryId,
          page.revision,
          page.principal,
          page.audience,
        ]);
        if (
          (stamp && stamp !== identity) ||
          (id && (page.items.length !== 1 || page.items[0].id !== id || page.next))
        )
          reject();
        stamp = identity;
        repositoryId = page.repositoryId;
        pages++;
        for (const item of page.items) {
          if (selectedIds.length && !selectedIds.includes(item.id)) continue;
          const prior = rows.get(item.id);
          if (
            (prior && hashValue(prior) !== hashValue(item)) ||
            (objects.has(item.objectId) && objects.get(item.objectId) !== item.id)
          )
            reject();
          rows.set(item.id, item);
          objects.set(item.objectId, item.id);
        }
        if (page.next) continuation = hashValue(page.next);
        else continuation = undefined;
        if (!page.complete || (page.next && (seen.has(page.next) || options.manual)))
          throw new Refused('incomplete or repeated page');
        cursor = page.next ?? undefined;
        if (cursor) seen.add(cursor);
      } while (cursor);
    }
    if (selectedIds.some((id) => !rows.has(id))) issues.push('selected issue unavailable');
  } catch (error) {
    issues.push(
      error instanceof Refused && error.message === 'trusted host denied requested effect'
        ? 'read denied'
        : 'incomplete or invalid delegated read; rescan required',
    );
  }
  return finish();
}
