import {
  Refused,
  contained,
  jsonText,
  relativeName,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import type { FrameworkConfig } from '../framework.types.js';
import { identity, plain, text } from './work.schema.js';
import type { WorkOptions } from './work.types.js';

/** Resolve already-selected repository work policy; explicit vocabulary arrays replace defaults. */
export function workOptionsForConfiguration(target: string, config: FrameworkConfig): WorkOptions {
  const workflow = config.workflow;
  const work = workflow?.work;
  if (work !== undefined && !plain(work)) throw new Refused('workflow.work must be an object');
  const selected = (work ?? {}) as Record<string, unknown>;
  if (
    Object.keys(selected).some(
      (key) =>
        ![
          'registryFile',
          'runtimeDirectory',
          'modes',
          'phases',
          'statuses',
          'participation',
          'projectId',
          'authorityId',
          'backend',
          'roots',
        ].includes(key),
    )
  )
    throw new Refused('unsupported workflow.work field; explicit mapping is required');
  const currentRegistry = selected.registryFile,
    legacyRegistry = workflow?.workRegistry;
  if (currentRegistry !== undefined) text(currentRegistry, 'workflow.work.registryFile');
  if (legacyRegistry !== undefined) text(legacyRegistry, 'workflow.workRegistry');
  if (
    currentRegistry !== undefined &&
    legacyRegistry !== undefined &&
    currentRegistry !== legacyRegistry
  )
    throw new Refused(
      'conflicting work registry routes: workflow.work.registryFile and workflow.workRegistry',
    );
  const result: WorkOptions = {
    target,
    registryFile: (currentRegistry ??
      legacyRegistry ??
      `${config.documentation?.roots?.[0] ?? 'docs/internal'}/work-index.json`) as string,
  };
  if (selected.projectId !== undefined || selected.authorityId !== undefined) {
    identity(selected.projectId, 'workflow.work.projectId');
    identity(selected.authorityId, 'workflow.work.authorityId');
    result.projectId = selected.projectId;
    result.authorityId = selected.authorityId;
  }
  if (selected.participation === 'disabled') result.disabled = true;
  if (config.documentation?.archive?.root)
    result.archiveRoot = relativeName(String(config.documentation.archive.root));
  if (selected.backend !== undefined) {
    if (!['legacy-json', 'markdown'].includes(String(selected.backend)))
      throw new Refused('workflow.work.backend must be legacy-json or markdown');
    result.backend = selected.backend as WorkOptions['backend'];
  }
  if (result.backend === 'markdown') {
    const roots = selected.roots ?? config.documentation?.roots ?? ['docs/internal'];
    if (!Array.isArray(roots) || !roots.length || roots.some((value) => typeof value !== 'string'))
      throw new Refused('workflow.work.roots must be nonempty repository-relative paths');
    result.roots = roots.map(relativeName);
    const archive = relativeName(
      String(config.documentation?.archive?.root ?? 'docs/internal/_archive'),
    );
    if (!result.roots.some((root) => archive === root || archive.startsWith(`${root}/`)))
      result.roots.push(archive);
    const owners = config.documentation?.owners;
    if (Array.isArray(owners)) result.owners = owners as WorkOptions['owners'];
  }
  if (selected.runtimeDirectory !== undefined) {
    text(selected.runtimeDirectory, 'workflow.work.runtimeDirectory');
    result.runtimeDirectory = selected.runtimeDirectory;
  }
  const vocabulary = (value: unknown, label: string): string[] | undefined => {
    if (value === undefined) return undefined;
    if (
      !Array.isArray(value) ||
      !value.length ||
      value.some((item) => typeof item !== 'string' || !item.trim()) ||
      new Set(value).size !== value.length
    )
      throw new Refused(`${label} must be a nonempty array of distinct vocabulary strings`);
    return [...value];
  };
  for (const key of ['modes', 'phases', 'statuses'] as const) {
    const local = vocabulary(selected[key], `workflow.work.${key}`),
      shared = key === 'statuses' ? undefined : vocabulary(workflow?.[key], `workflow.${key}`);
    if (local && shared && jsonText([...local].sort()) !== jsonText([...shared].sort()))
      throw new Refused(`conflicting work vocabulary: workflow.work.${key} and workflow.${key}`);
    if (local ?? shared) result[key] = local ?? shared;
  }
  const canonical = settings(result);
  return {
    ...result,
    ...(workflow?.associations?.legacyFields
      ? { associationFields: workflow.associations.legacyFields }
      : {}),
    target: canonical.target,
    registryFile: canonical.registryFile,
    ...(result.runtimeDirectory ? { runtimeDirectory: canonical.runtimeDirectory } : {}),
  };
}

export function settings(options: WorkOptions) {
  const target = targetRoot(options.target);
  const registryFile = relativeName(options.registryFile ?? 'docs/internal/work-index.json');
  const runtimeDirectory = relativeName(options.runtimeDirectory ?? '.stavel/runtime/work');
  contained(target, registryFile);
  contained(target, runtimeDirectory);
  if (
    registryFile === runtimeDirectory ||
    registryFile.startsWith(`${runtimeDirectory}/`) ||
    registryFile.startsWith('.stavel/runtime/')
  )
    throw new Refused('work registry must be separate from runtime lock/journal state');
  return { target, registryFile, runtimeDirectory };
}
