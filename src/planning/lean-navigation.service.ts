import path from 'node:path';
import type { FrameworkConfig } from '../framework.types.js';
import { assetDelivery, leanDelivery } from '../distribution/asset-delivery.service.js';
import { digest, fileBytes } from '../filesystem/filesystem.service.js';
import type { PlanningContext } from './planning.types.js';

/** Repository navigation describes the actual selected footprint, not Stavel's own documentation tree. */
export function leanNavigationDocuments(
  config: FrameworkConfig,
  projectName: string,
  frameworkRoot: string | undefined,
  selectedPaths: string[],
  mapping: Record<string, string>,
): Map<string, Buffer> {
  const output = new Map<string, Buffer>();
  if (!leanDelivery(config)) return output;
  const home = frameworkRoot ?? config.documentation?.roots?.[0] ?? 'docs/internal';
  const owners = config.documentation?.ownershipRoots as Record<string, string> | undefined;
  const sections: Array<[string, string]> = [
    ['Architecture', owners?.architecture ?? `${home}/architecture`],
    ['Product capabilities', owners?.capabilities ?? `${home}/product/capabilities`],
    ['Product concepts', owners?.concepts ?? `${home}/product/concepts`],
    ['Contracts', owners?.contracts ?? `${home}/product/contracts`],
    ['Infrastructure', owners?.infrastructure ?? `${home}/infrastructure`],
    ['Tooling and packaging', owners?.tooling ?? `${home}/tooling`],
    ['Philosophies', owners?.philosophies ?? `${home}/philosophies`],
    ['Decisions', owners?.decisions ?? `${home}/decisions`],
    ['Development', owners?.developerGuides ?? `${home}/dev`],
    ['Process', owners?.process ?? `${home}/process`],
    ['Templates', `${home}/templates`],
    ['Archive', String(config.documentation?.archive?.root ?? `${home}/_archive`)],
  ];
  const set = (name: string, body: string) => output.set(name, Buffer.from(body));
  for (const [title, directory] of sections) {
    const name = `${directory}/index.md`;
    const children = [...selectedPaths, ...output.keys()].filter(
      (value) => value.startsWith(`${directory}/`) && value !== name && value.endsWith('.md'),
    );
    const links = children
      .map((value) => `- [${path.posix.basename(value)}](${path.posix.relative(directory, value)})`)
      .join('\n');
    const empty =
      'Link actual repository-owned records here as they are established. ' +
      'No product capability or delivery initiative is implied by this directory.';
    set(name, `# ${title}\n\n${children.length ? links : empty}\n`);
  }
  const profile =
    mapping['docs/internal/dev/project-profile.overview.md'] ??
    `${home}/dev/project-profile.overview.md`;
  const constitution =
    mapping['docs/internal/process/development-constitution.policy.md'] ??
    `${home}/process/development-constitution.policy.md`;
  const links = sections
    .filter(([title]) => title !== 'Archive')
    .map(
      ([title, directory]) => `- [${title}](${path.posix.relative(home, `${directory}/index.md`)})`,
    )
    .join('\n');
  const guidance = [
    'Generic Stavel manuals, mode prompts, examples and specialized templates remain available offline ',
    'in the complete installed Stavel distribution. References beginning stavel://framework/ identify ',
    "paths inside that distribution's assets/framework directory; they do not require an Internet ",
    'connection or a personal installation path. Invoke the Stavel skill for the requested mode or run ',
    "stavel help. Local philosophies and policies remain the repository's authority.",
  ].join('');
  const templates = [
    'Core templates are editable repository seeds. Select additional template source paths or asset ',
    'IDs in documentation.selectedTemplates through an aligned adoption/migration plan. An ordinary ',
    'skill update does not modify these repository templates.',
  ].join('');
  const authority =
    `Read the [constitution](${path.posix.relative(home, constitution)}) and ` +
    `[local profile](${path.posix.relative(home, profile)}), then only the applicable owning documents.`;
  const archive = path.posix.relative(
    home,
    String(config.documentation?.archive?.root ?? `${home}/_archive`),
  );
  set(
    `${home}/index.md`,
    [
      `# ${projectName}: development framework`,
      authority,
      links,
      '## Packaged guidance',
      guidance,
      templates,
      '## Historical context (archived)',
      `- [Archive](${archive}/index.md)\n`,
    ].join('\n\n'),
  );
  return output;
}

export function planLeanNavigation(
  context: PlanningContext,
  mapping: Record<string, string>,
): void {
  const files = leanNavigationDocuments(
    context.config,
    context.options.name,
    context.frameworkRoot,
    [
      ...context.distribution.catalog.assets
        .filter((asset) =>
          assetDelivery(context.distribution.catalog, asset, 'repository', context.config),
        )
        .map((asset) => mapping[asset.source])
        .filter((name): name is string => Boolean(name)),
      ...[...(context.philosophyOwnedPaths ?? [])].filter((name) =>
        name.endsWith('.philosophy.md'),
      ),
    ],
    mapping,
  );
  for (const [name, bytes] of files) {
    const existing = fileBytes(context.root, name);
    if (existing && context.protectedDeliverySources?.has(name)) continue;
    const owned = (context.inspection.manifest?.files as Record<string, string> | undefined)?.[
      name
    ];
    if (existing && !(context.mode === 'migrate' && owned === digest(existing))) continue;
    context.desired.set(name, bytes);
    context.reasons.set(
      name,
      'Repository navigation for selected local authority and mutable templates.',
    );
  }
}
