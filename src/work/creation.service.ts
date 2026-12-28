import { guardAssociationInput, guardOrdinaryMutation } from './selection-guards.service.js';
import { Refused, fileBytes, jsonText, posix } from '../filesystem/filesystem.service.js';
import { settings } from './configuration.service.js';
import { change, plan, timestamp } from './plan-envelope.service.js';
import { requireNewType, validateWorkDependencies } from './markdown-dependencies.service.js';
import { readWork } from './reader.service.js';
import { verifyProjectedEntry } from './inventory.service.js';
import { resolveReference } from './references.service.js';
import { updateWorkPlan } from './update.service.js';
import { identity, registry, text, validateItem } from './work.schema.js';
import type {
  ProjectedWorkFiles,
  WorkCapability,
  WorkCreateInput,
  WorkOptions,
  WorkPlan,
  WorkRegistry,
} from './work.types.js';
import { createMarkdownWork } from './markdown-mutation.service.js';

/** statusFile is relative to the registry, while item record/tracker paths are relative to the capability file. */
export function planWorkCreate(options: WorkOptions, input: WorkCreateInput): WorkPlan {
  if (input.item) guardAssociationInput(options, input.item);
  const value = createWorkPlan(options, input);
  guardOrdinaryMutation(value.target, value.changes, value.registryFile);
  return value;
}

export function createWorkPlan(
  options: WorkOptions,
  input: WorkCreateInput,
  projected?: ProjectedWorkFiles,
): WorkPlan {
  if (input.item && Object.hasOwn(input.item, 'archive'))
    throw new Refused(
      'work create cannot import archive facts; use supported archival or a preserving migration',
    );
  if (options.backend === 'markdown') return createMarkdownWork(options, input, projected);
  const { target, registryFile, runtimeDirectory } = settings(options);
  identity(input.capabilityId, 'capabilityId');
  text(input.title, 'title');
  text(input.owner, 'owner');
  const report = readWork(options);
  if (!['missing', 'empty', 'ready'].includes(report.state))
    throw new Refused(report.issues.join('; '));
  const current = report.registry ?? { schemaVersion: 2, capabilities: [] };
  const name = resolveReference(target, registryFile, input.statusFile);
  if (
    name === registryFile ||
    name === runtimeDirectory ||
    name.startsWith(`${runtimeDirectory}/`) ||
    name.startsWith('.stavel/runtime/')
  )
    throw new Refused('capability record collides with registry/runtime state');
  const registered = current.capabilities.find(
    (entry) => entry.id.toLowerCase() === input.capabilityId.toLowerCase(),
  );
  const existing = report.capabilities.find((entry) => entry.sourceFile === name);
  if (registered) {
    if (
      registered.id !== input.capabilityId ||
      registered.statusFile !== input.statusFile ||
      !existing ||
      existing.record.title !== input.title ||
      existing.record.owner !== input.owner
    )
      throw new Refused('capability registration conflicts with existing data');
    if (input.item) {
      const existingItem = existing.record.items.find((item) => item.id === input.item!.id);
      const { history: _history, ...requested } = input.item;
      if (
        existingItem &&
        Object.entries(requested).every(
          ([key, value]) => jsonText(existingItem[key]) === jsonText(value),
        )
      )
        return plan(options, 'create', report.sources, []);
      if (existingItem)
        throw new Refused('work item creation conflicts with existing data; use explicit update');
      if (input.item.history?.length)
        throw new Refused('new work cannot import history through create; use supported migration');
      return updateWorkPlan(
        options,
        { capabilityId: input.capabilityId, itemId: input.item.id, changes: requested, add: true },
        projected,
      );
    }
    return plan(options, 'create', report.sources, []);
  }
  if (
    current.capabilities.some(
      (entry) =>
        resolveReference(target, registryFile, entry.statusFile).toLowerCase() ===
        name.toLowerCase(),
    ) ||
    fileBytes(target, name)
  )
    throw new Refused(`capability destination already exists or is registered: ${name}`);
  const record: WorkCapability = {
    schemaVersion: 2,
    capabilityId: input.capabilityId,
    title: input.title,
    owner: input.owner,
    updated: timestamp(options),
    items: [],
  };
  if (input.item) {
    const item = structuredClone(input.item);
    item.history ??= [];
    validateItem(item, name, options, 2);
    if (item.status === 'completed')
      throw new Refused('new work cannot be created completed; use verified closure');
    verifyProjectedEntry(
      report,
      { capabilityId: input.capabilityId, sourceFile: name, item },
      projected,
    );
    requireNewType(item, report);
    validateWorkDependencies({
      ...report,
      items: [
        ...report.items,
        { capabilityId: input.capabilityId, sourceFile: name, item: { ...item } },
      ],
    });
    record.items.push(item);
  }
  const next: WorkRegistry = {
    schemaVersion: 2,
    capabilities: [
      ...current.capabilities,
      { id: input.capabilityId, statusFile: posix(input.statusFile) },
    ],
  };
  registry(next as unknown as Record<string, unknown>, registryFile);
  return plan(options, 'create', report.sources, [
    change(target, name, record),
    change(target, registryFile, next),
  ]);
}
