import { randomUUID } from 'node:crypto';
import { Refused } from '../filesystem/filesystem.service.js';
import { authorizeEffect, readLedger, saveOperation } from '../effects/issue-ledger.service.js';
import { inspectAssociations } from './association-projection.service.js';
import { requireKeys } from './association-identity.service.js';
import { hashValue, selection as issuePolicy } from './issue-host.service.js';
import {
  address,
  exportTarget,
  preconditions,
  validateExport,
} from './issue-export-policy.service.js';
import { selectRecord, batchDigest, prepareRecord, send } from './issue-dispatch.service.js';
import { recoveryProof, confirm, linkReceipt } from './issue-recovery.service.js';
import type {
  IssueExportSelection,
  IssueExportOperation,
  IssueExportBatch,
  IssueExportControl,
  IssueExportHost,
  IssueRecord,
  ExportReceipt,
} from './issue-export.types.js';

const blocked = {
  state: 'unavailable',
  reason: 'Qualified designated writer unavailable. Keep local preparation only.',
  dispatch: false,
} as const;
const disabled = {
  state: 'disabled',
  reason: 'Issue tracking is disabled for this workflow.',
  dispatch: false,
} as const;
function approve(control: IssueExportControl, digest: string) {
  requireKeys(control, ['approved']);
  if (control.approved !== digest)
    throw new Refused('review and approve the exact issue projection independently');
}
function selection(input: IssueExportBatch | IssueExportOperation) {
  requireKeys(input, ['root', 'sourceRoot', 'scope', 'operations', 'operation']);
  if ('operations' in input === 'operation' in input)
    throw new Refused('select one operation or one reviewed batch');
  const ids = 'operations' in input ? input.operations : [input.operation];
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    ids.length > 25 ||
    ids.some((id) => typeof id !== 'string') ||
    new Set(ids).size !== ids.length
  )
    throw new Refused('require bounded distinct operation IDs');
  return ids;
}

export async function previewIssueExport(options: IssueExportSelection, host?: IssueExportHost) {
  const input = structuredClone(options);
  validateExport(input);
  if (issuePolicy(input).state === 'disabled') return disabled;
  if (!host) return blocked;
  try {
    const check = await preconditions(input, host);
    return {
      state: 'preview' as const,
      digest: check.sourceDigest,
      selection: exportTarget(input),
      repositoryId: check.writer.repositoryId,
      actor: check.writer.principal,
      writer: check.writer.writerId,
      create: check.route.create?.binding,
      verify: check.route.verify?.binding,
      dispatch: false,
    };
  } catch {
    return {
      state: 'blocked' as const,
      reason:
        'Review local matches, destination, duplicate coverage, tool qualification and writer custody.',
      dispatch: false,
    };
  }
}

export async function reserveIssueExport(
  options: IssueExportSelection,
  host: IssueExportHost | undefined,
  control: IssueExportControl,
) {
  const input = structuredClone(options);
  if (issuePolicy(input).state === 'disabled') return disabled;
  if (!host) return blocked;
  const check = await preconditions(input, host);
  approve(control, check.sourceDigest);
  const ledger = readLedger(input.root, host);
  const old = ledger.operations.find((op) => op.key === check.key);
  if (old?.claim) throw new Refused('already claimed; recover the operation, never replace it');
  const operation = old?.operation ?? randomUUID();
  authorizeEffect(host, 'reserve', operation, check.sourceDigest);
  const row: IssueRecord = {
    key: check.key,
    operation,
    state: 'reserved',
    sourceDigest: check.sourceDigest,
    writerDigest: hashValue(ledger.writer),
    target: exportTarget(input),
    retired: [...(old?.retired ?? []), ...(old?.prepared ? [old.prepared.digest] : [])],
  };
  if (old?.sourceDigest !== check.sourceDigest) saveOperation(host, ledger, row);
  else if (hashValue(readLedger(input.root, host)) !== hashValue(ledger))
    throw new Refused('reservation changed');
  return { state: 'reserved' as const, operation };
}

export async function prepareIssueExport(
  options: IssueExportOperation | IssueExportBatch,
  host?: IssueExportHost,
) {
  if (!host) return blocked;
  const input = structuredClone(options),
    ids = selection(input);
  const prepared = [];
  for (const operation of ids) prepared.push(await prepareRecord({ ...input, operation }, host));
  return {
    state: 'prepared' as const,
    digest: batchDigest(prepared.map((p) => p.row)),
    rows: prepared.map((p) => p.projection),
  };
}

export async function applyIssueExport(
  options: IssueExportBatch,
  host: IssueExportHost | undefined,
  control: IssueExportControl,
) {
  if (!host) return blocked;
  const input = structuredClone(options);
  const records = selection(input).map(
    (operation) => selectRecord({ ...input, operation }, host).op,
  );
  approve(control, batchDigest(records));
  const rows: Array<{ operation: string; state: string; next: string; id?: string }> = [];
  const prior: ExportReceipt[] = [];
  const verified: IssueRecord[] = [];
  let stop = false;
  for (const op of records) {
    const operation = op.operation;
    if (stop) {
      rows.push({ operation, state: 'unattempted', next: 'revalidate' });
      continue;
    }
    try {
      const result = op.claim ? op : await send(input, op, host, prior);
      if (!result.receipt) {
        rows.push({
          operation,
          state: 'pending',
          next: result.target.mode === 'manual' ? 'manual verification' : 'recover',
        });
        stop = true;
        continue;
      }
      verified.push(result);
      if (!op.claim) prior.push(result.receipt);
      rows.push({ operation, state: 'confirmed', id: result.receipt.id, next: 'link only' });
    } catch {
      let state = 'pending';
      try {
        const row = selectRecord({ ...input, operation }, host).op;
        if (!row.claim) state = 'refused';
        else if (row.receipt) state = 'confirmed';
      } catch {
        /* lost custody is uncertain */
      }
      rows.push({
        operation,
        state,
        next: state === 'pending' ? 'recover' : 'review current authority',
      });
      stop = true;
    }
  }
  // Avoid editing local inputs during the duplicate checks for subsequent approved operations.
  for (const op of verified) {
    const row = rows.find((r) => r.operation === op.operation)!;
    try {
      linkReceipt(address(input, op), op, host);
      row.state = 'linked';
      row.next = 'none';
    } catch {
      /* receipt already durable */
    }
  }
  return { state: rows.every((row) => row.state === 'linked') ? 'complete' : 'partial', rows };
}

/** Recovery can corroborate a prior claim or repair a local edge. It cannot reach the creator. */
export async function recoverIssueExport(
  options: IssueExportOperation,
  host?: IssueExportHost,
  control?: IssueExportControl,
) {
  if (!host) return blocked;
  const input = structuredClone(options);
  requireKeys(input, ['root', 'sourceRoot', 'scope', 'operation', 'verify', 'evidence']);
  if ((input.verify !== undefined && input.verify !== true) || (input.verify && input.evidence))
    throw new Refused('choose supplied or delegated recovery evidence');
  const { op, ledger } = selectRecord(input, host);
  const operation = op.operation;
  if (!op.claim) return { state: op.state, operation, next: 'prepare the unsent reservation' };
  let receipt = op.receipt;
  if (!receipt) {
    try {
      receipt = await recoveryProof(input, op, host);
    } catch {
      return {
        state: 'pending',
        operation,
        next: 'hold and establish complete independent corroboration',
      };
    }
  }
  const { proofDigest: _hash, observedAt: _observed, ...event } = receipt;
  const local = inspectAssociations({
    root: input.root,
    scope: input.scope,
    sourceRoot: input.sourceRoot,
  }).digest;
  const digest = hashValue({
    record: op,
    writer: ledger.writer,
    event,
    evidence: input.evidence,
    local,
  });
  if (!control)
    return {
      state: 'preview',
      operation,
      digest,
      id: receipt.id,
      next: op.receipt ? 'repair link' : 'confirm receipt',
    };
  approve(control, digest);
  authorizeEffect(host, 'recover', operation, digest);
  const confirmed = op.receipt ? op : confirm(input.root, host, op, receipt);
  try {
    linkReceipt(address(input, confirmed), confirmed, host, local);
    return { state: 'linked', operation, id: receipt.id, next: 'none' };
  } catch {
    return { state: 'confirmed', operation, id: receipt.id, next: 'review local link only' };
  }
}
