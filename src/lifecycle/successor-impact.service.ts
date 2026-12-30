import {
  digest,
  fileBytes,
  fileHash,
  jsonText,
  Refused,
} from '../filesystem/filesystem.service.js';
import { meaningful, parseExecution } from './execution-validation.service.js';
import { evaluateDesignReview, requireDesignReview } from './review-policy.service.js';
import { validateManifest } from './manifest-validation.service.js';
import { readPacketGraph } from './packet-graph.service.js';
import { readExecutionPacket } from './packet-reading.service.js';
import { executionBlock, refreshTracker } from './packet-rendering.service.js';
import {
  evidenceLocator,
  prepareSourceReference,
  readSourceReference,
} from './source-reference.service.js';
import type { PacketManifest, SliceExecution, SourceReference } from './lifecycle.types.js';
import type { SuccessorInput } from './successor.types.js';

type Effect = { path: string; content: Buffer; reason: string };

// An invalid proof may be superseded, never used as execution authority. This structural
// reader deliberately returns no readiness, closure or verified execution result.
export function predecessorGraph(root: string, input: SuccessorInput) {
  const name = input.predecessor;
  if (!input.impact) return readExecutionPacket(root, name);
  const inputs: Record<string, string | null> = {};
  function load(file: string) {
    const bytes = fileBytes(root, file);
    if (!bytes) throw new Refused('unavailable predecessor structure: ' + file);
    inputs[file] = digest(bytes);
    return bytes.toString('utf8');
  }
  const manifest: PacketManifest = JSON.parse(load(name));
  if (!manifest.plan || manifest.archive)
    throw new Refused('require an unarchived predecessor and original plan');
  const plan = load(manifest.plan);
  if (manifest.schemaVersion === 2) {
    if (Object.hasOwn(manifest, 'slices')) throw new Refused('ambiguous predecessor graph');
    manifest.slices = readPacketGraph(plan, manifest.plan);
  }
  validateManifest(root, name, manifest);
  load(manifest.macro);
  for (const story of manifest.stories) load(story);
  const states = manifest.slices.map((s) => parseExecution(load(s.path), manifest.id, s.id));
  return { manifest, inputs, states };
}

type Previous = ReturnType<typeof predecessorGraph>;
function affectedSlices(input: SuccessorInput, previous: Previous, candidate: PacketManifest) {
  const { impact, dispositions } = input;
  if (
    !impact ||
    !meaningful(impact.reviewer) ||
    !meaningful(impact.rationale) ||
    !Array.isArray(impact.revisions) ||
    !candidate.review.sha256 ||
    candidate.review.sha256 === previous.manifest.review.sha256 ||
    candidate.review.reference?.kind === 'section' ||
    candidate.review.source === input.source
  )
    throw new Refused(
      'successor needs attributable impact review and a distinct fresh design decision',
    );
  const before = new Map(previous.manifest.designs.map((d) => [d.path, d.sha256]));
  const after = new Map(candidate.designs.map((d) => [d.path, d.sha256]));
  const changed = new Set(
    [...before.keys(), ...after.keys()].filter((k) => before.get(k) !== after.get(k)),
  );
  const affected = new Set<string>();
  if (before.size !== previous.manifest.designs.length || after.size !== candidate.designs.length)
    throw new Refused('ambiguous successor design identities');
  for (const r of impact.revisions) {
    if (
      !changed.delete(r.path) ||
      (before.get(r.path) ?? null) !== r.before ||
      (after.get(r.path) ?? null) !== r.after ||
      !meaningful(r.rationale) ||
      !Array.isArray(r.affected) ||
      r.affected.some((id) => !dispositions.some((d) => d.id === id))
    )
      throw new Refused('unmatched or stale successor impact review');
    if (
      ['changed-contract', 'changed-mechanism', 'changed-trust-boundary'].includes(r.classification)
    ) {
      if (!r.affected.length) throw new Refused('material revision requires affected consumers');
    } else if (!['representation', 'editorial'].includes(r.classification))
      throw new Refused('unresolved successor impact classification');
    for (const id of r.affected) affected.add(id);
  }
  if (changed.size) throw new Refused('unreviewed design revision: ' + [...changed].join(', '));
  for (const d of dispositions) {
    const old = previous.states.find((s) => s.sliceId === d.id)!;
    if (
      !meaningful(d.rationale) ||
      !['retained', 'superseded', 'pending', 'requalification-required'].includes(
        d.outcome ?? '',
      ) ||
      (d.outcome === 'pending' &&
        (old.status !== 'planned' || old.checks.some((c) => c.state !== 'unavailable')))
    )
      throw new Refused(
        'require reviewed disposition per slice and explicit requalification for prior results',
      );
    if (d.outcome !== 'retained') affected.add(d.id);
  }
  // Until a predecessor and all its dependencies can retain proof, withhold its descendants.
  for (let grew = true; grew;) {
    grew = false;
    for (const s of previous.manifest.slices)
      if (
        !affected.has(s.id) &&
        s.dependencies.some((id) => affected.has(id) || id.includes('/'))
      ) {
        affected.add(s.id);
        grew = true;
      }
  }
  return affected;
}

function retentionReview(
  root: string,
  input: SuccessorInput,
  previous: Previous,
  candidate: PacketManifest,
) {
  const { reviewer, rationale, reviewSource, reviewSha256 } = input.impact!;
  const planSha256 = candidate.designs.find((d) => d.path === input.source)?.sha256;
  const designSha256 = candidate.review.sha256;
  if (
    !reviewSource ||
    !reviewSha256 ||
    evidenceLocator(reviewSource).section ||
    candidate.designs.some((d) => d.path === reviewSource || d.sha256 === reviewSha256) ||
    candidate.review.source === reviewSource ||
    designSha256 === reviewSha256 ||
    input.impact!.recoveries?.some((r) => r.source === reviewSource)
  )
    throw new Refused('retention requires a separate successor impact review source');
  const bytes = fileBytes(root, reviewSource);
  if (!bytes || digest(bytes) !== reviewSha256)
    throw new Refused('missing or stale successor impact review');
  const expected = {
    schemaVersion: 1,
    kind: 'successor-impact',
    reviewer,
    rationale,
    predecessor: input.predecessor,
    packetId: candidate.id,
    planSha256,
    designSha256,
    retained: input.dispositions
      .filter((d) => d.outcome === 'retained')
      .map(({ id, replacement, rationale }) => {
        const slice = previous.manifest.slices.find((s) => s.id === id)!;
        return { id, replacement, rationale, sliceSha256: previous.inputs[slice.path] };
      }),
  };
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const keys = (s: string) => s.replace(/"(?:[^"\\]|\\.)*"/g, '').split(':').length;
    if (
      keys(text) !== keys(jsonText(expected)) ||
      jsonText(JSON.parse(text)) !== jsonText(expected)
    )
      throw new Error();
  } catch {
    throw new Refused('successor impact review differs from retained subjects or reviewer');
  }
  return { reviewSource, reviewSha256 };
}

export function carryProof(
  root: string,
  input: SuccessorInput,
  previous: Previous,
  candidate: PacketManifest,
  changes: Effect[],
) {
  const affected = affectedSlices(input, previous, candidate);
  const inputs: Record<string, string | null> = {};
  const references: SourceReference[] = [];
  const recoveries = input.impact!.recoveries ?? [];
  if (
    !Array.isArray(recoveries) ||
    new Set(recoveries.map((r) => r.source)).size !== recoveries.length
  )
    throw new Refused('ambiguous historical proof recovery');
  const used = new Set<string>();
  const records: { source: string; sha256: string; length: number; encoding: 'bytes-v1' }[] = [];
  function proof(source: string, hash: string, old?: SourceReference) {
    const location = evidenceLocator(source);
    const recovery = recoveries.find((r) => r.source === source);
    inputs[location.path] = fileHash(root, location.path);
    if (
      !hash ||
      (old &&
        (old.sha256 !== hash ||
          old.path !== location.path ||
          (old.kind === 'section' ? old.section : undefined) !== location.section))
    )
      throw new Refused('historical proof identity mismatch: ' + source);
    let reference: SourceReference;
    if (recovery) {
      if (
        recovery.sha256 !== hash ||
        !meaningful(recovery.provenance) ||
        recovery.original === location.path ||
        evidenceLocator(recovery.original).section
      )
        throw new Refused('require independent original proof with provenance');
      used.add(source);
    }
    if (!recovery && old && (old.kind === 'git' || old.kind === 'object')) {
      reference = old;
    } else {
      if (location.section && !recovery)
        throw new Refused('retain exact section body independently before reuse');
      const prepared = prepareSourceReference(root, recovery?.original ?? source, true);
      reference = prepared.reference;
      if (reference.sha256 !== hash)
        throw new Refused('independently retained bytes do not match historical proof');
      Object.assign(inputs, prepared.inputs);
      for (const c of prepared.changes) {
        if (!changes.some((change) => change.path === c.path))
          changes.push({ path: c.path, content: Buffer.from(c.content!), reason: c.reason });
      }
    }
    const projected = new Map(
      changes.filter((c) => c.path.endsWith('.bin')).map((c) => [c.path, c.content]),
    );
    const verified = readSourceReference(root, reference, projected);
    Object.assign(inputs, verified.inputs);
    records.push({ source, sha256: hash, length: verified.bytes.length, encoding: 'bytes-v1' });
    references.push(reference);
    return reference;
  }
  const retained = input.dispositions.filter((d) => d.outcome === 'retained');
  if (retained.length) {
    if (retained.some((d) => affected.has(d.id)))
      throw new Refused('affected slice requires requalification');
    requireDesignReview(evaluateDesignReview(root, previous.manifest));
    for (const d of previous.manifest.designs) proof(d.path, d.sha256, d.reference);
    const prior = previous.manifest.review;
    if (prior.sha256) proof(prior.source, prior.sha256, prior.reference);
  }
  let review: SourceReference | undefined;
  const states: SliceExecution[] = candidate.slices.map((slice) => {
    const change = changes.find((c) => c.path === slice.path)!;
    const state = parseExecution(change.content.toString(), candidate.id, slice.id);
    const disposition = retained.find((d) => d.replacement === slice.id);
    if (!disposition) return state;
    const old = previous.states.find((s) => s.sliceId === disposition.id)!;
    const previousSlice = previous.manifest.slices.find((s) => s.id === old.sliceId)!;
    const mapped = previousSlice.dependencies.map(
      (dep) => retained.find((d) => d.id === dep)?.replacement,
    );
    const target = input.candidate.slices.find((s) => s.id === slice.id)!;
    const body = fileBytes(root, previousSlice.path)!.toString();
    const contract =
      '\n## Planned slice contract\n\n' +
      target.objective +
      '\n\nCoherent endpoint: ' +
      target.endpoint +
      '\n\n### Selected verification\n\n';
    if (
      old.status !== 'complete' ||
      !old.sourceHashes ||
      !old.review ||
      jsonText(mapped) !== jsonText(slice.dependencies) ||
      !body.includes(contract) ||
      body.split('\n## Planned slice contract\n').length !== 2 ||
      state.checks.length !== old.checks.length ||
      old.checks.some(
        (check, i) =>
          !check.required ||
          check.state !== 'passed' ||
          check.id !== state.checks[i]!.id ||
          check.description !== state.checks[i]!.description,
      )
    )
      throw new Refused(
        'affected, changed or incomplete slice requires requalification: ' + old.sliceId,
      );
    const bindings: Record<string, SourceReference> = {};
    const verified = new Map<string, string>();
    for (const source of new Set([
      ...old.evidence,
      ...old.checks.map((c) => c.evidence),
      old.review.source,
    ])) {
      if (
        previous.manifest.schemaVersion === 2 &&
        (old.schemaVersion !== 2 || !Object.hasOwn(old.sourceReferences ?? {}, source))
      )
        throw new Refused(
          'cannot retain versioned proof without its original source identity: ' + source,
        );
      const ref = proof(source, old.sourceHashes[source]!, old.sourceReferences?.[source]);
      if (bindings[ref.path] && bindings[ref.path]!.sha256 !== ref.sha256)
        throw new Refused('ambiguous proof location: ' + ref.path);
      bindings[ref.path] = ref;
      verified.set(source, ref.path);
    }
    if (!review) {
      const { reviewSource, reviewSha256 } = retentionReview(root, input, previous, candidate);
      review = proof(reviewSource, reviewSha256);
    }
    if (bindings[review.path])
      throw new Refused('new review cannot replace a historical check binding');
    bindings[review.path] = review;
    const result: SliceExecution = {
      ...state,
      status: 'complete',
      result: old.result,
      review: { state: 'passed', source: review.path },
      evidence: [...new Set(verified.values())],
      checks: old.checks.map((c) => ({ ...c, evidence: verified.get(c.evidence)! })),
      sourceReferences: bindings,
      sourceHashes: Object.fromEntries(
        Object.entries(bindings).map(([key, ref]) => [key, ref.sha256]),
      ),
    };
    change.content = Buffer.from(
      change.content
        .toString()
        .replace(/<!-- stavel:execution\s*\n[\s\S]*?\n-->/, () => executionBlock(result)),
    );
    return result;
  });
  if (used.size !== recoveries.length) throw new Refused('unbound proof recovery');
  const tracker = changes.find((c) => c.path === candidate.macro)!;
  tracker.content = Buffer.from(
    refreshTracker(tracker.content.toString(), candidate, states, input.candidate.owner),
  );
  return { inputs, references, records };
}
