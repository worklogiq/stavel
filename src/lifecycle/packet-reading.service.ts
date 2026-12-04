import { Refused, digest, fileBytes, targetRoot } from '../filesystem/filesystem.service.js';
import type { ExecutionPacketReadResult } from './lifecycle.types.js';

import {
  readPrerequisite,
  requireFile,
  verifyExecutionSources,
} from './execution-evidence.service.js';
import { parseExecution } from './execution-validation.service.js';
import type { PacketManifest, SliceExecution } from './lifecycle.types.js';
import { validateManifest } from './manifest-validation.service.js';

export function readExecutionPacket(
  rootValue: string,
  manifestFile: string,
): ExecutionPacketReadResult {
  const root = targetRoot(rootValue),
    bytes = fileBytes(root, manifestFile);
  if (!bytes) throw new Refused('packet manifest missing');
  let manifest: PacketManifest;
  try {
    manifest = JSON.parse(bytes.toString('utf8'));
  } catch {
    throw new Refused('packet manifest is invalid JSON');
  }
  validateManifest(root, manifestFile, manifest);
  const inputs: Record<string, string | null> = { [manifestFile]: digest(bytes) };
  const ids = new Set(manifest.slices.map((slice) => slice.id));
  if (ids.size !== manifest.slices.length) throw new Refused('duplicate manifest slice identity');
  const states = manifest.slices.map((slice) => {
    const text = fileBytes(root, slice.path);
    if (!text) throw new Refused(`missing slice: ${slice.path}`);
    inputs[slice.path] = digest(text);
    const state = parseExecution(text.toString('utf8'), manifest.id, slice.id);
    Object.assign(inputs, verifyExecutionSources(root, state));
    return state;
  });
  for (const name of [
    manifest.macro,
    ...(manifest.plan ? [manifest.plan] : []),
    ...manifest.stories,
  ])
    inputs[name] = requireFile(root, name);
  for (const source of manifest.designs) {
    if (requireFile(root, source.path) !== source.sha256)
      throw new Refused(`design changed since packet preparation: ${source.path}`);
    inputs[source.path] = source.sha256;
  }
  if (manifest.review.sha256) {
    if (requireFile(root, manifest.review.source) !== manifest.review.sha256)
      throw new Refused('selected design/review source changed since packet preparation');
    inputs[manifest.review.source] = manifest.review.sha256;
  }
  const externalStates = new Map<string, SliceExecution>();
  for (const [dependency, evidence] of Object.entries(manifest.prerequisiteEvidence)) {
    if (requireFile(root, evidence.path) !== evidence.sha256)
      throw new Refused(`external prerequisite evidence changed: ${dependency}`);
    const prerequisite = readPrerequisite(root, dependency, evidence.path);
    externalStates.set(dependency, prerequisite.state);
    inputs[evidence.path] = evidence.sha256;
    Object.assign(inputs, prerequisite.sources);
  }
  const dependencyComplete = (dependency: string): boolean =>
    (ids.has(dependency)
      ? states.find((state) => state.sliceId === dependency)
      : externalStates.get(dependency)
    )?.status === 'complete';
  for (const slice of manifest.slices)
    if (
      ['in-progress', 'complete'].includes(
        states.find((state) => state.sliceId === slice.id)!.status,
      ) &&
      slice.dependencies.some((dependency) => !dependencyComplete(dependency))
    )
      throw new Refused(`execution state contradicts incomplete prerequisites: ${slice.id}`);
  const ready = manifest.slices
    .filter(
      (slice) =>
        states.find((state) => state.sliceId === slice.id)!.status === 'planned' &&
        slice.dependencies.every(dependencyComplete),
    )
    .map((slice) => slice.id);
  return {
    root,
    manifest,
    states,
    inputs,
    ready,
    closed: states.every((state) => ['complete', 'cancelled'].includes(state.status)),
  };
}
