import { fileHash, jsonText, Refused } from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import { effectProvenance } from '../effects/provenance.service.js';
import { guardOrdinaryMutation } from '../work/selection-guards.service.js';
import { plain } from '../work/work.schema.js';
import { readExecutionPacket } from './packet-reading.service.js';
import { selectionChange, selectionContext, selectionDigest } from './successor.service.js';

export function validateSuccessorSelection(
  plan: MigrationPlan,
  stage: 'preflight' | 'resume' | 'publish' | 'selected' | 'rollback' | 'restored',
): void {
  const s = plan.successorSelection;
  if (!s) return guardOrdinaryMutation(plan.root, plan.operations);
  const { root } = plan;
  const context = selectionContext(root, s.input);
  const { row, tracker, previous, successor, inventory, resolution, report } = context;
  const authorization = plain(row.item.nextPacketAuthorization)
    ? 'nextPacketAuthorization'
    : 'packetAuthorization';
  const grant = row.item[authorization];
  if (
    !plain(grant) ||
    grant.digest !== s.request ||
    grant.source !== s.input.source ||
    !row.item.history?.some(
      (h) =>
        plain(h) &&
        plain(h.changes) &&
        jsonText(h.changes[authorization] ?? null) === jsonText(grant),
    ) ||
    s.request !== selectionDigest(plan, s) ||
    s.pointerContext !== context.pointerContext ||
    s.scopeDigest !== context.scopeDigest ||
    s.trackerPath !== row.sourceFile ||
    s.successor !== successor ||
    jsonText(plan.execution) !== jsonText(effectProvenance('agent-assisted', s.input.source))
  )
    throw new Refused('successor lacks matching reviewed TASK authorization or provenance');
  const pointer = plan.operations.find((op) => op.path === s.trackerPath)!;
  const after = fileHash(root, s.trackerPath) === pointer.afterHash;
  const candidate = plan.operations.find((op) => op.path === successor);
  if (!candidate?.content) throw new Refused('missing successor manifest');
  const macro = JSON.parse(Buffer.from(candidate.content, 'base64').toString('utf8'))
    .macro as string;
  if (after) {
    if (
      stage === 'preflight' ||
      stage === 'restored' ||
      tracker !== macro ||
      !plain(row.item.packetSelection) ||
      row.item.packetSelection.request !== s.request
    )
      throw new Refused('inconsistent successor publication');
  } else if (
    stage === 'selected' ||
    tracker !== previous.manifest.macro ||
    fileHash(root, s.trackerPath) !== pointer.beforeHash ||
    selectionChange(context, s, macro).afterHash !== pointer.afterHash
  )
    throw new Refused('stale or changed selection transition');
  const actual = {
    ...inventory,
    ...resolution.inputs,
    ...previous.inputs,
    ...Object.fromEntries(report.sources.map((x) => [x.path, x.sha256])),
  };
  const writes = new Set(plan.operations.map((op) => op.path));
  for (const [name, expected] of Object.entries(actual)) {
    if (!writes.has(name) && plan.inputs[name] !== expected)
      throw new Refused('changed selection inventory: ' + name);
  }
  for (const [name, expected] of Object.entries(plan.inputs)) {
    if (!writes.has(name) && fileHash(root, name) !== expected)
      throw new Refused('changed selector source: ' + name);
  }
  if (stage === 'publish' || stage === 'selected' || after) {
    for (const op of plan.operations)
      if (op !== pointer && fileHash(root, op.path) !== op.afterHash)
        throw new Refused('incomplete selection candidate: ' + op.path);
    const packet = readExecutionPacket(root, successor);
    const { manifest, states } = packet;
    if (
      manifest.predecessor !== s.input.predecessor ||
      manifest.selection?.statusFile !== s.trackerPath ||
      manifest.selection.itemId !== s.input.itemId ||
      manifest.selection.capabilityId !== s.input.capabilityId ||
      manifest.selection.registryFile !== report.registryFile ||
      manifest.id !== s.input.candidate.packetId ||
      manifest.stories.length ||
      states.length !== s.input.candidate.slices.length ||
      states.some((state, i) => {
        const slice = s.input.candidate.slices[i]!;
        const retained =
          s.input.impact &&
          s.input.dispositions.some((d) => d.replacement === slice.id && d.outcome === 'retained');
        return (
          (retained
            ? state.status !== 'complete' ||
              !state.review ||
              state.review.source !== s.input.impact?.reviewSource ||
              state.sourceHashes?.[state.review.source] !== s.input.impact?.reviewSha256 ||
              !['object', 'git'].includes(state.sourceReferences?.[state.review.source]?.kind ?? '')
            : state.status !== 'planned' ||
              state.evidence.length ||
              state.review ||
              state.result) ||
          state.sliceId !== slice.id ||
          jsonText(manifest.slices[i]!.dependencies) !== jsonText(slice.dependencies ?? []) ||
          state.checks.length !== slice.checks.length ||
          state.checks.some(
            (c, j) =>
              !c.required ||
              c.state !== (retained ? 'passed' : 'unavailable') ||
              c.description !== slice.checks[j],
          )
        );
      })
    )
      throw new Refused('successor differs from reviewed graph and proof dispositions');
  }
}
