import path from 'node:path';
import { Refused, relativeName } from '../filesystem/filesystem.service.js';
import type { FrameworkConfig } from '../framework.types.js';
import { renameDocument } from '../naming/naming.service.js';

/** Shared routing for installed manifests and configured manual adoption. */
export function resolveFrameworkEntrypoints(options: {
  config: FrameworkConfig;
  defaults: { index: string; constitution: string; profile: string };
  declared?: unknown;
  routes?: Array<{ target: string; label: string; valid: boolean }>;
}): { index: string; constitution: string; profile: string } {
  const { config, defaults, declared, routes = [] } = options;
  if (
    declared !== undefined &&
    (!declared || typeof declared !== 'object' || Array.isArray(declared))
  )
    throw new Refused('installed setup has invalid entrypoints');
  const entries: Record<string, string> = {};
  for (const [role, original] of Object.entries(defaults)) {
    const match =
      role === 'index'
        ? /index|framework home/i
        : role === 'constitution'
          ? /constitution|charter/i
          : /profile|adoption record|local conventions/i;
    let filename = (declared as Record<string, unknown> | undefined)?.[role];
    if (filename !== undefined && (typeof filename !== 'string' || !filename.trim()))
      throw new Refused(`installed setup has invalid ${role} entrypoint`);
    filename ||= routes.find((route) => route.valid && match.test(route.label))?.target;
    if (!filename) {
      const owners = config.documentation?.ownershipRoots as Record<string, string> | undefined;
      const home =
        role === 'constitution'
          ? owners?.process
          : role === 'profile'
            ? owners?.developerGuides
            : undefined;
      const internal = config.documentation?.roots?.[0] ?? 'docs/internal';
      const mapped = home
        ? `${home}/${path.posix.basename(original)}`
        : original.startsWith('docs/internal/')
          ? `${internal}/${original.slice('docs/internal/'.length)}`
          : original;
      filename =
        path.posix.basename(mapped) === 'index.md'
          ? mapped
          : renameDocument(
              mapped,
              config.documentation?.naming ?? { shape: 'typed', identifierCase: 'kebab' },
              config.documentation?.kinds ?? [],
            );
    }
    entries[role] = relativeName(String(filename));
  }
  return entries as { index: string; constitution: string; profile: string };
}
