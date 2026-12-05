import { Refused } from '../filesystem/filesystem.service.js';
import type { WorkCapability, WorkItem, WorkOptions, WorkRegistry } from './work.types.js';

const defaultModes = [
  'IDEA',
  'TASK',
  'PHILOSOPHY',
  'EXPLORE',
  'EXPERIMENT',
  'DESIGN',
  'PLAN',
  'EXECUTE',
  'VIBE',
  'STRICT',
  'REVIEW',
  'CLOSE',
];

const defaultPhases = [
  'exploration',
  'experiment',
  'design',
  'planning',
  'slice-planning',
  'implementation',
  'verification',
  'closure',
  'closed',
];

const defaultStatuses = ['planned', 'active', 'paused', 'blocked', 'completed', 'cancelled'];

export const plain = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export function text(value: unknown, label: string): asserts value is string {
  if (typeof value !== 'string' || !value.trim())
    throw new Refused(`${label}: expected nonempty text`);
}

export function identity(value: unknown, label: string): asserts value is string {
  text(value, label);
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(value))
    throw new Refused(`${label}: invalid stable identity`);
}

export function parse(bytes: Buffer, name: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
    if (!plain(value)) throw new Error('expected object');
    return value;
  } catch (error) {
    throw new Refused(`${name}: invalid JSON: ${(error as Error).message}`);
  }
}

function version(value: Record<string, unknown>, name: string): 1 | 2 {
  if (value.schemaVersion !== 1 && value.schemaVersion !== 2)
    throw new Refused(`${name}: unsupported work schema version ${String(value.schemaVersion)}`);
  return value.schemaVersion;
}

export function registry(value: Record<string, unknown>, name: string): WorkRegistry {
  version(value, name);
  if (Object.keys(value).some((key) => !['schemaVersion', 'capabilities'].includes(key)))
    throw new Refused(`${name}: registry is pointer-only; unsupported cached/unknown field`);
  if (!Array.isArray(value.capabilities))
    throw new Refused(`${name}: capabilities must be an array`);
  const ids = new Set<string>();
  const files = new Set<string>();
  for (const entry of value.capabilities) {
    if (!plain(entry) || Object.keys(entry).some((key) => !['id', 'statusFile'].includes(key)))
      throw new Refused(`${name}: registration must contain id/statusFile only`);
    identity(entry.id, `${name} capability id`);
    text(entry.statusFile, `${name} statusFile`);
    const key = entry.id.toLowerCase();
    const file = entry.statusFile.normalize('NFC').toLowerCase();
    if (ids.has(key) || files.has(file))
      throw new Refused(`${name}: duplicate capability identity or status file`);
    ids.add(key);
    files.add(file);
  }
  return value as unknown as WorkRegistry;
}

export function validateItem(
  item: unknown,
  name: string,
  options: WorkOptions,
  schemaVersion: number,
): asserts item is WorkItem {
  if (!plain(item)) throw new Refused(`${name}: work item must be an object`);
  identity(item.id, `${name} item id`);
  for (const field of [
    'title',
    'status',
    'phase',
    'mode',
    'implementationStatus',
    'record',
    'nextAction',
  ])
    text(item[field], `${name} ${field}`);
  if (!(options.statuses ?? defaultStatuses).includes(item.status as string))
    throw new Refused(`${name}: unconfigured status ${item.status}`);
  if (!(options.phases ?? defaultPhases).includes(item.phase as string))
    throw new Refused(`${name}: unconfigured phase ${item.phase}`);
  if (!(options.modes ?? defaultModes).includes(item.mode as string))
    throw new Refused(`${name}: unconfigured mode ${item.mode}`);
  if (!Array.isArray(item.blockers) || item.blockers.some((blocker) => typeof blocker !== 'string'))
    throw new Refused(`${name}: blockers must be a text array`);
  if ((schemaVersion === 2 || item.history !== undefined) && !Array.isArray(item.history))
    throw new Refused(`${name}: history must be an array`);
  if (item.tracker !== undefined) text(item.tracker, `${name} tracker`);
}

export function capability(
  value: Record<string, unknown>,
  name: string,
  id: string,
  options: WorkOptions,
): WorkCapability {
  const schemaVersion = version(value, name);
  identity(value.capabilityId, `${name} capabilityId`);
  if (value.capabilityId !== id)
    throw new Refused(`${name}: capability identity differs from registry: ${id}`);
  for (const field of ['title', 'owner', 'updated']) text(value[field], `${name} ${field}`);
  if (!Array.isArray(value.items)) throw new Refused(`${name}: items must be an array`);
  const ids = new Set<string>();
  for (const item of value.items) {
    validateItem(item, name, options, schemaVersion);
    if (ids.has(item.id.toLowerCase()))
      throw new Refused(`${name}: duplicate item identity ${item.id}`);
    ids.add(item.id.toLowerCase());
  }
  return value as unknown as WorkCapability;
}
