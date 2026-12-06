import path from 'node:path';
import { Refused, digest, fileBytes, fileHash } from '../filesystem/filesystem.service.js';
import { readExecutionPacket } from '../lifecycle/packet-reading.service.js';
import { ownerReference } from './references.service.js';
import { capability, identity, parse, plain, registry } from './work.schema.js';
import { bindWorkSources } from './source-bindings.service.js';
import type { WorkItem, WorkOptions, WorkReport } from './work.types.js';
import { retainedWorkLocation } from './retained-locations.service.js';

/** Frozen JSON preserves history; its former active pointers are historical observations only. */
export function readRetainedWorkHistory(
  report: WorkReport,
  marker: Buffer,
  options: WorkOptions,
): string[] {
  const migration = parse(marker, 'native work migration provenance');
  if (
    migration.schemaVersion !== 1 ||
    migration.backend !== 'markdown' ||
    !plain(migration.legacySources) ||
    !Array.isArray(migration.mappings) ||
    !Array.isArray(migration.historicalItems)
  )
    throw new Refused('invalid native migration provenance identity/source mappings');
  const mappings = new Map<string, Record<string, unknown>>();
  for (const mapping of migration.mappings) {
    if (!plain(mapping)) throw new Refused('invalid native migration identity mapping');
    identity(mapping.id, 'migration work id');
    if (mappings.has(mapping.id)) throw new Refused('duplicate native migration identity mapping');
    mappings.set(mapping.id, mapping);
  }
  const expectedSources = new Set<string>();
  const retained = (name: string): Buffer => {
    const expected = migration.legacySources as Record<string, unknown>;
    const bytes = fileBytes(report.target, name);
    if (typeof expected[name] !== 'string' || !bytes || digest(bytes) !== expected[name])
      throw new Refused(`retained historical JSON work authority changed: ${name}`);
    expectedSources.add(name);
    bindWorkSources(report, { [name]: digest(bytes) });
    return bytes;
  };
  const index = registry(
    parse(retained(report.registryFile), report.registryFile),
    report.registryFile,
  );
  const activeIds: string[] = [],
    historicalIds: string[] = [],
    seen = new Set<string>();
  for (const pointer of index.capabilities) {
    const name = ownerReference(report.target, report.registryFile, pointer.statusFile);
    const value = capability(parse(retained(name), name), name, pointer.id, options);
    for (const item of value.items) {
      const folded = item.id.normalize('NFC').toLowerCase();
      if (seen.has(folded))
        throw new Refused(`duplicate retained historical work identity: ${item.id}`);
      seen.add(folded);
      const mapping = mappings.get(item.id),
        historical = ['completed', 'cancelled'].includes(item.status);
      const original = ownerReference(report.target, name, item.record);
      if (
        !mapping ||
        mapping.ownerId !== pointer.id ||
        mapping.sourceFile !== name ||
        mapping.record !== original ||
        mapping.historical !== historical
      )
        throw new Refused(
          `native migration identity mapping conflicts with frozen history: ${item.id}`,
        );
      if (!historical) {
        activeIds.push(item.id);
        continue;
      }
      historicalIds.push(item.id);
      const current: WorkItem & { historicalOriginalReferences: Record<string, string> } = {
        ...item,
        historicalReadOnly: true,
        historicalOriginalReferences: {} as Record<string, string>,
      };
      let currentRecord = original;
      for (const field of ['record', 'tracker']) {
        if (typeof item[field] !== 'string') continue;
        current.historicalOriginalReferences[field] = item[field];
        const location = retainedWorkLocation(
          report.target,
          migration,
          ownerReference(report.target, name, item[field]),
        );
        const reference = location.path;
        const hash = fileHash(report.target, reference);
        if (hash === null)
          throw new Refused(`retained closed work source is unavailable: ${reference}`);
        if (location.sha256 && hash !== location.sha256)
          throw new Refused(`retained closed work location changed during discovery: ${reference}`);
        bindWorkSources(report, { [reference]: hash });
        current[field] = path.posix.relative(path.posix.dirname(name), reference);
        if (field === 'record') currentRecord = reference;
      }
      report.items.push({
        capabilityId: pointer.id,
        sourceFile: name,
        item: current,
      });
      const packet = `${path.posix.dirname(currentRecord)}/packet.manifest.json`;
      if (fileBytes(report.target, packet)) {
        const proof = readExecutionPacket(report.target, packet);
        bindWorkSources(report, proof.inputs, proof.sourceReferences);
      }
    }
  }
  const declaredHistorical = migration.historicalItems;
  if (
    mappings.size !== seen.size ||
    declaredHistorical.length !== historicalIds.length ||
    declaredHistorical.some((id) => typeof id !== 'string' || !historicalIds.includes(id)) ||
    new Set(declaredHistorical).size !== declaredHistorical.length ||
    Object.keys(migration.legacySources).some((name) => !expectedSources.has(name))
  )
    throw new Refused(
      'native migration provenance does not cover the exact frozen work identity set',
    );
  return activeIds;
}
