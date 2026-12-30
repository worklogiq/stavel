import { randomUUID } from 'node:crypto';
import { Refused } from '../filesystem/filesystem.service.js';
import { authorizeEffect, readLedger, saveOperation } from '../effects/issue-ledger.service.js';
import { inspectAssociations } from './association-projection.service.js';
import { hashValue } from './issue-host.service.js';
import { address, marked, preconditions, routes } from './issue-export-policy.service.js';
import { bounded, confirm, verifyCandidate } from './issue-recovery.service.js';
import type {
  IssueRecord,
  IssueExportHost,
  IssueExportOperation,
  IssueExportBatch,
  ExportReceipt,
} from './issue-export.types.js';

export function selectRecord(options: IssueExportOperation, host: IssueExportHost) {
  const ledger = readLedger(options.root, host);
  const op = ledger.operations.find((row) => row.operation === options.operation);
  if (!op) throw new Refused('unknown issue reservation');
  address(options, op);
  return { op, ledger };
}
export function batchDigest(operations: IssueRecord[]) {
  const selected = operations.map((op) => op.prepared?.digest);
  if (!selected.length || selected.some((value) => !value))
    throw new Refused('prepare all selected issue operations');
  return selected.length === 1 ? selected[0]! : hashValue(selected);
}
export async function prepareRecord(options: IssueExportOperation, host: IssueExportHost) {
  const { op, ledger } = selectRecord(options, host);
  if (op.claim) throw new Refused('dispatch already claimed; inspect receipt or recover');
  const input = address(options, op);
  const check = await preconditions(input, host);
  if (check.sourceDigest !== op.sourceDigest || check.key !== op.key)
    throw new Refused('reservation inputs changed; review again');
  const { projection, row } = preparedProjection(input, op, ledger, check);
  authorizeEffect(host, 'prepare', op.operation, projection.digest);
  if (!op.prepared) saveOperation(host, ledger, row);
  else if (
    hashValue(op) !== hashValue(row) ||
    hashValue(readLedger(input.root, host)) !== hashValue(ledger)
  )
    throw new Refused('prepared operation changed');
  return { row, projection };
}
function preparedProjection(
  input: ReturnType<typeof address>,
  op: IssueRecord,
  ledger: ReturnType<typeof readLedger>,
  check: Awaited<ReturnType<typeof preconditions>>,
) {
  const payload = marked(input, op.operation);
  const projection = {
    operation: op.operation,
    history: hashValue(op.retired),
    nativeDigest: check.nativeDigest,
    writer: ledger.writer.writerId,
    project: ledger.writer.project,
    instance: ledger.writer.instance,
    repositoryId: ledger.writer.repositoryId,
    principal: ledger.writer.principal,
    audience: ledger.writer.audience,
    workId: op.target.workId,
    owner: op.target.owner,
    source: input.source,
    mode: input.mode,
    workflow: input.workflow,
    destination: input.destination,
    create: check.route.create?.binding,
    verify: check.route.verify?.binding,
    version: check.route.create?.version,
    payload,
    payloadDigest: hashValue(payload),
    policyDigest: check.route.policyDigest,
    routes: check.route.signature,
    sourceDigest: op.sourceDigest,
  };
  const digest = hashValue(projection);
  const row: IssueRecord = {
    ...op,
    state: 'prepared',
    prepared: {
      digest,
      payload,
      payloadDigest: projection.payloadDigest,
      policyDigest: projection.policyDigest,
      routes: projection.routes,
      nativeDigest: check.nativeDigest,
    },
  };
  return { row, projection: { ...projection, digest } };
}

/** The host sees no create-capable call until a durable claim has been read back. */
export async function send(
  options: IssueExportBatch,
  op: IssueRecord,
  host: IssueExportHost,
  prior: ExportReceipt[],
) {
  const input = address(options, op);
  const check = await preconditions(input, host, prior);
  const ledger = readLedger(input.root, host);
  if (
    !op.prepared ||
    op.state !== 'prepared' ||
    hashValue(preparedProjection(input, op, ledger, check).row) !== hashValue(op) ||
    check.sourceDigest !== op.sourceDigest ||
    check.route.signature !== op.prepared.routes ||
    check.route.policyDigest !== op.prepared.policyDigest ||
    !ledger.operations.some((row) => hashValue(row) === hashValue(op))
  )
    throw new Refused('prepared issue operation drift');
  const grant = authorizeEffect(
    host,
    input.mode === 'manual' ? 'manual' : 'send',
    op.operation,
    op.prepared.digest,
  );
  if (ledger.operations.some((row) => row.claim?.grant.id === grant.id))
    throw new Refused('dispatch authorization already consumed');
  const claim = { id: randomUUID(), time: new Date().toISOString(), grant };
  const claimed: IssueRecord = { ...op, claim, state: 'claimed' };
  const { root, scope, sourceRoot } = input;
  if (
    inspectAssociations({ root, scope, sourceRoot }).digest !== check.localDigest ||
    hashValue(routes(input, host, ledger.writer)) !== hashValue(check.route) ||
    Date.parse(grant.expiresAt) <= Date.now()
  )
    throw new Refused('stale permission or inputs');
  const durable = saveOperation(host, ledger, claimed);
  if (input.mode === 'manual') return claimed;
  const { writer } = ledger;
  if (
    hashValue(routes(input, host, writer)) !== hashValue(check.route) ||
    hashValue(readLedger(input.root, host)) !== hashValue(durable) ||
    inspectAssociations({ root, scope, sourceRoot }).digest !== check.localDigest
  )
    throw new Refused('permission changed after claim');
  const deadline = Math.min(Date.now() + 5000, Date.parse(grant.expiresAt));
  const candidate = await bounded(
    (signal) =>
      host.create(
        {
          schemaVersion: 1,
          operation: op.operation,
          claim: claim.id,
          grantId: grant.id,
          binding: check.route.create!.binding,
          repositoryId: writer.repositoryId,
          instance: writer.instance,
          project: writer.project,
          principal: writer.principal,
          audience: writer.audience,
          deadline,
          payload: structuredClone(op.prepared!.payload),
        },
        signal,
      ),
    deadline,
  );
  const receipt = await verifyCandidate(input, claimed, host, candidate);
  return confirm(root, host, claimed, receipt);
}
