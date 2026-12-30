import path from 'node:path';
import { renderArtifactTemplate } from '../artifact/artifact-rendering.service.js';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import {
  Refused,
  contained,
  fileBytes,
  fileHash,
  jsonText,
  walkFiles,
  relativeName,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import { documentFilename } from '../naming/naming.service.js';
import { planDigest } from '../planning/plan-digest.service.js';
import { plain } from '../work/work.schema.js';
import { archived, selectIdentity } from '../work/query.service.js';
import { composeTransition } from '../work/composition.service.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import { readWork } from '../work/reader.service.js';
import type { TaskPromotionOptions } from './task.types.js';

/** Promote one idea without rewriting its literal source or creating another work item. */
export function planTaskPromotion(options: TaskPromotionOptions) {
  const root = targetRoot(options.root);
  if (
    !options.outcome?.trim() ||
    !options.source?.trim() ||
    !Array.isArray(options.acceptance) ||
    !options.acceptance.length ||
    options.acceptance.some((value) => typeof value !== 'string' || !value.trim())
  ) {
    throw new Refused('task promotion requires outcome, acceptance criteria and actual source');
  }
  if (fileBytes(root, '.stavel/runtime/writer.lock'))
    throw new Refused('finish explicit journal recovery before retrying task promotion');
  const distribution = locateDistribution(options.sourceRoot);
  const resolution = resolveRepositoryConfiguration({
    root,
    scope: options.scope,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
  });
  const work = workOptionsForConfiguration(root, resolution.config);
  const report = readWork(work);
  if (report.state !== 'ready')
    throw new Refused(`task promotion needs valid work: ${report.issues.join('; ')}`);
  const entry = selectIdentity(report, options.itemId, options.capabilityId);
  const promotion = {
    schemaVersion: 1,
    outcome: options.outcome,
    acceptance: options.acceptance,
    source: options.source,
  };
  if (entry?.item.workType === 'task' && entry.item.sourceIdea) {
    const events =
      entry.item.history?.filter(
        (event) =>
          plain(event) &&
          plain(event.changes) &&
          event.changes.workType === 'task' &&
          event.changes.promotion,
      ) ?? [];
    const event = events[0];
    if (
      events.length !== 1 ||
      !plain(event) ||
      !plain(event.changes) ||
      jsonText(event.changes.promotion) !== jsonText(promotion)
    )
      throw new Refused('unproven or changed promotion intent; use explicit TASK update');
    const retry = mutationPlan({
      root,
      alignment: { confirmed: true, instruction: options.source },
      changes: [],
      inputs: {
        ...resolution.inputs,
        ...Object.fromEntries(report.sources.map((s) => [s.path, s.sha256])),
      },
      sourceInventories: report.sourceInventories,
      sourceReferences: report.sourceReferences,
      version: distribution.version,
    });
    retry.decisions.existingId = entry.item.id;
    retry.id = planDigest(retry);
    return retry;
  }
  if (
    !entry ||
    entry.item.workType !== 'idea' ||
    !plain(entry.item.capture) ||
    archived(work, entry) ||
    entry.item.packetFile ||
    entry.item.packetSelection ||
    entry.item.tracker ||
    ['completed', 'cancelled'].includes(entry.item.status)
  )
    throw new Refused('select an open existing idea for promotion');
  const sourceIdea = (entry.item.sourceIdea as string) ?? entry.item.record;
  const originalPath = path.posix.normalize(
    path.posix.join(path.posix.dirname(entry.sourceFile), sourceIdea),
  );
  contained(root, originalPath);
  const original = fileBytes(root, originalPath);
  if (!original) throw new Refused('original idea is unavailable');
  const maintainer =
    report.capabilities.find((value) => value.record.capabilityId === entry.capabilityId)?.record
      .owner ?? 'repository-maintainer';
  const naming =
    resolution.config.documentation?.naming ?? distribution.config.documentation?.naming;
  if (!naming) throw new Refused('task promotion requires configured document naming');
  const tasks = resolution.config.documentation?.ownershipRoots as
    Record<string, string> | undefined;
  const taskPolicy = resolution.config.workflow?.tasks as { directory?: string } | undefined;
  const ownerId = entry.item.capture.ownerId;
  const owner = resolution.owners.find((value) => value.id === ownerId);
  if (!owner && !report.capabilities.some((e) => e.record.capabilityId === ownerId))
    throw new Refused('promotion requires a resolved owner');
  const home = taskPolicy?.directory
    ? `${owner?.path ?? path.posix.dirname(entry.sourceFile)}/${relativeName(taskPolicy.directory)}`
    : (tasks?.tasks ?? `${resolution.config.documentation?.roots?.[0] ?? 'docs/internal'}/tasks`);
  const destination = `${relativeName(home)}/${documentFilename(entry.item.id, 'recon', naming)}`;
  if (
    fileHash(root, destination) !== null ||
    walkFiles(root, relativeName(home)).some(
      (file) => file.normalize('NFC').toLowerCase() === destination.normalize('NFC').toLowerCase(),
    )
  )
    throw new Refused(
      `task promotion destination already exists; preserve it and resolve its owner: ${destination}`,
    );
  const literal = (value: string) =>
    value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\{/g, '&#123;')
      .replace(/\}/g, '&#125;')
      .replace(/\[/g, '&#91;')
      .replace(/\]/g, '&#93;');
  const rendered = renderArtifactTemplate({
    root,
    sourceRoot: options.sourceRoot,
    config: {
      ...resolution.config,
      documentation: { ...resolution.config.documentation, defaultAudience: 'internal' },
    },
    definitions: resolution.definitions,
    artifactId: 'artifact.task',
    destination,
    facts: {
      title: literal(entry.item.title),
      owner: literal(maintainer),
      originalText: literal(`Promoted from ${originalPath}; original capture retained.`),
      outcome: literal(options.outcome),
      acceptance: options.acceptance.map((value) => `- ${literal(value)}`).join('\n'),
      source: literal(options.source),
      capturedAt: new Date().toISOString(),
    },
    alignment: { confirmed: true, instruction: options.source },
  });
  const composition = composeTransition(
    work,
    {
      capabilityId: entry.capabilityId,
      itemId: entry.item.id,
      changes: {
        workType: 'task',
        promotion,
        mode: 'TASK',
        phase: 'planning',
        record: path.posix.relative(path.posix.dirname(entry.sourceFile), destination),
        sourceIdea,
        outcome: options.outcome,
        acceptance: options.acceptance,
        nextAction: 'Review task acceptance and select authorized execution.',
      },
    },
    { [destination]: rendered.content },
    true,
  );
  for (const source of report.sources)
    if (composition.inputs[source.path] !== source.sha256)
      throw new Refused('work authority changed during promotion: ' + source.path);
  return mutationPlan({
    root,
    alignment: { confirmed: true, instruction: options.source },
    changes: composition.changes,
    inputs: {
      ...resolution.inputs,
      ...rendered.inputs,
      ...composition.inputs,
      [originalPath]: fileHash(root, originalPath),
    },
    sourceInventories: composition.sourceInventories,
    sourceReferences: composition.sourceReferences,
    version: distribution.version,
  });
}
