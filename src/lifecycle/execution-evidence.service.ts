import { Refused, fileBytes, fileHash, relativeName } from '../filesystem/filesystem.service.js';

import { parseExecution, safeId } from './execution-validation.service.js';
import type { SliceExecution } from './lifecycle.types.js';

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
  return Object.fromEntries(paths.map((name) => [name, requireFile(root, name)]));
}

export function verifyExecutionSources(
  root: string,
  state: SliceExecution,
): Record<string, string> {
  const sources = executionSources(root, state);
  if (state.status === 'complete')
    for (const [name, hash] of Object.entries(sources))
      if (state.sourceHashes?.[name] !== hash)
        throw new Refused(`completion evidence changed or lacks a recorded checksum: ${name}`);
  return sources;
}

export function readPrerequisite(
  root: string,
  identity: string,
  filename: string,
): { state: SliceExecution; sources: Record<string, string> } {
  const parts = identity.split('/');
  if (parts.length !== 2)
    throw new Refused('external prerequisite identity must be packet-qualified');
  const [packet, slice] = parts.map(safeId);
  const state = parseExecution(fileBytes(root, filename)?.toString('utf8') ?? '', packet!, slice!);
  return { state, sources: verifyExecutionSources(root, state) };
}

export function prerequisiteState(
  root: string,
  identity: string,
  filename: string,
): Record<string, string> {
  const { state, sources } = readPrerequisite(root, identity, filename);
  if (state.status !== 'complete')
    throw new Refused(`external prerequisite is not actually complete: ${identity}`);
  return sources;
}
