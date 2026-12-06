import {
  Refused,
  digest,
  fileBytes,
  fileHash,
  relativeName,
} from '../filesystem/filesystem.service.js';

import { parseExecution, safeId } from './execution-validation.service.js';
import type { SliceExecution } from './lifecycle.types.js';
import {
  evidenceLocator,
  evidenceSection,
  readSourceReference,
} from './source-reference.service.js';

export function requireFile(root: string, name: string): string {
  relativeName(name);
  const hash = fileHash(root, name);
  if (!hash) throw new Refused(`required evidence/source missing: ${name}`);
  return hash;
}

export function executionSources(root: string, state: SliceExecution): Record<string, string> {
  const paths = [
    ...state.evidence,
    ...state.checks.filter((check) => check.state === 'passed').map((check) => check.evidence),
    ...(state.review?.state === 'passed' ? [state.review.source] : []),
  ];
  return Object.fromEntries(
    paths.map((name) => {
      const reference = state.sourceReferences?.[name];
      if (reference) {
        const locator = evidenceLocator(name);
        if (
          reference.path !== locator.path ||
          (reference.kind === 'section'
            ? reference.section !== locator.section
            : locator.section !== undefined)
        )
          throw new Refused(`execution evidence reference identity mismatch: ${name}`);
        return [name, digest(readSourceReference(root, reference).bytes)];
      }
      if (state.schemaVersion === 1) return [name, requireFile(root, name)];
      const location = evidenceLocator(name);
      const bytes = fileBytes(root, location.path);
      if (!bytes) throw new Refused(`required evidence/source missing: ${name}`);
      return [name, digest(location.section ? evidenceSection(bytes, location.section) : bytes)];
    }),
  );
}

export function executionSourceInputs(
  root: string,
  state: SliceExecution,
): Record<string, string | null> {
  const hashes = executionSources(root, state);
  const inputs: Record<string, string | null> = {};
  for (const name of Object.keys(hashes)) {
    const reference = state.sourceReferences?.[name];
    if (reference) Object.assign(inputs, readSourceReference(root, reference).inputs);
    else {
      const location = state.schemaVersion === 1 ? { path: name } : evidenceLocator(name);
      inputs[location.path] = requireFile(root, location.path);
    }
  }
  return inputs;
}

export function verifyExecutionSources(
  root: string,
  state: SliceExecution,
): Record<string, string> {
  const sources = executionSources(root, state);
  if (state.status === 'complete')
    for (const [name, hash] of Object.entries(sources))
      if (
        state.sourceHashes?.[name] !== hash ||
        (state.schemaVersion === 2 && !state.sourceReferences?.[name])
      )
        throw new Refused(`completion evidence changed or lacks a recorded checksum: ${name}`);
  return sources;
}

export function readPrerequisite(
  root: string,
  identity: string,
  filename: string,
): { state: SliceExecution; sources: Record<string, string | null> } {
  const parts = identity.split('/');
  if (parts.length !== 2)
    throw new Refused('external prerequisite identity must be packet-qualified');
  const [packet, slice] = parts.map(safeId);
  const state = parseExecution(fileBytes(root, filename)?.toString('utf8') ?? '', packet!, slice!);
  verifyExecutionSources(root, state);
  return { state, sources: executionSourceInputs(root, state) };
}

export function prerequisiteState(
  root: string,
  identity: string,
  filename: string,
): Record<string, string | null> {
  const { state, sources } = readPrerequisite(root, identity, filename);
  if (state.status !== 'complete')
    throw new Refused(`external prerequisite is not actually complete: ${identity}`);
  return sources;
}
