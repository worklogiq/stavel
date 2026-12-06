import { Refused, digest, fileHash } from '../filesystem/filesystem.service.js';
import type { PlanOperation } from '../framework.types.js';
import type { SourceReference } from '../lifecycle/lifecycle.types.js';
import {
  readSourceReference,
  validateSourceReference,
} from '../lifecycle/source-reference.service.js';

export function validateSourcePreconditions(references: SourceReference[]): void {
  if (!Array.isArray(references) || !references.length)
    throw new Refused('historical source preconditions require a nonempty reference list');
  for (const reference of references) validateSourceReference(reference);
}

/** Caller-provided retained bytes must come from its checked effects or checksummed journal snapshots. */
export function preflightSourceReferences(
  root: string,
  references: SourceReference[] | undefined,
  retained: ReadonlyMap<string, Buffer> = new Map(),
): void {
  if (!references) return;
  validateSourcePreconditions(references);
  for (const reference of references) readSourceReference(root, reference, retained);
}

/** Project only immutable object creates with an exact captured source preimage. */
export function plannedSourceObjects(
  root: string,
  references: SourceReference[] | undefined,
  operations: PlanOperation[],
  inputs: Record<string, string | null>,
  sourceSnapshots: ReadonlyMap<string, Buffer> = new Map(),
): Map<string, Buffer> {
  const retained = new Map<string, Buffer>();
  for (const reference of references ?? []) {
    const name =
      reference.kind === 'object'
        ? reference.object
        : reference.kind === 'git'
          ? reference.fallback
          : undefined;
    if (!name || fileHash(root, name) !== null) continue;
    const operation = operations.find((item) => item.path === name);
    if (!operation) continue;
    if (
      operation.kind !== 'create' ||
      operation.encoding !== 'base64' ||
      operation.beforeHash !== null ||
      operation.afterHash !== reference.sha256 ||
      typeof operation.content !== 'string' ||
      inputs[name] !== null ||
      inputs[reference.path] !== reference.sha256 ||
      (fileHash(root, reference.path) !== reference.sha256 &&
        (!sourceSnapshots.has(reference.path) ||
          digest(sourceSnapshots.get(reference.path)!) !== reference.sha256))
    )
      throw new Refused(`retained object lacks its checked source preimage/create: ${name}`);
    const bytes = Buffer.from(operation.content, 'base64');
    if (digest(bytes) !== reference.sha256)
      throw new Refused(`invalid planned historical object: ${name}`);
    retained.set(name, bytes);
  }
  return retained;
}
