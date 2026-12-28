import { digest, fileBytes, relativeName, Refused } from '../filesystem/filesystem.service.js';
import { authorizeEffect, readLedger, saveOperation } from '../effects/issue-ledger.service.js';
import { readIssues, validatePage } from './issue-read.service.js';
import { hashValue, label } from './issue-host.service.js';
import { requireKeys } from './association-identity.service.js';
import { projectAssociations } from './association-projection.service.js';
import { planAssociation } from './associations.service.js';
import { applyWorkPlan } from '../work/application.service.js';
import { address, marker, routes } from './issue-export-policy.service.js';
import type {
  IssueExportHost,
  IssueExportSelection,
  IssueRecord,
  IssueWriter,
  ExportReceipt,
  IssueCandidate,
  IssueProof,
  RecoveryObservation,
  IssueExportOperation,
} from './issue-export.types.js';

export async function bounded<T>(execute: (signal: AbortSignal) => Promise<T>, deadline: number) {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    if (deadline <= Date.now()) throw new Refused('expired issue operation');
    const result = await Promise.race([
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(Error());
        }, deadline - Date.now());
      }),
      execute(controller.signal),
    ]);
    if (Date.now() > deadline || Buffer.byteLength(JSON.stringify(result)) > 65536) throw Error();
    return structuredClone(result);
  } finally {
    clearTimeout(timer);
  }
}

function candidateIdentity(candidate: IssueCandidate, writer: IssueWriter) {
  label(candidate.objectId);
  if (
    typeof candidate.id !== 'string' ||
    !/^[1-9]\d*$/.test(candidate.id) ||
    candidate.url !== 'https://github.com/' + writer.project + '/issues/' + candidate.id
  )
    throw new Refused('candidate identity or project not verified');
}
function validateProof(
  op: IssueRecord,
  writer: IssueWriter,
  proof: IssueProof,
  verifier: string,
): ExportReceipt {
  requireKeys(proof, [
    'id',
    'url',
    'objectId',
    'schemaVersion',
    'operation',
    'repositoryId',
    'instance',
    'project',
    'audience',
    'type',
    'actor',
    'createdAt',
    'payload',
    'revision',
    'eventId',
    'claim',
    'verifier',
    'observedAt',
  ]);
  candidateIdentity(proof, writer);
  const claim = op.claim!;
  for (const id of [proof.eventId, proof.revision, proof.verifier]) label(id);
  for (const date of [proof.createdAt, proof.observedAt]) {
    if (
      typeof date !== 'string' ||
      !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString() !== date ||
      Date.parse(date) > Date.now()
    )
      throw new Refused('invalid issue event time');
  }
  if (
    proof.schemaVersion !== 1 ||
    proof.operation !== op.operation ||
    proof.repositoryId !== writer.repositoryId ||
    proof.instance !== writer.instance ||
    proof.project !== writer.project ||
    proof.audience !== writer.audience ||
    proof.type !== 'issue' ||
    proof.actor !== writer.principal ||
    proof.verifier !== verifier ||
    proof.claim !== claim.id ||
    proof.createdAt < claim.time ||
    proof.createdAt >= claim.grant.expiresAt ||
    proof.observedAt < proof.createdAt ||
    hashValue(proof.payload) !== op.prepared?.payloadDigest
  )
    throw new Refused('issue event does not corroborate the authorized submission');
  return {
    operation: op.operation,
    repositoryId: writer.repositoryId,
    id: proof.id,
    objectId: proof.objectId,
    url: proof.url,
    actor: proof.actor,
    createdAt: proof.createdAt,
    grant: hashValue(claim.grant),
    payloadDigest: op.prepared.payloadDigest,
    revision: proof.revision,
    eventId: proof.eventId,
    verifier: proof.verifier,
    observedAt: proof.observedAt,
    proofDigest: hashValue(proof),
  };
}

export async function verifyCandidate(
  input: IssueExportSelection,
  op: IssueRecord,
  host: IssueExportHost,
  candidate: IssueCandidate,
) {
  requireKeys(candidate, ['id', 'objectId', 'url']);
  const ledger = readLedger(input.root, host);
  const { writer } = ledger;
  candidateIdentity(candidate, writer);
  const grant = authorizeEffect(
    host,
    'verify',
    op.operation,
    hashValue({ claim: op.claim, candidate, writer }),
  );
  const route = routes(input, host, writer);
  if (
    !route.verify ||
    route.signature !== op.prepared?.routes ||
    route.policyDigest !== op.prepared.policyDigest
  )
    throw new Refused('verification route changed');
  const deadline = Math.min(Date.now() + 5000, Date.parse(grant.expiresAt));
  const proof = await bounded(
    (signal) =>
      host.verify(
        {
          schemaVersion: 1,
          binding: route.verify!.binding,
          operation: op.operation,
          grantId: grant.id,
          claim: op.claim!.id,
          repositoryId: writer.repositoryId,
          instance: writer.instance,
          project: writer.project,
          principal: route.verify!.principal,
          audience: writer.audience,
          deadline,
          candidate: structuredClone(candidate),
        },
        signal,
      ),
    deadline,
  );
  if (
    proof.id !== candidate.id ||
    proof.objectId !== candidate.objectId ||
    proof.url !== candidate.url ||
    routes(input, host, writer).signature !== route.signature ||
    hashValue(readLedger(input.root, host)) !== hashValue(ledger)
  )
    throw new Refused('candidate or writer changed');
  return validateProof(op, writer, proof, route.verify.principal);
}

export function confirm(
  root: string,
  host: IssueExportHost,
  op: IssueRecord,
  receipt: ExportReceipt,
) {
  const ledger = readLedger(root, host);
  if (
    !ledger.operations.some((row) => hashValue(row) === hashValue(op)) ||
    ledger.operations.some(
      (row) =>
        row.receipt &&
        (row.receipt.eventId === receipt.eventId || row.receipt.objectId === receipt.objectId),
    )
  )
    throw new Refused('receipt conflict or changed operation');
  const result: IssueRecord = { ...op, state: 'confirmed', receipt };
  saveOperation(host, ledger, result);
  return result;
}

export function linkReceipt(
  input: IssueExportSelection,
  op: IssueRecord,
  host: IssueExportHost,
  reviewedLocal?: string,
) {
  const { root, sourceRoot, scope, workId, owner } = input;
  const ledger = readLedger(root, host);
  if (!op.receipt || !ledger.operations.some((row) => hashValue(row) === hashValue(op)))
    throw new Refused('verify receipt first');
  const { report, native } = projectAssociations({ root, scope, sourceRoot });
  const existing = report.items?.some(
    (row) =>
      row.workId === workId &&
      row.owner === owner &&
      row.url === op.receipt!.url &&
      row.role === 'tracking',
  );
  const target = native.items.find(
    (entry) => entry.item.id === workId && entry.capabilityId === owner,
  );
  if (
    report.coverage !== 'complete' ||
    !target ||
    target.item.workType !== input.workflow ||
    target.item.archive ||
    target.item.historicalReadOnly ||
    report.historical.some((row) => row.url === op.receipt!.url && !existing)
  )
    throw new Refused('review changed or historical targets before linking');
  if (op.state === 'linked') {
    if (!existing) throw new Refused('previous link changed; review manually');
    return op;
  }
  if (!existing) {
    if (routes(input, host, ledger.writer).policyDigest !== op.prepared?.policyDigest)
      throw new Refused('reconcile changed issue policy before linking');
    if (
      reviewedLocal !== undefined
        ? reviewedLocal !== report.digest
        : hashValue(target) !== op.prepared?.nativeDigest
    )
      throw new Refused('local issue owner changed; re-preview the receipt link only');
    const grant = authorizeEffect(
      host,
      'link',
      op.operation,
      hashValue({ receipt: op.receipt, owner, workId, local: report.digest }),
    );
    const plan = planAssociation({
      root,
      scope,
      sourceRoot,
      owner,
      workId,
      operation: 'link',
      reference: op.receipt.url,
      source: 'host:' + grant.id,
      reason: 'Link independently verified issue receipt',
      at: report.digest,
      disclosure: { approved: true, source: 'host:' + grant.id },
    });
    if (
      routes(input, host, ledger.writer).policyDigest !== op.prepared?.policyDigest ||
      Date.parse(grant.expiresAt) <= Date.now() ||
      hashValue(readLedger(root, host)) !== hashValue(ledger)
    )
      throw new Refused('link authority expired');
    applyWorkPlan(plan);
  }
  const linked: IssueRecord = { ...op, state: 'linked' };
  saveOperation(host, ledger, linked);
  return linked;
}

export async function recoveryProof(
  options: IssueExportOperation,
  op: IssueRecord,
  host: IssueExportHost,
) {
  const input = address(options, op);
  const ledger = readLedger(input.root, host);
  const { writer } = ledger;
  const mark = marker(op.operation);
  let evidence: RecoveryObservation | undefined;
  let values;
  if (options.evidence) {
    requireKeys(options.evidence, ['source', 'sha256']);
    const bytes = fileBytes(input.root, relativeName(options.evidence.source));
    if (!bytes || bytes.length > 1024 * 1024 || digest(bytes) !== options.evidence.sha256)
      throw new Refused('missing or stale recovery evidence');
    const supplied: RecoveryObservation = JSON.parse(bytes.toString('utf8'));
    requireKeys(supplied, ['inventory', 'proof']);
    const page = supplied.inventory;
    validatePage(page, writer.project, writer.instance, writer.audience);
    if (
      !Buffer.from(bytes.toString('utf8')).equals(bytes) ||
      !page.complete ||
      page.next !== null ||
      page.repositoryId !== writer.repositoryId ||
      Date.parse(page.observedAt) < Date.parse(supplied.proof.createdAt) ||
      new Set(page.items.map((item) => item.objectId)).size !== page.items.length ||
      new Set(page.items.map((item) => item.id)).size !== page.items.length ||
      host.corroborate?.(structuredClone(supplied), options.evidence.sha256) !== true
    )
      throw new Refused('independent corroboration required');
    evidence = supplied;
    values = evidence.inventory.items;
  } else if (options.verify === true && input.mode === 'delegated') {
    const { root, scope, sourceRoot, workflow, destination, audience } = input;
    const inventory = await readIssues(
      { root, scope, sourceRoot, workflow, destination, audience, direction: 'inbound', all: true },
      host,
    );
    if (
      !inventory.pages ||
      inventory.issues.length ||
      inventory.repositoryId !== writer.repositoryId
    )
      throw new Refused('incomplete recovery evidence');
    values = [...inventory.rows.values()];
  } else throw new Refused('explicit recovery evidence required');
  const hits = values.filter((row) => row.type === 'issue' && row.body?.includes(op.operation));
  if (hits.length !== 1) throw new Refused('missing or multiple marker candidates');
  const hit = hits[0];
  if (
    !hit.body?.endsWith(mark) ||
    hit.title !== op.prepared!.payload.title ||
    hit.body !== op.prepared!.payload.body
  )
    throw new Refused('rewritten issue fields');
  const candidate = { id: hit.id, url: hit.url, objectId: hit.objectId };
  const receipt = evidence
    ? validateProof(op, writer, evidence.proof, evidence.proof.verifier)
    : await verifyCandidate(input, op, host, candidate);
  if (
    receipt.id !== hit.id ||
    receipt.url !== hit.url ||
    receipt.objectId !== hit.objectId ||
    receipt.revision !== hit.revision
  )
    throw new Refused('recovery evidence conflict');
  return receipt;
}
