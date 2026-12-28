import path from 'node:path';
import { Refused, fileBytes, fileHash, relativeName } from '../filesystem/filesystem.service.js';
import type { MutationChange } from '../effects/effects.types.js';
import { readExecutionPacket } from '../lifecycle/packet-reading.service.js';
import { evidenceLocator, prepareSourceReference } from '../lifecycle/source-reference.service.js';
import { markdownWorkPlan } from './markdown-plan.service.js';
import { readMarkdownWork } from './markdown-reader.service.js';
import {
  localReference,
  parseMarkdownWork,
  removeMarkdownWork,
  replaceMarkdownWork,
} from './markdown-record.service.js';
import type { MarkdownWorkRecord } from './markdown.types.js';
import { workEvent } from './transition.service.js';
import { verifyProjectedEntry } from './inventory.service.js';
import { ownerReference } from './references.service.js';
import { identity, plain, validateItem } from './work.schema.js';
import type {
  ProjectedWorkFiles,
  WorkCreateInput,
  WorkItem,
  WorkOptions,
  WorkPlan,
  WorkReport,
  WorkUpdateInput,
} from './work.types.js';
import { timestamp } from './plan-envelope.service.js';
import {
  guardIdentity,
  requireNewType,
  validateWorkDependencies,
} from './markdown-dependencies.service.js';
import { bindWorkSources } from './source-bindings.service.js';

export function markdownRecordFromItem(
  item: WorkItem,
  ownerId: string,
  origin: string,
  target: string,
): MarkdownWorkRecord {
  const { record: _record, ...fields } = structuredClone(item);
  const value = {
    ...fields,
    id: item.id,
    title: item.title,
    ownerId,
    recordType: item.packetFile ? 'initiative' : 'capture',
    history: item.history ?? [],
  } as MarkdownWorkRecord;
  for (const key of ['sourceIdea', 'tracker'])
    if (typeof item[key] === 'string') value[key] = ownerReference(target, origin, item[key]);
  if (value.packetFile) {
    if (item.status !== 'active' && item.status !== 'planned')
      value.coordinationStatus = item.status;
    delete value.status;
    delete value.phase;
    delete value.implementationStatus;
    delete value.completedSlices;
    delete value.totalSlices;
    delete value.tracker;
    delete value.blockedBy;
  }
  return value;
}

function reportForMutation(options: WorkOptions) {
  const report = readMarkdownWork(options);
  if (!['ready', 'empty'].includes(report.state)) throw new Refused(report.issues.join('; '));
  return report;
}

function checkOwner(options: WorkOptions, ownerId: string): void {
  identity(ownerId, 'ownerId');
  if (options.owners?.length && !options.owners.some((owner) => owner.id === ownerId))
    throw new Refused(`native work requires an actual configured owner: ${ownerId}`);
}

function targetContent(options: WorkOptions, name: string, projected?: ProjectedWorkFiles): string {
  relativeName(name);
  if (projected?.[name] !== undefined && fileHash(options.target, name) !== null)
    throw new Refused(`projected canonical work record already exists: ${name}`);
  if (!(options.roots ?? ['docs/internal']).some((root) => name.startsWith(`${root}/`)))
    throw new Refused(`native record must be within configured discovery roots: ${name}`);
  const bytes = projected?.[name] ?? fileBytes(options.target, name);
  if (bytes === null || bytes === undefined)
    throw new Refused(`canonical native Markdown record is unavailable: ${name}`);
  if (!name.toLowerCase().endsWith('.md'))
    throw new Refused('canonical work knowledge must be Markdown');
  return Buffer.isBuffer(bytes) ? bytes.toString('utf8') : bytes;
}

function validateNativeItem(
  options: WorkOptions,
  report: WorkReport,
  name: string,
  value: MarkdownWorkRecord,
  projected?: ProjectedWorkFiles,
): void {
  if (!value.packetFile)
    validateItem({ ...value, record: path.posix.basename(name) }, name, options, 2);
  else {
    const packet = readExecutionPacket(options.target, value.packetFile);
    bindWorkSources(report, packet.inputs, packet.sourceReferences);
  }
  const item = { ...value, record: path.posix.basename(name) } as unknown as WorkItem;
  for (const field of ['sourceIdea', 'tracker'])
    if (typeof value[field] === 'string') item[field] = localReference(name, value[field]);
  verifyProjectedEntry(report, { capabilityId: value.ownerId, sourceFile: name, item }, projected);
}

export function createMarkdownWork(
  options: WorkOptions,
  input: WorkCreateInput,
  projected?: ProjectedWorkFiles,
): WorkPlan {
  const report = reportForMutation(options);
  checkOwner(options, input.capabilityId);
  if (!input.item)
    throw new Refused('native work create needs an item and its actual canonical Markdown record');
  if (input.item.history?.length)
    throw new Refused('new native work cannot import history; use explicit migration');
  if (input.item.status === 'completed')
    throw new Refused('new work cannot be created completed; use verified closure');
  const name = relativeName(
    input.recordFile ?? ownerReference(report.target, report.registryFile, input.statusFile),
  );
  const current = report.items.find(
    (entry) => entry.item.id.toLowerCase() === input.item!.id.toLowerCase(),
  );
  if (current) {
    const { history: _history, ...requested } = input.item;
    if (
      current.item.id === input.item.id &&
      current.capabilityId === input.capabilityId &&
      current.sourceFile === name &&
      Object.entries(requested).every(
        ([key, value]) => JSON.stringify(current.item[key]) === JSON.stringify(value),
      )
    )
      return markdownWorkPlan(options, report, 'create', []);
    throw new Refused(`native identity already exists; use explicit update: ${input.item.id}`);
  }
  requireNewType(input.item, report);
  const content = targetContent(options, name, projected);
  if (parseMarkdownWork(content, name))
    throw new Refused(`native record already declares another identity: ${name}`);
  const value = markdownRecordFromItem(input.item, input.capabilityId, name, report.target);
  validateNativeItem(options, report, name, value, projected);
  validateWorkDependencies({
    ...report,
    items: [
      ...report.items,
      {
        capabilityId: input.capabilityId,
        sourceFile: name,
        item: { ...input.item, status: String(value.coordinationStatus ?? input.item.status) },
      },
    ],
  });
  const proposed: MutationChange[] = [
    {
      path: name,
      content: replaceMarkdownWork(content, value, name),
      reason: 'capture one canonical native work authority',
    },
  ];
  for (const other of Object.keys(projected ?? {}))
    if (other !== name) throw new Refused(`unreferenced projected native record: ${other}`);
  return markdownWorkPlan(options, report, 'create', proposed);
}

/** Update the current accountable record; transferring it preserves the original capture bytes. */
export function updateMarkdownWork(
  options: WorkOptions,
  input: WorkUpdateInput,
  projected?: ProjectedWorkFiles,
  promotion = false,
): WorkPlan {
  const report = reportForMutation(options);
  const entry = report.items.find(
    (candidate) =>
      candidate.item.id === input.itemId && candidate.capabilityId === input.capabilityId,
  );
  if (!entry) throw new Refused(`unknown native work item: ${input.itemId}`);
  if (entry.item.historicalReadOnly)
    throw new Refused(
      'retained historical work is immutable; an explicit preserving reactivation mapping is required',
    );
  if (!plain(input.changes)) throw new Refused('work changes must be an object');
  guardIdentity(entry.item, input.changes, promotion);
  if ('coordinationStatus' in input.changes)
    throw new Refused(
      'update status through the TASK transition, never coordinationStatus directly',
    );
  if (entry.item.archive && 'record' in input.changes && input.changes.record !== entry.item.record)
    throw new Refused(
      'archived work cannot be relocated through work update; a preserving restore/rehome workflow is required',
    );
  if (
    !input.closureEvidence &&
    Object.entries(input.changes).every(
      ([key, value]) => JSON.stringify(entry.item[key]) === JSON.stringify(value),
    )
  )
    return markdownWorkPlan(options, report, 'update', []);
  for (const key of [
    'id',
    'ownerId',
    'recordType',
    'history',
    'capture',
    'closureReferences',
    'sectionLocations',
    'archive',
  ])
    if (
      key in input.changes &&
      JSON.stringify(input.changes[key]) !== JSON.stringify(entry.item[key])
    )
      throw new Refused(`native work update cannot replace ${key}`);
  const original = fileBytes(report.target, entry.sourceFile)!.toString('utf8');
  const parsed = parseMarkdownWork(original, entry.sourceFile)!;
  const destination =
    typeof input.changes.record === 'string'
      ? ownerReference(report.target, entry.sourceFile, input.changes.record)
      : entry.sourceFile;
  const target =
    destination === entry.sourceFile ? original : targetContent(options, destination, projected);
  if (destination !== entry.sourceFile && parseMarkdownWork(target, destination))
    throw new Refused('new accountable record already declares native authority');
  const value = {
    ...structuredClone(parsed.value),
    ...structuredClone(input.changes),
  } as MarkdownWorkRecord;
  const event = workEvent(entry.item, input, value, report, entry.sourceFile);
  delete value.record;
  for (const field of ['sourceIdea', 'tracker'])
    if (typeof input.changes[field] === 'string')
      value[field] = ownerReference(report.target, entry.sourceFile, input.changes[field]);
  const proposed: MutationChange[] = [];
  for (const key of ['completedSlices', 'totalSlices', 'blockedBy'])
    if (key in input.changes)
      throw new Refused(`native work ${key} is derived, not independently editable`);
  if (value.packetFile) {
    value.recordType = 'initiative';
    if (input.changes.status !== undefined) {
      if (['active', 'planned'].includes(String(input.changes.status)))
        delete value.coordinationStatus;
      else value.coordinationStatus = input.changes.status;
    }
    delete value.status;
    delete value.phase;
    delete value.implementationStatus;
    delete value.tracker;
    const packet = readExecutionPacket(report.target, value.packetFile);
    bindWorkSources(report, packet.inputs, packet.sourceReferences);
    const phase =
      value.coordinationStatus === 'completed'
        ? 'closed'
        : packet.closed
          ? 'verification'
          : 'implementation';
    const complete = packet.states.filter((state) => state.status === 'complete').length;
    const implementationStatus =
      complete === packet.states.length
        ? 'complete'
        : packet.states.some((state) => state.status !== 'planned')
          ? 'partial'
          : 'not-started';
    if (
      (input.changes.phase !== undefined && input.changes.phase !== phase) ||
      (input.changes.implementationStatus !== undefined &&
        input.changes.implementationStatus !== implementationStatus) ||
      (input.changes.tracker !== undefined && value.tracker !== packet.manifest.macro)
    )
      throw new Refused(
        'packet progress and macro tracker derive from canonical slices; requested independent state conflicts',
      );
  }
  if (
    entry.item.workType !== 'task' &&
    input.changes.status === 'completed' &&
    (entry.item.status !== 'completed' || input.closureEvidence)
  ) {
    if (value.packetFile && !readExecutionPacket(report.target, value.packetFile).closed)
      throw new Refused(
        'initiative closure requires all selected slices to complete or be explicitly cancelled',
      );
    if (!input.closureEvidence?.length)
      throw new Refused('native completion requires explicit verified closure evidence');
    const references = [];
    for (const evidence of input.closureEvidence) {
      const parts = evidence.split('#stavel-evidence=');
      if (parts.length > 2) throw new Refused('invalid native closure evidence locator');
      const name = ownerReference(report.target, entry.sourceFile, parts[0]!);
      const locator = evidenceLocator(
        `${name}${parts.length === 2 ? `#stavel-evidence=${parts[1]}` : ''}`,
      );
      if (name === destination && !locator.section)
        throw new Refused('whole-file self evidence is circular; use a bounded evidence section');
      const prepared = prepareSourceReference(
        report.target,
        `${name}${locator.section ? `#stavel-evidence=${locator.section}` : ''}`,
      );
      references.push(prepared.reference);
      report.sourceReferences = [...(report.sourceReferences ?? []), prepared.reference];
      proposed.push(...prepared.changes);
      for (const [path, sha256] of Object.entries(prepared.inputs))
        if (!report.sources.some((source) => source.path === path))
          report.sources.push({ path, sha256 });
    }
    value.closureReferences = references;
  } else if (input.changes.status !== undefined && input.changes.status !== 'completed') {
    if (value.closureReferences) value.previousClosureReferences = value.closureReferences;
    delete value.closureReferences;
  }
  value.history = [
    ...parsed.value.history,
    {
      at: timestamp(options),
      operation: 'update',
      changes: { ...input.changes, ...(input.completion ? { phase: 'closed' } : {}) },
      ...event,
      ...(input.closureEvidence
        ? {
            closureEvidence: input.closureEvidence,
            closureReferences: value.closureReferences,
            semanticAcceptance: 'caller-reviewed',
          }
        : {}),
    },
  ];
  validateNativeItem(options, report, destination, value, projected);
  validateWorkDependencies({
    ...report,
    items: report.items.map((candidate) =>
      candidate === entry
        ? {
            ...candidate,
            item: {
              ...entry.item,
              ...input.changes,
              history: value.history,
              ...(entry.item.workType === 'defect' ? { duplicateOf: value.duplicateOf } : {}),
              status: String(value.status ?? value.coordinationStatus ?? 'active'),
            },
          }
        : candidate,
    ),
  });
  proposed.push({
    path: destination,
    content: replaceMarkdownWork(target, value, destination),
    reason: 'update current native work authority',
  });
  if (destination !== entry.sourceFile)
    proposed.push({
      path: entry.sourceFile,
      content:
        `${removeMarkdownWork(original, entry.sourceFile).trimEnd()}\n\n` +
        `Current execution record: [${value.id}](<${localReference(entry.sourceFile, destination)}>).\n`,
      reason: 'transfer coordination authority while retaining literal original capture',
    });
  for (const name of Object.keys(projected ?? {}))
    if (name !== destination) throw new Refused(`unreferenced projected native work: ${name}`);
  return markdownWorkPlan(options, report, 'update', proposed);
}
