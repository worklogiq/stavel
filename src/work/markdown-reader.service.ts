import { completionBasis } from './completion.service.js';
import path from 'node:path';
import { sourceInventory } from '../effects/source-inventory.service.js';
import { Refused, digest, fileBytes, fileHash } from '../filesystem/filesystem.service.js';
import { readExecutionPacket } from '../lifecycle/packet-reading.service.js';
import { readSourceReference } from '../lifecycle/source-reference.service.js';
import type { SourceReference } from '../lifecycle/lifecycle.types.js';
import { verifyCaptures, verifyInventory } from './inventory.service.js';
import { settings } from './configuration.service.js';
import { localReference, parseMarkdownWork } from './markdown-record.service.js';
import type { MarkdownWorkRecord } from './markdown.types.js';
import { validateItem } from './work.schema.js';
import type { WorkItem, WorkOptions, WorkReport } from './work.types.js';
import { validateWorkDependencies, type WorkViews } from './markdown-dependencies.service.js';
import { bindWorkSources } from './source-bindings.service.js';
import { readRetainedWorkHistory } from './retained-history.service.js';

export const WORK_MIGRATION_RECORD = '.stavel-config/work-migration.json';

export function markdownRoots(options: WorkOptions): string[] {
  return options.roots ?? ['docs/internal'];
}

export function deriveMarkdownWorkItem(
  report: WorkReport,
  name: string,
  value: MarkdownWorkRecord,
  options: WorkOptions,
): WorkItem {
  const item = {
    ...value,
    record: path.posix.basename(name),
    ...(value.sourceIdea ? { sourceIdea: localReference(name, value.sourceIdea) } : {}),
    ...(typeof value.tracker === 'string' ? { tracker: localReference(name, value.tracker) } : {}),
  } as unknown as WorkItem;
  const historicalReferences: SourceReference[] = [];
  for (const event of value.history) {
    if (!event || typeof event !== 'object' || !('closureReferences' in event)) continue;
    if (!Array.isArray(event.closureReferences))
      throw new Refused(`${name}: invalid historical closure references`);
    historicalReferences.push(...(event.closureReferences as SourceReference[]));
  }
  if (Array.isArray(value.previousClosureReferences))
    historicalReferences.push(...(value.previousClosureReferences as SourceReference[]));
  if (value.packetFile) {
    const packet = readExecutionPacket(report.target, value.packetFile);
    bindWorkSources(report, packet.inputs, packet.sourceReferences);
    const complete = packet.states.filter((state) => state.status === 'complete').length;
    const anyProgress = packet.states.some((state) => state.status !== 'planned');
    const coordination = value.coordinationStatus;
    if (
      coordination !== undefined &&
      !['paused', 'blocked', 'cancelled', 'completed'].includes(String(coordination))
    )
      throw new Refused(`${name}: invalid coordination status`);
    if (
      coordination === 'completed' &&
      !packet.closed &&
      completionBasis(value as unknown as WorkItem) !== 'user-directed'
    )
      throw new Refused(`${name}: initiative closure contradicts incomplete slices`);
    item.status = String(coordination ?? (anyProgress ? 'active' : 'planned'));
    item.phase =
      coordination === 'completed' ? 'closed' : packet.closed ? 'verification' : 'implementation';
    item.implementationStatus =
      complete === packet.states.length ? 'complete' : anyProgress ? 'partial' : 'not-started';
    item.completedSlices = complete;
    item.totalSlices = packet.states.length;
    item.nextAction =
      typeof value.nextAction === 'string'
        ? value.nextAction
        : packet.closed
          ? 'Verify initiative closure against acceptance.'
          : `Ready slices: ${packet.ready.join(', ') || 'none'}.`;
    item.blockers = Array.isArray(value.blockers) ? (value.blockers as string[]) : [];
    item.mode = typeof value.mode === 'string' ? value.mode : 'EXECUTE';
    item.tracker = localReference(name, packet.manifest.macro);
  }
  if (
    item.status === 'completed' &&
    (item.workType !== 'task' || value.closureReferences !== undefined)
  ) {
    if (!Array.isArray(value.closureReferences) || !value.closureReferences.length)
      throw new Refused(`${name}: completed native work needs verifiable closure references`);
    historicalReferences.push(...(value.closureReferences as SourceReference[]));
  }
  const seen = new Set<string>();
  for (const original of historicalReferences) {
    let reference = original;
    if (reference.kind === 'section' && value.sectionLocations) {
      const locations = value.sectionLocations as Record<string, string>,
        visited = new Set<string>();
      let location = reference.path;
      while (locations[location]) {
        if (visited.has(location))
          throw new Refused(`${name}: cyclic historical evidence location mapping`);
        visited.add(location);
        location = locations[location]!;
      }
      reference = { ...reference, path: location };
    }
    const key = JSON.stringify(reference);
    if (seen.has(key)) continue;
    seen.add(key);
    bindWorkSources(report, readSourceReference(report.target, reference).inputs, [reference]);
  }
  validateItem(item, name, options, 2);
  return item;
}

/** Discover explicit canonical records; no tracked registry, cache or capability ledger is created. */
export function readMarkdownWork(options: WorkOptions, views?: WorkViews): WorkReport {
  const { target, registryFile } = settings(options);
  const report: WorkReport = {
    backend: 'markdown',
    state: 'invalid',
    target,
    registryFile,
    capabilities: [],
    items: [],
    sources: [],
    issues: [],
  };
  try {
    if (options.disabled) throw new Refused('native work participation is disabled');
    let migratedActiveIds: string[] = [];
    const legacy = fileBytes(target, registryFile),
      marker = fileBytes(target, WORK_MIGRATION_RECORD);
    bindWorkSources(report, {
      [registryFile]: legacy ? digest(legacy) : null,
      [WORK_MIGRATION_RECORD]: marker ? digest(marker) : null,
    });
    if (legacy && !marker) {
      report.state = 'migration-needed';
      report.issues.push(
        'existing JSON work authority requires explicit work migrate before selecting Markdown',
      );
      return report;
    }
    if (marker) {
      migratedActiveIds = readRetainedWorkHistory(report, marker, options);
    }
    const roots = markdownRoots(options),
      files = sourceInventory(target, roots);
    report.sourceInventories = [{ roots, files }];
    const ids = new Set(report.items.map((entry) => entry.item.id.toLowerCase()));
    for (const name of files) {
      const bytes = fileBytes(target, name);
      if (!bytes) throw new Refused(`native discovery input disappeared: ${name}`);
      bindWorkSources(report, { [name]: digest(bytes) });
      const parsed = parseMarkdownWork(bytes.toString('utf8'), name);
      if (!parsed) continue;
      const value = parsed.value,
        key = value.id.normalize('NFC').toLowerCase();
      if (ids.has(key)) throw new Refused(`duplicate canonical work identity: ${value.id}`);
      ids.add(key);
      if (options.owners?.length && !options.owners.some((owner) => owner.id === value.ownerId))
        throw new Refused(`${name}: native work owner is not configured: ${value.ownerId}`);
      report.items.push({
        capabilityId: value.ownerId,
        sourceFile: name,
        item: deriveMarkdownWorkItem(report, name, value, options),
      });
    }
    verifyInventory(target, roots, true);
    validateWorkDependencies(report, views);
    verifyCaptures(report);
    for (const id of migratedActiveIds)
      if (!report.items.some((entry) => entry.item.id === id))
        throw new Refused(`migrated canonical work source is unavailable: ${id}`);
    report.state = report.items.length ? 'ready' : 'empty';
  } catch (error) {
    report.state = 'invalid';
    report.issues.push((error as Error).message);
  }
  return report;
}
