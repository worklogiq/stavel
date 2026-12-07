import {
  Refused,
  digest,
  fileBytes,
  jsonText,
  relativeName,
} from '../filesystem/filesystem.service.js';
import type { FrameworkConfig } from '../framework.types.js';
import { workOptionsForConfiguration } from './configuration.service.js';
import { readWork } from './reader.service.js';
import { ownerReference } from './references.service.js';
import { plain } from './work.schema.js';
import type { RetainedLocationEvent } from './retained-locations.types.js';
import type { ArchiveOrigin } from '../lifecycle/lifecycle.types.js';

const markerPath = '.stavel-config/work-migration.json';
const sha256 = /^[a-f0-9]{64}$/;

function aliases(value: unknown): Record<string, RetainedLocationEvent> {
  if (value === undefined) return {};
  if (!plain(value)) throw new Refused('retained work location aliases must be an object');
  for (const [name, event] of Object.entries(value)) {
    relativeName(name);
    if (
      !plain(event) ||
      event.schemaVersion !== 1 ||
      Object.hasOwn(event, 'packetId') === Object.hasOwn(event, 'workId') ||
      typeof (event.packetId ?? event.workId) !== 'string' ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(String(event.packetId ?? event.workId)) ||
      (event.workId !== undefined &&
        (typeof event.workOwnerId !== 'string' ||
          !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(event.workOwnerId))) ||
      !plain(event.from) ||
      !plain(event.to) ||
      event.from.path !== name ||
      event.from.path === event.to.path ||
      typeof event.id !== 'string' ||
      Object.keys(event).some(
        (key) =>
          !['schemaVersion', 'packetId', 'workId', 'workOwnerId', 'from', 'to', 'id'].includes(key),
      )
    )
      throw new Refused('invalid retained work location event');
    for (const target of [event.from, event.to]) {
      relativeName(target.path as string);
      if (
        typeof target.sha256 !== 'string' ||
        !sha256.test(target.sha256) ||
        Object.keys(target).some((key) => !['path', 'sha256'].includes(key))
      )
        throw new Refused('invalid retained work location identity/hash');
    }
    const { id, ...body } = event;
    if (digest(jsonText(body)) !== id)
      throw new Refused('retained work location event checksum mismatch');
  }
  return value as unknown as Record<string, RetainedLocationEvent>;
}

/** Follow immutable location events without editing the frozen work record or its original pointers. */
export function retainedWorkLocation(
  root: string,
  metadata: Record<string, unknown>,
  original: string,
): { path: string; sha256?: string } {
  const events = aliases(metadata.locationAliases),
    seen = new Set<string>();
  let location = original,
    expected: string | undefined;
  while (events[location]) {
    if (seen.has(location)) throw new Refused('cyclic retained work location aliases');
    seen.add(location);
    const event = events[location]!;
    if (expected !== undefined && expected !== event.from.sha256)
      throw new Refused('retained work location hash chain mismatch');
    location = event.to.path;
    expected = event.to.sha256;
  }
  if (expected !== undefined) {
    const bytes = fileBytes(root, location);
    if (!bytes || digest(bytes) !== expected)
      throw new Refused(
        `retained closed work location integrity mismatch or source unavailable: ${location}`,
      );
  }
  return { path: location, ...(expected ? { sha256: expected } : {}) };
}

/** Called after archive rendering: event targets pin the exact final bytes that the checked plan will create. */
export function archiveRetainedWorkLocations(
  root: string,
  config: FrameworkConfig,
  mapping: Record<string, string>,
  contents: Map<string, Buffer>,
  inputs: Record<string, string | null>,
  identity: string | ArchiveOrigin,
): void {
  const options = workOptionsForConfiguration(root, config);
  const bytes = options.backend === 'markdown' ? fileBytes(root, markerPath) : null;
  if (!bytes) return;
  const report = readWork(options);
  if (!['ready', 'empty'].includes(report.state)) throw new Refused(report.issues.join('; '));
  const metadata = JSON.parse(bytes.toString('utf8')) as Record<string, unknown>;
  const events = structuredClone(aliases(metadata.locationAliases));
  let changed = false;
  for (const entry of report.items.filter((entry) => entry.item.historicalReadOnly)) {
    const originals = entry.item.historicalOriginalReferences as Record<string, string>;
    for (const reference of Object.values(originals)) {
      const original = ownerReference(root, entry.sourceFile, reference);
      const current = retainedWorkLocation(root, metadata, original).path;
      const destination = mapping[current];
      if (!destination) continue;
      const before = fileBytes(root, current)!;
      const after = contents.get(current) ?? before;
      const body = {
        schemaVersion: 1 as const,
        ...(typeof identity === 'string' ? { packetId: identity } : identity),
        from: { path: current, sha256: digest(before) },
        to: { path: destination, sha256: digest(after) },
      };
      events[current] = { ...body, id: digest(jsonText(body)) };
      changed = true;
      inputs[current] = digest(before);
    }
  }
  if (changed) {
    inputs[markerPath] = digest(bytes);
    contents.set(markerPath, Buffer.from(jsonText({ ...metadata, locationAliases: events })));
  }
}
