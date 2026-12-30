import { digest, jsonText, Refused, targetRoot } from '../filesystem/filesystem.service.js';
import type {
  IssueLedger,
  IssueWriter,
  IssueRecord,
  IssueExportHost,
  ExportGrant,
} from '../issue-tracking/issue-export.types.js';
import { plain } from '../work/work.schema.js';

const hash = (value: unknown) => digest(jsonText(value));
const stop = (): never => {
  throw new Refused('protected issue ledger lost custody or integrity; stop submissions');
};

/** The designated host must serialize a durable CAS against its protected, anti-rollback head.
 * Stavel never creates, replaces or repairs a missing ledger from repository input. */
export function readLedger(root: string, host: IssueExportHost) {
  try {
    const ledger = structuredClone(host.ledger()),
      writer = structuredClone(host.writer());
    if (
      !plain(ledger) ||
      ledger.schemaVersion !== 1 ||
      !Number.isSafeInteger(ledger.revision) ||
      ledger.revision < 0 ||
      !Array.isArray(ledger.operations) ||
      !plain(writer) ||
      writer.root !== targetRoot(root) ||
      !Number.isSafeInteger(writer.epoch) ||
      writer.epoch < 1 ||
      hash(writer) !== hash(ledger.writer)
    )
      stop();
    for (const id of [
      writer.writerId,
      writer.ledgerId,
      writer.authorityId,
      writer.projectId,
      writer.principal,
      writer.repositoryId,
      writer.audience,
    ])
      if (typeof id !== 'string' || !/^[a-z0-9][a-z0-9._@:-]{0,159}$/i.test(id)) stop();
    const prior = ledger.operations.filter((row) => row.writerDigest !== hash(writer));
    if (
      prior.some((row) => row.state !== 'linked') ||
      (writer.epoch === 1
        ? prior.length !== 0
        : host.attestHandover?.(structuredClone(writer), structuredClone(prior)) !== true)
    )
      stop();
    const keys = new Set<string>(),
      ids = new Set<string>(),
      claims = new Set<string>();
    for (const row of ledger.operations) {
      if (
        !plain(row) ||
        !/^[a-f0-9]{64}$/.test(row.key) ||
        !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(
          row.operation,
        ) ||
        operationKey(writer, row.target.workId) !== row.key ||
        keys.has(row.key) ||
        ids.has(row.operation) ||
        !['reserved', 'prepared', 'claimed', 'confirmed', 'linked'].includes(row.state) ||
        !/^[a-f0-9]{64}$/.test(row.writerDigest) ||
        !Array.isArray(row.retired)
      )
        stop();
      keys.add(row.key);
      ids.add(row.operation);
      if (
        (row.state !== 'reserved') !== !!row.prepared ||
        (row.state === 'claimed' || row.state === 'confirmed' || row.state === 'linked') !==
          !!row.claim ||
        (row.state === 'confirmed' || row.state === 'linked') !== !!row.receipt
      )
        stop();
      if (row.prepared && hash(row.prepared.payload) !== row.prepared.payloadDigest) stop();
      if (row.claim) {
        if (
          row.claim.grant.operation !== row.operation ||
          row.claim.grant.digest !== row.prepared?.digest ||
          claims.has(row.claim.id)
        )
          stop();
        claims.add(row.claim.id);
      }
      if (
        row.receipt &&
        (row.receipt.operation !== row.operation ||
          row.receipt.payloadDigest !== row.prepared?.payloadDigest ||
          row.receipt.repositoryId !== writer.repositoryId ||
          (row.writerDigest === hash(writer) && row.receipt.actor !== writer.principal))
      )
        stop();
    }
    return ledger;
  } catch {
    return stop();
  }
}

export function saveOperation(host: IssueExportHost, ledger: IssueLedger, row: IssueRecord) {
  const next = structuredClone(ledger);
  const i = next.operations.findIndex((r) => r.operation === row.operation);
  if (i < 0) {
    if (row.state !== 'reserved' || next.operations.some((other) => other.key === row.key)) stop();
    next.operations.push(row);
  } else {
    const prior = next.operations[i];
    if (
      prior.key !== row.key ||
      prior.writerDigest !== row.writerDigest ||
      (prior.claim &&
        (hash(row.claim) !== hash(prior.claim) ||
          hash(row.prepared) !== hash(prior.prepared) ||
          hash(row.target) !== hash(prior.target))) ||
      (prior.receipt && hash(row.receipt) !== hash(prior.receipt))
    )
      stop();
    next.operations[i] = row;
  }
  next.revision++;
  try {
    if (
      hash(readLedger(ledger.writer.root, host)) !== hash(ledger) ||
      host.commit(hash(ledger), structuredClone(next)) !== true ||
      hash(readLedger(ledger.writer.root, host)) !== hash(next)
    )
      stop();
  } catch {
    return stop();
  }
  return next;
}

export function authorizeEffect(
  host: IssueExportHost,
  effect: ExportGrant['effect'],
  operation: string,
  digest: string,
) {
  const request = { effect, operation, digest };
  const grant = (() => {
    try {
      return structuredClone(host.grant({ ...request }));
    } catch {
      return undefined;
    }
  })();
  if (
    !grant ||
    typeof grant.id !== 'string' ||
    !/^[\w.-]{1,120}$/.test(grant.id) ||
    grant.effect !== effect ||
    grant.operation !== operation ||
    grant.digest !== digest ||
    typeof grant.expiresAt !== 'string' ||
    !Number.isFinite(Date.parse(grant.expiresAt)) ||
    new Date(grant.expiresAt).toISOString() !== grant.expiresAt ||
    Date.parse(grant.expiresAt) <= Date.now() ||
    Date.parse(grant.expiresAt) > Date.now() + 900000
  )
    throw new Refused('missing, expired or mismatched protected issue grant');
  return { ...request, id: grant.id, expiresAt: grant.expiresAt };
}

export function operationKey(writer: IssueWriter, workId: string) {
  return hash({
    projectId: writer.projectId,
    authorityId: writer.authorityId,
    workId,
    provider: 'github',
    instance: writer.instance,
    repositoryId: writer.repositoryId,
    category: 'issue',
  });
}
