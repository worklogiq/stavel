import { Refused, relativeName } from '../filesystem/filesystem.service.js';
import type { FrameworkConfig } from '../framework.types.js';
import type { IdeaPolicy } from './idea.types.js';

export const plain = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

export function policy(
  config: FrameworkConfig,
  kind: 'idea' | 'task' | 'defect' = 'idea',
): IdeaPolicy {
  const modes = config.workflow?.modes;
  if (modes !== undefined) {
    if (!Array.isArray(modes) || modes.some((mode) => typeof mode !== 'string' || !mode.trim()))
      throw new Refused('workflow.modes must be an explicit array of mode names');
    if (
      !modes.some(
        (mode) =>
          mode.trim().toUpperCase() === (kind === 'defect' ? 'EXPLORE' : kind.toUpperCase()),
      )
    )
      throw new Refused(
        `${kind === 'defect' ? 'EXPLORE (required for DEFECT)' : kind.toUpperCase()}` +
          ' is excluded by workflow.modes; ' +
          'explicitly align the preserving mode addition before capture',
      );
  }
  const raw =
    config.workflow?.[kind === 'task' ? 'tasks' : kind === 'defect' ? 'defects' : 'ideas'];
  if (
    raw !== undefined &&
    (!plain(raw) || Object.keys(raw).some((key) => !['directory', 'statusFiles'].includes(key)))
  )
    throw new Refused('workflow.ideas accepts only directory and statusFiles');
  const value = raw as Record<string, unknown> | undefined;
  const directory = value?.directory ?? `${kind}s`;
  if (typeof directory !== 'string')
    throw new Refused('workflow.ideas.directory must be an owner-relative directory');
  relativeName(directory);
  const ownershipRoots = config.documentation?.ownershipRoots;
  let sharedRoot =
    value?.directory === undefined && plain(ownershipRoots)
      ? ownershipRoots[`${kind}s`]
      : undefined;
  if (kind === 'defect' && value?.directory === undefined)
    sharedRoot ??= (config.documentation?.roots?.[0] ?? 'docs/internal') + '/dev/defects';
  if (sharedRoot !== undefined) {
    if (typeof sharedRoot !== 'string')
      throw new Refused(
        'documentation.ownershipRoots.ideas must be a repository-relative directory',
      );
    relativeName(sharedRoot);
  }
  const routes = value?.statusFiles ?? {};
  if (!plain(routes))
    throw new Refused(
      'workflow.ideas.statusFiles must map capability IDs to repository-relative paths',
    );
  const statusFiles: Record<string, string> = Object.create(null) as Record<string, string>;
  for (const [id, filename] of Object.entries(routes)) {
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id) || typeof filename !== 'string')
      throw new Refused('invalid workflow.ideas.statusFiles capability/path mapping');
    statusFiles[id] = relativeName(filename);
  }
  return { directory, ...(typeof sharedRoot === 'string' ? { sharedRoot } : {}), statusFiles };
}
