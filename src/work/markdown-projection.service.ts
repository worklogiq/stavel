import { Refused, fileBytes } from '../filesystem/filesystem.service.js';
import type { MutationChange } from '../effects/effects.types.js';
import { validateWorkDependencies, requireNewType } from './markdown-dependencies.service.js';
import { parseMarkdownWork } from './markdown-record.service.js';
import { deriveMarkdownWorkItem } from './markdown-reader.service.js';
import type { WorkOptions, WorkReport } from './work.types.js';

/** Validate the complete resulting authority graph before a migration can become applicable. */
export function validateMarkdownProjection(
  options: WorkOptions,
  report: WorkReport,
  changes: MutationChange[],
  historicalIds: string[],
): void {
  const projected = new Map(changes.map((change) => [change.path, change.content]));
  const historical = report.items.filter((entry) => historicalIds.includes(entry.item.id));
  const prospective: WorkReport = { ...report, items: [...historical] };
  const seen = new Set(historical.map((entry) => entry.item.id.normalize('NFC').toLowerCase()));
  const files = new Set(report.sourceInventories?.flatMap((inventory) => inventory.files) ?? []);
  for (const change of changes)
    if (change.path.toLowerCase().endsWith('.md')) files.add(change.path);
  for (const name of files) {
    const content = projected.has(name) ? projected.get(name) : fileBytes(report.target, name);
    if (content === null || content === undefined)
      throw new Refused(`projected canonical source is unavailable: ${name}`);
    const parsed = parseMarkdownWork(Buffer.from(content).toString('utf8'), name);
    if (!parsed) continue;
    const value = parsed.value,
      key = value.id.normalize('NFC').toLowerCase();
    if (seen.has(key))
      throw new Refused(`duplicate projected canonical work identity: ${value.id}`);
    seen.add(key);
    if (options.owners?.length && !options.owners.some((owner) => owner.id === value.ownerId))
      throw new Refused(`projected native work owner is not configured: ${value.ownerId}`);
    prospective.items.push({
      capabilityId: value.ownerId,
      sourceFile: name,
      item: deriveMarkdownWorkItem(prospective, name, value, options),
    });
  }
  validateWorkDependencies(prospective);
  for (const projected of prospective.items) {
    const prior = report.items.find(
      (e) => e.item.id === projected.item.id && e.capabilityId === projected.capabilityId,
    );
    if (!prior) requireNewType(projected.item, report);
    else if (prior.item.workType !== projected.item.workType)
      throw new Refused('projected migration cannot change workType');
  }
  for (const original of report.items)
    if (
      !prospective.items.some(
        (entry) =>
          entry.item.id === original.item.id && entry.capabilityId === original.capabilityId,
      )
    )
      throw new Refused(
        `projected native work migration loses canonical identity: ${original.item.id}`,
      );
  report.sourceReferences = prospective.sourceReferences;
}
