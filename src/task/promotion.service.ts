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
  relativeName,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import { documentFilename } from '../naming/naming.service.js';
import { composeWorkUpdate } from '../work/composition.service.js';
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
  const distribution = locateDistribution(options.sourceRoot);
  const resolution = resolveRepositoryConfiguration({
    root,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
  });
  const work = workOptionsForConfiguration(root, resolution.config);
  const report = readWork(work);
  if (report.state !== 'ready')
    throw new Refused(`task promotion needs valid work: ${report.issues.join('; ')}`);
  const entry = report.items.find(
    (value) => value.capabilityId === options.capabilityId && value.item.id === options.itemId,
  );
  if (
    !entry ||
    entry.item.workType !== 'idea' ||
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
    report.capabilities.find((value) => value.record.capabilityId === options.capabilityId)?.record
      .owner ?? 'repository-maintainer';
  const naming =
    resolution.config.documentation?.naming ?? distribution.config.documentation?.naming;
  if (!naming) throw new Refused('task promotion requires configured document naming');
  const tasks = resolution.config.documentation?.ownershipRoots as
    Record<string, string> | undefined;
  const taskPolicy = resolution.config.workflow?.tasks as { directory?: string } | undefined;
  const ownerId =
    (entry.item.capture as { ownerId?: string } | undefined)?.ownerId ?? options.capabilityId;
  const owner = resolution.owners.find((value) => value.id === ownerId);
  const home = taskPolicy?.directory
    ? `${owner?.path ?? path.posix.dirname(entry.sourceFile)}/${relativeName(taskPolicy.directory)}`
    : (tasks?.tasks ?? `${resolution.config.documentation?.roots?.[0] ?? 'docs/internal'}/tasks`);
  const destination = `${relativeName(home)}/${documentFilename(entry.item.id, 'recon', naming)}`;
  if (fileHash(root, destination) !== null)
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
      originalText: literal(`Promoted from ${originalPath}; original bytes retained.`),
      outcome: literal(options.outcome),
      acceptance: options.acceptance.map((value) => `- ${literal(value)}`).join('\n'),
      source: literal(options.source),
      capturedAt: new Date().toISOString(),
    },
    alignment: { confirmed: true, instruction: options.source },
  });
  const composition = composeWorkUpdate(
    work,
    {
      capabilityId: options.capabilityId,
      itemId: options.itemId,
      changes: {
        workType: 'task',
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
  );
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
