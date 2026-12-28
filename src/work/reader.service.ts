import { Refused, digest, fileBytes, fileHash } from '../filesystem/filesystem.service.js';
import { verifyCaptures, verifyInventory } from './inventory.service.js';
import { validateWorkDependencies, type WorkViews } from './markdown-dependencies.service.js';
import { verifyLegacyProof } from './legacy-proof.service.js';
import { settings } from './configuration.service.js';
import { ownerReference, resolveReference } from './references.service.js';
import { capability, parse, registry } from './work.schema.js';
import type { WorkOptions, WorkReport } from './work.types.js';
import { readMarkdownWork } from './markdown-reader.service.js';

/** Read actual owners; invalid/unavailable sources never become a successful empty list. */
export function readWork(options: WorkOptions): WorkReport {
  return readWorkSources(options);
}

export function readWorkSources(options: WorkOptions, views?: WorkViews): WorkReport {
  if (options.backend === 'markdown') return readMarkdownWork(options, views);
  const { target, registryFile } = settings(options);
  const report: WorkReport = {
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
    const bytes = fileBytes(target, registryFile);
    report.sources.push({ path: registryFile, sha256: bytes ? digest(bytes) : null });
    if (!bytes) {
      verifyInventory(target, [registryFile]);
      report.state = 'missing';
      report.issues.push(`${registryFile}: work registry is unavailable`);
      return report;
    }
    const value = registry(parse(bytes, registryFile), registryFile);
    report.registry = value;
    report.sources[0]!.schemaVersion = value.schemaVersion;
    const registeredFiles = new Set<string>();
    for (const entry of value.capabilities) {
      const name = resolveReference(target, registryFile, entry.statusFile);
      const key = name.normalize('NFC').toLowerCase();
      if (registeredFiles.has(key))
        throw new Refused(`${registryFile}: duplicate resolved capability source: ${name}`);
      registeredFiles.add(key);
      const capBytes = fileBytes(target, name);
      report.sources.push({ path: name, sha256: capBytes ? digest(capBytes) : null });
      if (!capBytes) throw new Refused(`${name}: registered capability source is unavailable`);
      const record = capability(parse(capBytes, name), name, entry.id, options);
      report.sources.at(-1)!.schemaVersion = record.schemaVersion;
      report.capabilities.push({ sourceFile: name, record });
      for (const item of record.items) {
        verifyLegacyProof(report, item);
        for (const field of ['record', 'tracker']) {
          if (item[field] === undefined) continue;
          const reference = ownerReference(target, name, item[field] as string);
          const hash = fileHash(target, reference);
          if (!report.sources.some((source) => source.path === reference))
            report.sources.push({ path: reference, sha256: hash });
          if (hash === null)
            throw new Refused(`${name}: ${field} source is unavailable: ${reference}`);
        }
        report.items.push({ capabilityId: entry.id, sourceFile: name, item: { ...item } });
      }
    }
    validateWorkDependencies(report, views);
    verifyCaptures(report);
    verifyInventory(
      target,
      report.sources.map((s) => s.path),
    );
    report.state =
      value.schemaVersion === 1 || report.capabilities.some((cap) => cap.record.schemaVersion === 1)
        ? 'migration-needed'
        : report.items.length
          ? 'ready'
          : 'empty';
    if (report.state === 'migration-needed')
      report.issues.push(
        'work schema version 1 requires explicit work migrate preview/apply before mutation',
      );
  } catch (error) {
    report.issues.push((error as Error).message);
    report.state = 'invalid';
  }
  return report;
}

export function readable(options: WorkOptions, old = false): WorkReport {
  const report = readWork(options);
  if (
    report.state === 'invalid' ||
    report.state === 'missing' ||
    (!old && report.state === 'migration-needed')
  )
    throw new Refused(report.issues.join('; '));
  return report;
}
