import type { MutationChange } from '../effects/effects.types.js';
import { Refused, jsonText, relativeName } from '../filesystem/filesystem.service.js';
import { requireFile } from './execution-evidence.service.js';
import type { PacketManifest } from './lifecycle.types.js';
import type { PacketSourceOptions, PreparedPacketSources } from './packet-sources.types.js';
import { prepareSourceReference } from './source-reference.service.js';

/** Select historical inputs and their checked effects without changing repository bytes. */
export function preparePacketSources(options: PacketSourceOptions): PreparedPacketSources {
  if (options.review?.kind === 'task-exception')
    throw new Refused('task exception requires explicit permission and full packet scope');
  return pinPacketInputs(options);
}

/** Byte selection only. The planner validates the rendered subject before returning any effects. */
export function pinPacketInputs(options: PacketSourceOptions): PreparedPacketSources {
  const { root, versioned } = options;
  const inputs: Record<string, string | null> = {};
  const changes: MutationChange[] = [];
  const designs = options.designs.map((name) => {
    if (!versioned)
      return { path: relativeName(name), sha256: (inputs[name] = requireFile(root, name)) };
    const prepared = prepareSourceReference(root, name, options.retainSources);
    Object.assign(inputs, prepared.inputs);
    changes.push(...prepared.changes);
    return {
      path: prepared.reference.path,
      sha256: prepared.reference.sha256,
      reference: prepared.reference,
    };
  });
  const review: PacketManifest['review'] = options.review
    ? structuredClone(options.review)
    : {
        kind: 'design-selection',
        source: versioned ? options.designs[0]! : designs[0]!.path,
        sha256: designs[0]!.sha256,
        ...(designs[0]!.reference ? { reference: designs[0]!.reference } : {}),
      };
  if (!/^(?:chat:|user:|https?:\/\/)/i.test(review.source)) {
    const preparedReview = versioned
      ? options.review
        ? prepareSourceReference(root, review.source, options.retainSources)
        : { reference: designs[0]!.reference!, inputs: {}, changes: [] }
      : undefined;
    const actualHash = preparedReview?.reference.sha256 ?? requireFile(root, review.source);
    if (review.sha256 !== undefined && review.sha256 !== actualHash)
      throw new Refused('selected design/review source changed since explicit selection');
    review.sha256 = actualHash;
    if (preparedReview) {
      if (review.reference && jsonText(review.reference) !== jsonText(preparedReview.reference))
        throw new Refused('selected review reference does not identify the actual source');
      review.reference = preparedReview.reference;
      Object.assign(inputs, preparedReview.inputs);
      changes.push(...preparedReview.changes);
    } else inputs[review.source] = actualHash;
  } else if (review.kind !== 'task-exception')
    throw new Refused(
      'accepted-design review requires a repository-owned evidence ' +
        'record; external chat review must be an explicit task exception',
    );
  return { designs, review, inputs, changes };
}
