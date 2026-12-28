import {
  Refused,
  digest,
  fileBytes,
  jsonText,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import type { ExecutionPacketReadResult } from './lifecycle.types.js';

import {
  readPrerequisite,
  requireFile,
  verifyExecutionSources,
  executionSourceInputs,
} from './execution-evidence.service.js';
import { evaluateDesignReview } from './review-policy.service.js';
import { parseExecution } from './execution-validation.service.js';
import type { PacketManifest, SliceExecution } from './lifecycle.types.js';
import { validateManifest } from './manifest-validation.service.js';
import { readPacketGraph } from './packet-graph.service.js';
import { readSourceReference } from './source-reference.service.js';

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
  if (manifest.schemaVersion === 2) {
    if (Object.hasOwn(manifest, 'slices'))
      throw new Refused('versioned packet graph belongs only to the plan');
    const plan = typeof manifest.plan === 'string' ? fileBytes(root, manifest.plan) : null;
    if (!plan) throw new Refused('canonical packet plan is unavailable');
    manifest.slices = readPacketGraph(plan.toString('utf8'), manifest.plan!);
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
    verifyExecutionSources(root, state);
    Object.assign(inputs, executionSourceInputs(root, state));
    return state;
  });
  for (const name of [
    manifest.macro,
    ...(manifest.plan ? [manifest.plan] : []),
    ...manifest.stories,
  ])
    inputs[name] = requireFile(root, name);
  for (const source of manifest.designs) {
    if (source.reference) {
      Object.assign(inputs, readSourceReference(root, source.reference).inputs);
      continue;
    }
    if (requireFile(root, source.path) !== source.sha256)
      throw new Refused(`design changed since packet preparation: ${source.path}`);
    inputs[source.path] = source.sha256;
  }
  if (manifest.review.sha256) {
    if (manifest.review.reference)
      Object.assign(inputs, readSourceReference(root, manifest.review.reference).inputs);
    else {
      if (requireFile(root, manifest.review.source) !== manifest.review.sha256)
        throw new Refused('selected design/review source changed since packet preparation');
      inputs[manifest.review.source] = manifest.review.sha256;
    }
  }
  const externalStates = new Map<string, SliceExecution>();
  const sourceReferences = [
    ...manifest.designs.flatMap((source) => (source.reference ? [source.reference] : [])),
    ...(manifest.review.reference ? [manifest.review.reference] : []),
    ...states.flatMap((state) => Object.values(state.sourceReferences ?? {})),
  ];
  for (const [dependency, evidence] of Object.entries(manifest.prerequisiteEvidence)) {
    const prerequisite = readPrerequisite(root, dependency, evidence.path);
    const file = requireFile(root, evidence.path);
    if (
      (evidence.scope === 'execution-state' ? digest(jsonText(prerequisite.state)) : file) !==
      evidence.sha256
    )
      throw new Refused(`external prerequisite evidence changed: ${dependency}`);
    externalStates.set(dependency, prerequisite.state);
    inputs[evidence.path] = file;
    Object.assign(inputs, prerequisite.sources);
    sourceReferences.push(...Object.values(prerequisite.state.sourceReferences ?? {}));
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
  const designReview = evaluateDesignReview(root, manifest);
  const ready =
    designReview.disposition === 'blocked'
      ? []
      : manifest.slices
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
    designReview,
    inputs,
    sourceReferences,
    ready,
    closed: states.every((state) => ['complete', 'cancelled'].includes(state.status)),
  };
}
