import { guardOrdinaryMutation } from './selection-guards.service.js';
import {
  Refused,
  contained,
  fileHash,
  relativeName,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import { settings } from './configuration.service.js';
import { createWorkPlan } from './creation.service.js';
import { updateWorkPlan } from './update.service.js';
import { plain } from './work.schema.js';
import type {
  ProjectedWorkFiles,
  WorkComposition,
  WorkCreateInput,
  WorkOptions,
  WorkPlan,
  WorkUpdateInput,
} from './work.types.js';
import { createMarkdownWork, updateMarkdownWork } from './markdown-mutation.service.js';
import { markdownComposition } from './markdown-plan.service.js';

/**
 * Compose new referenced files and work registration into one outer migration plan;
 * never apply the work subset independently.
 */
export function composeWorkCreate(
  options: WorkOptions,
  input: WorkCreateInput,
  projectedFiles: ProjectedWorkFiles,
): WorkComposition {
  if (options.backend === 'markdown')
    return markdownComposition(createMarkdownWork(options, input, projectedFiles));
  return composeWorkReferences(options, projectedFiles, (files) =>
    createWorkPlan(options, input, files),
  );
}

/** Preserve stable work identity while creating its new referenced task record atomically. */
export function composeWorkUpdate(
  options: WorkOptions,
  input: WorkUpdateInput,
  projectedFiles: ProjectedWorkFiles,
): WorkComposition {
  return composeTransition(options, input, projectedFiles, false);
}

/** Internal checked classification transition; deliberately excluded from the public API. */
export function composeTransition(
  options: WorkOptions,
  input: WorkUpdateInput,
  projectedFiles: ProjectedWorkFiles,
  promotion: boolean,
) {
  if (options.backend === 'markdown')
    return markdownComposition(updateMarkdownWork(options, input, projectedFiles, promotion));
  return composeWorkReferences(options, projectedFiles, (files) =>
    updateWorkPlan(options, input, files, promotion),
  );
}

function composeWorkReferences(
  options: WorkOptions,
  projectedFiles: ProjectedWorkFiles,
  prepare: (files: ProjectedWorkFiles) => WorkPlan,
): WorkComposition {
  if (!plain(projectedFiles))
    throw new Refused('projected work files must be a path/content mapping');
  const { target, registryFile, runtimeDirectory } = settings(options);
  const names = Object.keys(projectedFiles);
  validateDestinations(names);
  for (const name of names) {
    const content = projectedFiles[name];
    relativeName(name);
    contained(target, name);
    if ((typeof content !== 'string' && !Buffer.isBuffer(content)) || !Buffer.byteLength(content))
      throw new Refused(`projected work file must have nonempty text or bytes: ${name}`);
    if (
      name === registryFile ||
      name === runtimeDirectory ||
      name.startsWith(`${runtimeDirectory}/`) ||
      name.startsWith('.stavel/')
    )
      throw new Refused(`projected reference cannot replace work authority/runtime state: ${name}`);
    if (fileHash(target, name) !== null)
      throw new Refused(`projected work file already exists; explicit update required: ${name}`);
  }
  const value = prepare(projectedFiles);
  guardOrdinaryMutation(value.target, value.changes, value.registryFile);
  for (const name of names)
    if (!value.sources.some((source) => source.path === name))
      throw new Refused(`projected file is not referenced by the composed work item: ${name}`);
  const changes: WorkComposition['changes'] = [
    ...names.map((name) => ({
      path: name,
      content: projectedFiles[name],
      reason: 'create the explicitly projected work reference in the same checked operation',
    })),
    ...value.changes.map((entry) => ({
      path: entry.path,
      content: entry.content,
      reason: `compose validated work ${value.operation}`,
    })),
  ];
  validateDestinations(changes.map((entry) => entry.path));
  return {
    inputs: Object.fromEntries(value.sources.map((source) => [source.path, source.sha256])),
    changes,
  };
}
