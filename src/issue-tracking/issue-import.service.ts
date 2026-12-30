import path from 'node:path';
import type { MigrationPlan } from '../framework.types.js';
import { digest, jsonText, fileHash, Refused } from '../filesystem/filesystem.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import { planDigest } from '../planning/plan-digest.service.js';
import { planImportedCapture } from '../idea/planning.service.js';
import { parseMarkdownWork, replaceMarkdownWork } from '../work/markdown-record.service.js';
import { identity, plain } from '../work/work.schema.js';
import { associationPlanAt } from './associations.service.js';
import {
  required,
  requireKeys,
  normalizeReference,
  validateEdges,
} from './association-identity.service.js';
import type { StoredAssociation } from './associations.types.js';
import { hashValue } from './issue-host.service.js';
import type { IssueDecision, IssueImport, IssueObject } from './issue-exchange.types.js';
import type { matchIssues } from './issue-match.service.js';

type Scan = Awaited<ReturnType<typeof matchIssues>>;
type Row = {
  id: string;
  action: string;
  ownerId?: string;
  workId?: string;
  recordPath?: string;
  kind?: string;
  reason: string;
};
const reject = (message: string): never => {
  throw new Refused(message);
};
const checkText = (text: unknown) => {
  required(text);
  if (
    /<!--|-->|<script|\b(?:token|password|authorization|api[_-]?key)\s*[:=]/i.test(text) ||
    /(?:gh[pousr]_|github_pat_|Bearer )[\w.-]+/i.test(text)
  )
    reject('unsafe disclosure or document control in selected excerpt');
};

function decision(d: IssueDecision) {
  const keys = ['action', 'id', 'reason'];
  requireKeys(d, [
    ...keys,
    ...(d.action === 'link'
      ? ['ownerId', 'workId']
      : d.action === 'import'
        ? [
            'ownerId',
            'kind',
            'text',
            'outcome',
            'acceptance',
            'observed',
            'expected',
            'reproduction',
          ]
        : []),
  ]);
  checkText(d.reason);
  if (typeof d.id !== 'string' || !['link', 'import', 'defer', 'exclude'].includes(d.action))
    reject('invalid issue decision');
  if (d.action === 'exclude' || d.action === 'defer') return;
  identity(d.ownerId, 'selected owner');
  if (d.action === 'link') {
    identity(d.workId, 'selected work');
    return;
  }
  if (!['idea', 'task', 'defect'].some((k) => k === d.kind))
    reject('explicit reviewed kind required');
  checkText(d.text);
  if (d.kind === 'task') {
    checkText(d.outcome);
    if (!Array.isArray(d.acceptance) || !d.acceptance.length)
      throw new Refused('review task acceptance');
    d.acceptance.forEach(checkText);
  } else if (d.outcome !== undefined || d.acceptance !== undefined) reject('unexpected task scope');
  if (d.kind === 'defect') {
    for (const v of [d.observed, d.expected]) if (v !== null) checkText(v);
    if (d.reproduction !== undefined) checkText(d.reproduction);
  } else if (['observed', 'expected', 'reproduction'].some((key) => Object.hasOwn(d, key)))
    reject('unexpected defect scope');
}

export function prepareImport(input: IssueImport, scan: Scan, reviewedAt: string) {
  const {
    local: { context, native, report },
    source,
    comparison,
  } = scan;
  if (comparison.coverage !== 'complete' || !source.repositoryId || comparison.digest !== input.at)
    throw new Refused('incomplete or stale comparison; review selected issues again');
  if (
    input.direction !== 'inbound' ||
    !Array.isArray(input.decisions) ||
    !input.decisions.length ||
    input.decisions.length > 100
  )
    reject('select an inbound reviewed batch');
  requireKeys(input.disclosure, ['approved', 'source']);
  checkText(input.source);
  checkText(input.disclosure.source);
  if (input.disclosure.approved !== true) reject('local disclosure review required');
  const { work, root } = context;
  if (!work.projectId || !work.authorityId)
    throw new Refused('select a stable work project and authority before importing');
  const rows: Row[] = [],
    ids = new Set<string>(),
    titles = new Set<string>();
  const files = new Map<string, string>(),
    inputs = { ...report.inputs, ...source.inputs };
  let inventories: MigrationPlan['sourceInventories'];
  let references: MigrationPlan['sourceReferences'];
  const reserve = (name: string, text: string) => {
    if (files.has(name) || fileHash(root, name) !== null) reject('import destination collision');
    files.set(name, text);
  };
  const bind = (name: string, hash: string | null) => {
    if (Object.hasOwn(inputs, name) && inputs[name] !== hash) reject('local review input changed');
    inputs[name] = hash;
  };
  const retained = new Set<string>();
  function applyRecord(
    record: Record<string, unknown>,
    issue: IssueObject,
    d: IssueDecision,
    ownerFile: string,
  ) {
    const ref = normalizeReference(issue.url);
    const data = {
      reference: issue.url,
      availability: issue.state,
      observedAt: reviewedAt,
      revision: issue.revision,
      objectId: issue.objectId,
      repositoryId: source.repositoryId!,
    };
    const pin = path.posix.join(
      path.posix.dirname(ownerFile),
      scan.requestId(issue) + '.issue-evidence.json',
    );
    const content = jsonText(data);
    reserve(pin, content);
    const { reference: _url, ...facts } = data;
    const observation = { ...facts, source: pin, sha256: digest(content) };
    const prior = record.associationReview;
    const edges: StoredAssociation[] = Array.isArray(record.associations)
      ? structuredClone(record.associations)
      : [];
    const existing = edges.find((edge) => edge.key === ref.key);
    if (existing) {
      if (d.action !== 'link' || existing.retired || existing.role !== 'tracking')
        reject('review existing issue edge');
      existing.observation = existing.lastGood = observation;
    } else
      edges.push({
        ...ref,
        schemaVersion: 1,
        primary: false,
        retired: false,
        role: 'tracking',
        aliases: [],
        observation,
        lastGood: observation,
      });
    validateEdges(edges);
    const associationReview = {
      operation: 'link',
      source: input.source,
      reason: d.reason,
      at: report.digest,
      disclosure: input.disclosure,
      key: ref.key,
      adopted: plain(prior) ? prior.adopted : [],
      legacyRows: [],
      provenance: {
        schemaVersion: 1,
        comparison: input.at,
        kind: d.kind ?? record.workType,
        decision: d.action,
        mapping: hashValue(d),
        remote: hashValue(issue),
        revision: issue.revision,
        destination: input.destination,
        audience: input.audience,
        repositoryId: source.repositoryId,
        objectId: issue.objectId,
        source: issue.url,
        route: source.route?.binding ?? 'manual',
        policy: source.selected.policyDigest,
      },
    };
    const changes = { associations: edges, associationReview };
    Object.assign(record, changes);
    if (!Array.isArray(record.history)) throw new Refused('invalid capture history');
    const event = { at: reviewedAt, operation: 'create', changes: structuredClone(changes) };
    if (d.action === 'import') record.history.push(event);
    else {
      const last = record.history.at(-1);
      if (!plain(last) || !plain(last.changes) || !last.changes.associationReview)
        reject('link lacks checked history');
      last.changes = event.changes;
    }
  }
  const merge = (
    name: string,
    content: string,
    id: string,
    issue: IssueObject,
    d: IssueDecision,
  ) => {
    if (name.endsWith('.md')) {
      const parsed = parseMarkdownWork(content, name);
      if (!parsed) {
        reserve(name, content);
        return;
      }
      if (parsed.value.id !== id || files.has(name))
        reject('select one link per existing work item');
      applyRecord(parsed.value, issue, d, name);
      files.set(name, replaceMarkdownWork(content, parsed.value, name));
      return;
    }
    const current = JSON.parse(content);
    const batch = files.has(name) ? JSON.parse(files.get(name)!) : current;
    if (Array.isArray(current.capabilities)) {
      for (const entry of current.capabilities)
        if (!batch.capabilities.some((v: { id: string }) => v.id === entry.id))
          batch.capabilities.push(entry);
    } else if (Array.isArray(current.items)) {
      const record = current.items.find((item: { id: string }) => item.id === id);
      if (!record || retained.has(id)) reject('select one link per existing work item');
      retained.add(id);
      applyRecord(record, issue, d, name);
      const position = batch.items.findIndex((item: { id: string }) => item.id === id);
      if (position === -1) batch.items.push(record);
      else batch.items[position] = record;
    } else throw new Refused('unsupported import destination');
    files.set(name, jsonText(batch));
  };
  for (const d of input.decisions) {
    decision(d);
    const issue = source.rows.get(d.id),
      row = comparison.rows.find((r) => r.id === d.id);
    if (!issue || !row || ids.has(d.id) || issue.type !== 'issue')
      throw new Refused('unknown, duplicate or excluded issue');
    ids.add(d.id);
    if (d.action === 'defer' || d.action === 'exclude') {
      rows.push({ id: d.id, action: d.action, reason: d.reason });
      continue;
    }
    const current = native.items.find(
      (w) => w.item.id === d.workId && w.capabilityId === d.ownerId,
    );
    const kind = d.kind ?? current?.item.workType;
    if (kind !== 'task' && kind !== 'defect' && kind !== 'idea')
      throw new Refused('choose a supported work class');
    const workflow = source.selected.policy[kind];
    if (
      workflow?.enabled !== true ||
      !(
        workflow.destinations?.includes(input.destination) ||
        workflow.provider + ':' + workflow.project === input.destination
      )
    )
      reject('named issue classification is disabled or unbound');
    if (d.action === 'import' && row.state === 'associated') {
      const prior = native.items.find(
        (entry) =>
          entry.item.id === scan.requestId(issue) &&
          entry.item.workType === kind &&
          plain(entry.item.capture) &&
          entry.item.capture.ownerId === d.ownerId &&
          entry.item.capture.source === issue.url,
      );
      if (prior && row.matches.some((m) => m.workId === prior.item.id)) {
        rows.push({
          id: d.id,
          action: 'existing',
          workId: prior.item.id,
          kind,
          ownerId: d.ownerId,
          recordPath: prior.sourceFile,
          reason: 'Already imported; no changes',
        });
        continue;
      }
    }
    if (
      row.state !== 'missing' &&
      !(
        row.state === 'possible-match' &&
        d.action === 'link' &&
        row.matches.some((match) => match.owner === d.ownerId && match.workId === d.workId)
      )
    )
      reject('ambiguous, excluded or previously tracked issue; review existing work');
    if (d.action === 'import') {
      const normalized = issue.title.trim().toLowerCase().normalize('NFKC');
      if (titles.has(normalized)) reject('selected issues have conflicting titles');
      titles.add(normalized);
      const requestId = scan.requestId(issue);
      const planned = planImportedCapture(
        {
          root,
          sourceRoot: input.sourceRoot,
          resolution: context.resolution,
          ownerId: d.ownerId,
          text: d.text,
          source: issue.url,
          now: reviewedAt,
          requestId,
          captureKind: d.kind,
          outcome: d.outcome,
          acceptance: d.acceptance,
          ...(d.kind === 'defect'
            ? {
                defect: {
                  version: 1 as const,
                  observed: d.observed!,
                  expected: d.expected!,
                  ...(d.reproduction ? { reproduction: d.reproduction } : {}),
                },
              }
            : {}),
        },
        requestId.slice(7),
      );
      if (planned.state !== 'preview' || !planned.plan || !planned.id || !planned.recordPath)
        throw new Refused('capture needs owner, setup or reviewed facts');
      for (const [name, hash] of Object.entries(planned.plan.inputs)) bind(name, hash);
      inventories ??= planned.plan.sourceInventories;
      references ??= planned.plan.sourceReferences;
      for (const op of planned.plan.operations) {
        if (!op.content || op.encoding !== 'base64')
          throw new Refused('unsupported capture operation');
        merge(op.path, Buffer.from(op.content, 'base64').toString('utf8'), planned.id, issue, d);
      }
      rows.push({
        id: d.id,
        action: d.action,
        workId: planned.id,
        recordPath: planned.recordPath,
        kind,
        ownerId: d.ownerId,
        reason: d.reason,
      });
    } else {
      if (!current) throw new Refused('select an existing local association target');
      const plan = associationPlanAt(
        {
          root,
          sourceRoot: input.sourceRoot,
          scope: input.scope,
          owner: d.ownerId!,
          workId: d.workId!,
          source: input.source,
          reason: d.reason,
          disclosure: input.disclosure,
          reference: issue.url,
          operation: 'link',
          at: report.digest,
        },
        reviewedAt,
      );
      for (const { path, sha256 } of plan.sources) bind(path, sha256);
      inventories ??= plan.sourceInventories;
      references ??= plan.sourceReferences;
      if (plan.changes.length !== 1) reject('link requires one authoritative existing work change');
      for (const op of plan.changes)
        merge(
          op.path,
          Buffer.from(op.content, op.encoding ?? 'utf8').toString('utf8'),
          d.workId!,
          issue,
          d,
        );
      rows.push({
        id: d.id,
        action: d.action,
        kind,
        workId: d.workId,
        ownerId: d.ownerId,
        recordPath: current.sourceFile,
        reason: d.reason,
      });
    }
  }
  const changes = [...files].map(([path, content]) => ({
    path,
    content,
    reason: 'Persist checked issue import and local association',
  }));
  const plan = mutationPlan({
    root,
    inputs,
    changes,
    alignment: { confirmed: true, instruction: input.source },
    sourceInventories: inventories,
    sourceReferences: references,
  });
  plan.createdAt = reviewedAt;
  plan.decisions.issueImport = {
    version: 1,
    operations: hashValue(plan.operations),
    comparison: input.at,
    decisions: hashValue(input.decisions),
  };
  plan.id = planDigest(plan);
  const preview = {
    digest: plan.id,
    reviewedAt,
    rows,
    paths: plan.operations.map((o) => ({ path: o.path, before: o.beforeHash, after: o.afterHash })),
    omissions: comparison.rows.filter((r) => !ids.has(r.id)).map((row) => row.id),
    journal: '.stavel/journals/' + plan.id + '.json',
  };
  return { preview, plan };
}
