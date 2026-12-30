import { bindWorkSources } from './source-bindings.service.js';
import { assessWork } from './assessment.service.js';
import { completionBasis } from './completion.service.js';
import { Refused } from '../filesystem/filesystem.service.js';
import { plain, text } from './work.schema.js';
import type { WorkItem, WorkReport } from './work.types.js';

type Entry = WorkReport['items'][number];
const key = (entry: Entry) => entry.capabilityId + ':' + entry.item.id;

export function requireNewType(item: WorkItem, report: WorkReport) {
  if (item.workType !== 'idea' && item.workType !== 'task' && item.workType !== 'defect')
    throw new Refused('new native work requires a supported workType: idea, defect or task');
  if (report.items.some((e) => e.item.id.toLowerCase() === item.id.toLowerCase()))
    throw new Refused('duplicate case-insensitive work item identity: ' + item.id);
}

export function guardIdentity(item: WorkItem, changes: Record<string, unknown>, promotion = false) {
  if ('blockedBy' in changes) throw new Refused('blockedBy is derived and cannot be edited');
  for (const field of ['capture', 'workType', 'promotion', 'sourceIdea']) {
    if (promotion && field !== 'capture') continue;
    if (field in changes && JSON.stringify(changes[field]) !== JSON.stringify(item[field]))
      throw new Refused('work update cannot replace ' + field + '; use an explicit transition');
  }
}

function edges() {
  return {
    children: [] as string[],
    ancestors: [] as string[],
    openDescendants: [] as string[],
    blocks: [] as string[],
    relatedTo: [] as string[],
    remediations: [] as string[],
    duplicates: [] as string[],
  };
}

/** Resolve the same directed declarations for both stores. Never persist the inverse view. */
export type WorkViews = Map<Entry, ReturnType<typeof edges>>;
export function validateWorkDependencies(report: WorkReport, views: WorkViews = new Map()) {
  const byKey = new Map(report.items.map((e) => [key(e), e]));
  const byId = new Map<string, Entry | null>(),
    requests = new Set<string>();
  for (const e of report.items) views.set(e, edges());
  for (const e of report.items) {
    const id = e.item.id.toLowerCase(),
      prior = byId.get(id);
    if (
      prior !== undefined &&
      (e.item.capture || prior?.item.capture || (prior && prior.item.id !== e.item.id))
    )
      throw new Refused(
        'ambiguous work identity ' +
          e.item.id +
          ' is shared by conflicting canonical owners. ' +
          'Reconcile ' +
          (prior ? key(prior) : 'the existing records') +
          ' and ' +
          key(e) +
          ' before writing.',
      );
    byId.set(id, prior === undefined ? e : null);
    if (plain(e.item.capture) && e.item.capture.requestId !== undefined) {
      const request = e.item.capture.requestId;
      text(request, 'capture request ID');
      if (requests.has(request))
        throw new Refused(
          'capture request ID is duplicated in work records; resolve conflicting histories',
        );
      requests.add(request);
    }
  }
  const name = (e: Entry) => (byId.get(e.item.id.toLowerCase()) ? e.item.id : key(e));
  const resolve = (reference: string, field: string) => {
    const destination = byKey.get(reference) ?? byId.get(reference.toLowerCase());
    if (destination === null)
      throw new Refused('ambiguous native ' + field + ' ' + reference + '; qualify with owner:id');
    if (!destination || (destination.item.id !== reference && key(destination) !== reference))
      throw new Refused('unknown native ' + field + ' ' + reference);
    return destination;
  };
  const parents = new Map<Entry, Entry>(),
    depends = new Map<Entry, Entry[]>();
  for (const e of report.items) {
    const item = e.item,
      view = views.get(e)!;
    const list = (field: string, single = false) => {
      const raw = item[field] === undefined ? [] : single ? [item[field]] : item[field];
      if (!Array.isArray(raw) || raw.some((v) => typeof v !== 'string'))
        throw new Refused(item.id + ': ' + field + ' must be distinct native work identities');
      const entries = raw.map((ref) =>
        resolve(ref, field === 'dependencies' ? 'dependency' : field),
      );
      if (new Set(entries).size !== raw.length)
        throw new Refused(item.id + ': ' + field + ' must be distinct native work identities');
      if (entries.includes(e)) throw new Refused('cyclic native work ' + field + ' at ' + item.id);
      return entries;
    };
    const [parent] = list('parent', true);
    if (parent) {
      parents.set(e, parent);
      views.get(parent)!.children.push(name(e));
    }
    const dependencies = list('dependencies');
    depends.set(e, dependencies);
    for (const dep of dependencies) views.get(dep)!.blocks.push(name(e));
    for (const related of list('relatedTo')) {
      if (view.relatedTo.includes(name(related)))
        throw new Refused('relatedTo must be declared only once');
      view.relatedTo.push(name(related));
      views.get(related)!.relatedTo.push(name(e));
    }
    for (const defect of list('remediates')) {
      if (item.workType !== 'task' || defect.item.workType !== 'defect')
        throw new Refused('remediates requires task to defect');
      views.get(defect)!.remediations.push(name(e));
    }
    const [canonical] = list('duplicateOf', true);
    if (canonical) {
      if (
        item.workType !== 'defect' ||
        canonical.item.workType !== 'defect' ||
        canonical.item.duplicateOf !== undefined
      )
        throw new Refused('duplicateOf requires a distinct canonical defect without chains');
      views.get(canonical)!.duplicates.push(name(e));
    }
  }
  const visiting = new Set<Entry>(),
    visited = new Set<Entry>();
  function visit(e: Entry) {
    if (visiting.has(e)) throw new Refused('cyclic native work dependencies at ' + name(e));
    if (visited.has(e)) return;
    visiting.add(e);
    for (const dep of depends.get(e)!) visit(dep);
    const blocked = depends
      .get(e)!
      .filter(({ item, capabilityId }) => {
        if (item.status !== 'completed') return true;
        if (item.workType !== 'task') return false;
        if (completionBasis(item) !== 'reviewed') return true;
        const inputs: Record<string, string | null> = {};
        if (assessWork(report.target, capabilityId, item, inputs).findings.length) return true;
        bindWorkSources(report, inputs);
        return false;
      })
      .map(name);
    if (report.backend === 'markdown' || e.item.dependencies !== undefined)
      e.item.blockedBy = blocked;
    visiting.delete(e);
    visited.add(e);
  }
  for (const e of report.items) {
    visit(e);
    const seen = new Set([e]);
    for (let p = parents.get(e); p; p = parents.get(p)) {
      if (seen.has(p)) throw new Refused('cyclic native work parent at ' + name(e));
      seen.add(p);
      views.get(e)!.ancestors.push(name(p));
      if (!['completed', 'cancelled'].includes(e.item.status))
        views.get(p)!.openDescendants.push(name(e));
    }
  }
  return views;
}
