import path from 'node:path';
import { parseMarkdownWork, replaceMarkdownWork } from '../work/markdown-record.service.js';
import { predecessorGraph, carryProof } from './successor-impact.service.js';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import {
  digest,
  fileBytes,
  fileHash,
  jsonText,
  Refused,
  repositoryFiles,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import { planDigest } from '../planning/plan-digest.service.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import { readable } from '../work/reader.service.js';
import { ownerReference } from '../work/references.service.js';
import { updateWorkPlan } from '../work/update.service.js';
import { plain } from '../work/work.schema.js';
import type { PacketManifest } from './lifecycle.types.js';
import { validateManifest } from './manifest-validation.service.js';
import { manifestContent, readPacketGraph } from './packet-graph.service.js';
import { planExecutionPacket } from './packet-planning.service.js';
import { readExecutionPacket } from './packet-reading.service.js';
import type { SuccessorInput, SuccessorSelection } from './successor.types.js';

export function selectionContext(root: string, input: SuccessorInput) {
  const distribution = locateDistribution();
  const resolution = resolveRepositoryConfiguration({
    root,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
  });
  const options = workOptionsForConfiguration(root, resolution.config);
  const native = options.backend === 'markdown';
  const report = readable(options);
  const matches = report.items.filter((row) => row.item.id === input.itemId);
  const row = matches[0];
  if (
    matches.length !== 1 ||
    !row ||
    row.capabilityId !== input.capabilityId ||
    row.item.workType !== 'task' ||
    (row.item.status !== 'active' &&
      !(native && row.item.packetFile && row.item.status === 'planned')) ||
    row.item.mode !== 'EXECUTE' ||
    (row.item.phase !== 'implementation' && !(input.impact && row.item.phase === 'verification')) ||
    row.item.blockers.length ||
    typeof row.item.tracker !== 'string'
  )
    throw new Refused('expected one active execution TASK');
  const previous = predecessorGraph(root, input);
  const m = previous.manifest;
  const grant = row.item.executionAuthorization;
  const recorded = row.item.history
    ?.filter(
      (event) =>
        plain(event) &&
        plain(event.changes) &&
        Object.hasOwn(event.changes, 'executionAuthorization'),
    )
    .at(-1);
  if (
    recorded !== undefined &&
    (!plain(recorded) ||
      !plain(recorded.changes) ||
      jsonText(recorded.changes.executionAuthorization) !== jsonText(grant ?? null))
  )
    throw new Refused('execution authority differs from TASK history');
  let scopeDigest: string | undefined;
  if (m.selection && grant !== undefined) {
    // A new selection has its own execution scope. Keep the original P0 grant
    // and require the current one to be attributable to the same work history.
    const current = row.item.nextExecutionAuthorization;
    const event = row.item.history
      ?.filter(
        (h) =>
          plain(h) && plain(h.changes) && Object.hasOwn(h.changes, 'nextExecutionAuthorization'),
      )
      .at(-1);
    if (
      !plain(grant) ||
      !recorded ||
      !plain(current) ||
      !plain(event) ||
      !plain(event.changes) ||
      jsonText(current) !== jsonText(event.changes.nextExecutionAuthorization) ||
      current.predecessor !== input.predecessor ||
      typeof current.scope !== 'string' ||
      !current.scope.trim() ||
      current.source !== input.candidate.alignment.instruction ||
      current.plan !== fileHash(root, input.source) ||
      current.designDecision !== fileHash(root, input.candidate.review!.source)
    )
      throw new Refused('missing or stale execution authorization for selected predecessor');
    scopeDigest = digest(jsonText(current));
  } else if (
    grant !== undefined &&
    (!recorded ||
      !plain(grant) ||
      grant.source !== input.candidate.alignment.instruction ||
      grant.plan !== fileHash(root, input.source) ||
      grant.designDecision !== fileHash(root, input.candidate.review!.source) ||
      !input.candidate.designs.some((f) => fileHash(root, f) === grant.precursor))
  )
    throw new Refused('stale execution authorization');
  const tracker = ownerReference(root, row.sourceFile, row.item.tracker);
  if (
    m.archive ||
    m.ownerPath !== input.candidate.ownerPath ||
    m.id.toLowerCase() === input.candidate.packetId.toLowerCase() ||
    (!input.impact &&
      (m.schemaVersion !== 2 ||
        m.stories.length ||
        Object.keys(m.prerequisiteEvidence).length ||
        previous.states.some(
          (s) =>
            s.status !== 'planned' ||
            s.evidence.length ||
            s.result ||
            s.review ||
            s.checks.some((c) => c.state !== 'unavailable'),
        )))
  )
    throw new Refused('only a different, planned predecessor with no prior results is supported');
  const successor =
    m.ownerPath + '/execution/' + input.candidate.packetId + '/packet.manifest.json';
  const newHome = path.posix.dirname(successor) + '/';
  if (
    report.items.some((other) => {
      if (other === row || typeof other.item.tracker !== 'string') return false;
      const ref = ownerReference(root, other.sourceFile, other.item.tracker);
      return ref === m.macro || ref.startsWith(newHome);
    })
  )
    throw new Refused('competing work tracker consumer');
  const inventory: Record<string, string | null> = {};
  for (const name of repositoryFiles(root).filter(
    (n) => n.endsWith('/packet.manifest.json') || n === 'packet.manifest.json',
  )) {
    if (name === input.predecessor || name === successor) continue;
    // Inventory consumer edges without asserting the freshness of independent archives.
    const bytes = fileBytes(root, name);
    if (!bytes) throw new Refused('missing consumer manifest: ' + name);
    const consumer: PacketManifest = JSON.parse(bytes.toString('utf8'));
    if (consumer.schemaVersion === 2) {
      if (!consumer.plan || Object.hasOwn(consumer, 'slices'))
        throw new Refused('ambiguous consumer graph');
      const graph = fileBytes(root, consumer.plan);
      if (!graph) throw new Refused('missing consumer graph');
      consumer.slices = readPacketGraph(graph.toString('utf8'), consumer.plan);
      inventory[consumer.plan] = digest(graph);
    }
    validateManifest(root, name, consumer);
    if (consumer.id.toLowerCase() === input.candidate.packetId.toLowerCase())
      throw new Refused('successor packet identity already exists');
    if (
      Object.values(consumer.prerequisiteEvidence).some((e) =>
        [input.predecessor, successor].some((p) => e.path.startsWith(path.posix.dirname(p) + '/')),
      )
    )
      throw new Refused('successor requires independent consumer reconciliation');
    inventory[name] = digest(bytes);
  }
  let pointerContext: string | undefined;
  if (native) {
    const text = fileBytes(root, row.sourceFile)!.toString();
    const parsed = parseMarkdownWork(text, row.sourceFile)!;
    pointerContext = digest(
      jsonText([
        text.slice(0, parsed.start),
        text.slice(parsed.end),
        parsed.value.id,
        parsed.value.ownerId,
        parsed.value.title,
      ]),
    );
  }
  return {
    root,
    resolution,
    options,
    report,
    row,
    previous,
    tracker,
    successor,
    inventory,
    pointerContext,
    scopeDigest,
  };
}

type Context = ReturnType<typeof selectionContext>;
export function selectionChange(context: Context, s: SuccessorSelection, macro: string) {
  const { row, previous, options } = context;
  const { capabilityId, itemId, dispositions, source, predecessor } = s.input;
  const receipt = {
    predecessor,
    successor: s.successor,
    request: s.request,
    source,
    dispositions,
    inputDigest: digest(jsonText(s.input)),
    origin: 'agent-assisted',
    priorPlan: previous.inputs[previous.manifest.plan!],
    ...(s.scopeDigest ? { scopeDigest: s.scopeDigest } : {}),
    ...(s.input.impact
      ? {
          impact: s.input.impact,
          priorManifest: previous.inputs[predecessor],
          recoveredProof: s.recoveredProof,
        }
      : {}),
  };
  if (options.backend === 'markdown') {
    const name = row.sourceFile;
    const text = fileBytes(context.root, name)!.toString();
    const record = parseMarkdownWork(text, name)!.value;
    const changes = {
      ...(record.packetFile ? { packetFile: s.successor } : { tracker: macro }),
      packetSelection: receipt,
      nextAction: 'Verify selected successor and all pending checks before authorized execution.',
    };
    const content = replaceMarkdownWork(
      text,
      {
        ...record,
        ...changes,
        history: [...record.history, { at: s.at, operation: 'update', changes }],
      },
      name,
    );
    return {
      path: name,
      content,
      beforeHash: fileHash(context.root, name),
      afterHash: digest(content),
    };
  }
  const preview = updateWorkPlan(
    { ...options, now: s.at },
    {
      capabilityId,
      itemId,
      changes: {
        tracker: path.posix.relative(path.posix.dirname(row.sourceFile), macro),
        packetSelection: receipt,
        nextAction: 'Verify selected successor and all pending checks before authorized execution.',
      },
    },
    { [macro]: '' },
  );
  const change = preview.changes[0];
  if (!change || preview.changes.length !== 1 || change.path !== row.sourceFile)
    throw new Refused('expected exactly one selection update');
  return change;
}

// Bind every proposed effect except the separately checked work approval and generated timestamp.
export function selectionDigest(plan: MigrationPlan, s: SuccessorSelection) {
  const inputs = { ...plan.inputs };
  delete inputs[s.trackerPath];
  return digest(
    jsonText({
      input: s.input,
      ...(s.scopeDigest ? { scopeDigest: s.scopeDigest } : {}),
      ...(s.pointerContext ? { pointerContext: s.pointerContext } : {}),
      ...(s.recoveredProof ? { recoveredProof: s.recoveredProof } : {}),
      successor: s.successor,
      tracker: s.trackerPath,
      inputs,
      references: plan.sourceReferences,
      execution: plan.execution,
      alignment: plan.alignment,
      effects: plan.operations
        .filter((op) => op.path !== s.trackerPath)
        .map((op) => [op.path, op.afterHash]),
    }),
  );
}

export function planPacketSuccessor(rootValue: string, input: SuccessorInput): MigrationPlan {
  const root = targetRoot(rootValue),
    c = input.candidate;
  if (
    !c ||
    c.stories !== false ||
    c.substantial !== true ||
    c.referenceMode !== 'versioned' ||
    c.retainSources !== true ||
    c.review?.kind !== 'accepted-design' ||
    !c.designs.includes(input.source) ||
    (c.prerequisiteEvidence && !input.impact) ||
    (!input.impact &&
      Array.isArray(input.dispositions) &&
      input.dispositions.some((d) => d.outcome !== undefined)) ||
    !Array.isArray(input.dispositions)
  )
    throw new Refused('successor requires reviewed versioned local inputs and explicit mapping');
  const ctx = selectionContext(root, input);
  const { row, previous, successor, report, resolution } = ctx;
  const map = input.dispositions;
  if (
    map.length !== previous.states.length ||
    new Set(map.map((d) => d.replacement)).size !== map.length ||
    previous.states.some(
      (old) =>
        !map.some((d) => d.id === old.sliceId && c.slices.some((n) => n.id === d.replacement)),
    )
  )
    throw new Refused('require one unique pending replacement per predecessor');
  if (fileHash(root, '.stavel/runtime/writer.lock') !== null)
    throw new Refused('pending writer requires journal recovery');
  if (plain(row.item.packetSelection) && row.item.packetSelection.successor !== input.predecessor) {
    const receipt = row.item.packetSelection;
    if (
      receipt.successor !== successor ||
      receipt.predecessor !== input.predecessor ||
      receipt.inputDigest !== digest(jsonText(input)) ||
      receipt.scopeDigest !== ctx.scopeDigest ||
      ctx.tracker !== readExecutionPacket(root, successor).manifest.macro
    )
      throw new Refused('selection conflicts or requires journal recovery');
    return mutationPlan({
      root,
      alignment: c.alignment,
      inputs: {
        ...previous.inputs,
        ...readExecutionPacket(root, successor).inputs,
        [row.sourceFile]: fileHash(root, row.sourceFile),
      },
      changes: [],
      kind: 'agent-assisted',
      source: input.source,
    });
  }
  if (
    ctx.tracker !== previous.manifest.macro ||
    (previous.manifest.selection &&
      (!plain(row.item.packetSelection) ||
        row.item.packetSelection.successor !== input.predecessor ||
        previous.manifest.selection.itemId !== input.itemId ||
        previous.manifest.selection.statusFile !== row.sourceFile))
  )
    throw new Refused('predecessor is not the active selection');
  const generated = planExecutionPacket({
    ...c,
    root,
    sourceRoot: undefined,
    config: resolution.config,
    resolution,
  });
  if (!generated.plan || !generated.manifest) throw new Refused('incomplete candidate');
  const selection = {
    registryFile: report.registryFile,
    itemId: input.itemId,
    capabilityId: input.capabilityId,
    statusFile: row.sourceFile,
  };
  const candidate = manifestContent({
    ...generated.manifest,
    selection,
    predecessor: input.predecessor,
  });
  const changes = generated.plan.operations.map((op) => ({
    path: op.path,
    reason: op.reason,
    content: op.path === successor ? Buffer.from(candidate) : Buffer.from(op.content!, 'base64'),
  }));
  const carry = input.impact
    ? carryProof(root, input, previous, generated.manifest, changes)
    : undefined;
  const inputs = {
    ...carry?.inputs,
    ...previous.inputs,
    ...generated.plan.inputs,
    ...ctx.inventory,
    ...Object.fromEntries(report.sources.map((x) => [x.path, x.sha256])),
  };
  const prepared = mutationPlan({
    root,
    alignment: c.alignment,
    inputs,
    changes,
    kind: 'agent-assisted',
    source: input.source,
    sourceReferences: [...(generated.plan.sourceReferences ?? []), ...(carry?.references ?? [])],
  });
  const s: SuccessorSelection = {
    input,
    ...(ctx.scopeDigest ? { scopeDigest: ctx.scopeDigest } : {}),
    ...(ctx.pointerContext ? { pointerContext: ctx.pointerContext } : {}),
    successor,
    at: prepared.createdAt,
    trackerPath: row.sourceFile,
    request: '',
    ...(carry ? { recoveredProof: carry.records } : {}),
  };
  s.request = selectionDigest(prepared, s);
  const change = selectionChange(ctx, s, generated.manifest.macro);
  prepared.operations.push({
    path: change.path,
    id: 'op-' + (prepared.operations.length + 1),
    kind: 'update',
    encoding: 'base64',
    content: Buffer.from(change.content).toString('base64'),
    beforeHash: change.beforeHash,
    afterHash: change.afterHash,
    reason: 'Publish validated successor selection last',
  });
  prepared.schemaVersion = 5;
  prepared.successorSelection = s;
  prepared.id = planDigest(prepared);
  return prepared;
}
