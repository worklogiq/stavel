import fs from 'node:fs';
import path from 'node:path';
import { Refused, targetRoot } from '../filesystem/filesystem.service.js';
import { readLedger, operationKey } from '../effects/issue-ledger.service.js';
import { matchIssues } from './issue-match.service.js';
import { executableHash, hashValue, label, selection } from './issue-host.service.js';
import { required, requireKeys } from './association-identity.service.js';
import type {
  IssueExportHost,
  IssueExportSelection,
  IssueRecord,
  IssueWriter,
  IssuePayload,
  ExportReceipt,
  WriterRoute,
} from './issue-export.types.js';

export function exportTarget(input: IssueExportSelection) {
  const { root, sourceRoot, ...target } = input;
  return target;
}
export function address(
  input: Pick<IssueExportSelection, 'root' | 'scope' | 'sourceRoot'>,
  op: IssueRecord,
) {
  if (op.target.scope !== input.scope) throw new Refused('select the reserved issue scope');
  return { ...op.target, root: targetRoot(input.root), sourceRoot: input.sourceRoot };
}
export const marker = (operation: string) => '<!-- stavel:operation=' + operation + ' -->';
export function validateExport(input: IssueExportSelection) {
  requireKeys(input, [
    'root',
    'sourceRoot',
    'scope',
    'workflow',
    'destination',
    'audience',
    'owner',
    'workId',
    'title',
    'body',
    'source',
    'mode',
    'manual',
  ]);
  for (const id of [input.owner, input.workId, input.destination, input.audience]) label(id);
  if (
    !['delegated', 'manual'].some((mode) => mode === input.mode) ||
    !!input.manual !== (input.mode === 'manual') ||
    /^(?:unknown|unspecified|none|pending)$/i.test(input.audience)
  )
    throw new Refused('select explicit mode, inventory and audience');
  required(input.source);
  for (const line of [input.title, input.body]) {
    if (
      typeof line !== 'string' ||
      !line.trim() ||
      line !== line.trim() ||
      line.length > 12000 ||
      /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(line) ||
      /[<>@\\\x60]|~~~|stavel\s*:|(?:^|\s)(?:\.{0,2}\/|[a-z]:)/im.test(line) ||
      /\b[a-z][a-z0-9+.-]*:(?:\/|[^\s])|www\.|\]\s*[\[(]|\]:|^ {4}/im.test(line) ||
      /\b(?:fix(?:es|ed)?|close[sd]?|resolve[sd]?|duplicate of)\s*:?\s*[\w./-]*#\d+/i.test(line) ||
      /\b(?:password|secret|token|authorization|bearer|api[_ -]?key)\b|github_pat_|gh[pours]_|[a-z0-9_-]{35,}/i.test(
        line,
      )
    )
      throw new Refused('unsafe issue disclosure; supply minimized plain text');
  }
  if (input.title.length > 200 || input.title.includes('\n'))
    throw new Refused('require a single bounded issue title');
}

export function routes(input: IssueExportSelection, host: IssueExportHost, writer: IssueWriter) {
  const { dest, state, policyDigest, context } = selection(input);
  if (
    state !== 'selected' ||
    !dest ||
    dest.provider !== 'github' ||
    dest.instance !== 'github.com' ||
    dest.project !== writer.project ||
    writer.instance !== dest.instance ||
    writer.audience !== input.audience ||
    context.work.projectId !== writer.projectId ||
    context.work.authorityId !== writer.authorityId ||
    writer.root !== context.root
  )
    throw new Refused('unavailable issue writer, policy, destination or audience');
  if (input.mode === 'manual')
    return { policyDigest, signature: hashValue({ mode: 'manual', writer }) };
  if (dest.marker?.storage !== 'body-comment' || dest.marker.format !== 'stavel-v1')
    throw new Refused('unsupported automated marker carrier');
  const candidates = host.routes();
  function routeFor(capability: WriterRoute['capability']) {
    const binding = dest!.bindings?.[capability];
    const candidatesForRoute = candidates.filter(
      (r) => r.binding === binding && r.capability === capability,
    );
    if (!binding || candidatesForRoute.length !== 1)
      throw new Refused('missing or ambiguous operation route');
    const route = structuredClone(candidatesForRoute[0]);
    label(route.principal);
    label(route.version);
    label(route.credentialScope);
    const g = route.guarantees;
    if (
      route.schemaVersion !== 1 ||
      route.instance !== writer.instance ||
      route.project !== writer.project ||
      route.provider !== 'github' ||
      route.repositoryId !== writer.repositoryId ||
      route.audience !== writer.audience ||
      g.bounded !== true ||
      g.isolated !== true ||
      g.noRedirects !== true ||
      g.stableIds !== true ||
      g.rawMarker !== true ||
      (capability === 'issue.create'
        ? route.principal !== writer.principal || g.oneAttempt !== true
        : g.eventEvidence !== true)
    )
      throw new Refused('unqualified issue capabilities');
    const file = fs.realpathSync.native(route.executable),
      relative = path.relative(writer.root, file);
    if (
      file !== route.executable ||
      !(relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) ||
      executableHash(file) !== route.sha256
    )
      throw new Refused('untrusted issue executable');
    return route;
  }
  if (typeof host.verify !== 'function' || typeof host.create !== 'function')
    throw new Refused('missing issue tool');
  const create = routeFor('issue.create'),
    verify = routeFor('issue.verify');
  return { policyDigest, create, verify, signature: hashValue({ create, verify }) };
}

export function marked(input: IssueExportSelection, operation: string): IssuePayload {
  return { title: input.title, body: input.body + '\n\n' + marker(operation) };
}

export async function preconditions(
  input: IssueExportSelection,
  host: IssueExportHost,
  prior: ExportReceipt[] = [],
) {
  validateExport(input);
  const ledger = readLedger(input.root, host);
  const { writer } = ledger;
  const route = routes(input, host, writer);
  const { root, sourceRoot, scope, workflow, destination, audience, manual } = input;
  const scan = await matchIssues(
    {
      root,
      sourceRoot,
      scope,
      workflow,
      destination,
      audience,
      all: true,
      direction: 'outbound',
      manual,
    },
    host,
  );
  if (scan.comparison.coverage !== 'complete' || scan.source.repositoryId !== writer.repositoryId)
    throw new Refused('incomplete duplicate search, access loss or repository identity changed');
  const work = scan.local.native.items.filter((e) => e.item.id === input.workId);
  const row = scan.comparison.rows.find((row) => row.id === input.workId);
  if (
    work.length !== 1 ||
    work[0].capabilityId !== input.owner ||
    work[0].item.workType !== workflow ||
    row?.state !== 'unlinked' ||
    work[0].item.historicalReadOnly ||
    scan.local.report.receipts.length
  )
    throw new Refused('ineligible, ambiguous or previously tracked local work');
  const external = [];
  for (const issue of scan.source.rows.values()) {
    if (issue.type !== 'issue') continue;
    if (
      issue.title.toLowerCase().trim() === input.title.toLowerCase() ||
      (issue.body?.includes('stavel:operation=') &&
        !ledger.operations.some(
          (op) =>
            op.receipt?.objectId === issue.objectId && issue.body?.endsWith(marker(op.operation)),
        ))
    )
      throw new Refused('possible duplicate issue requires review');
    const receipt = prior.find((r) => r.objectId === issue.objectId);
    if (receipt && receipt.revision === issue.revision && receipt.url === issue.url) continue;
    external.push(issue);
  }
  const key = operationKey(writer, input.workId);
  if (ledger.operations.some((op) => op.state === 'claimed' && op.key !== key))
    throw new Refused('reconcile outstanding submission before further dispatch');
  const sourceDigest = hashValue({
    key,
    target: exportTarget(input),
    writer,
    route: route.signature,
    policy: route.policyDigest,
    native: scan.local.report.digest,
    reader: scan.source.route,
    manual: scan.source.inputs,
    external,
  });
  return {
    sourceDigest,
    key,
    writer,
    route,
    nativeDigest: hashValue(work[0]),
    localDigest: scan.local.report.digest,
  };
}
