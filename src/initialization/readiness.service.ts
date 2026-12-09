import { extractMarkdownLinks, parseMetadata } from '@worklogiq/mdcomposer';
import path from 'node:path';
import { leanDelivery } from '../distribution/asset-delivery.service.js';
import { frameworkReferenceDiagnostics } from '../distribution/framework-references.service.js';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { ownConfigurationValue } from '../configuration/configuration-schema.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import {
  Refused,
  contained,
  digest,
  fileBytes,
  fileHash,
  relativeName,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import type { Track } from '../framework.types.js';
import { inspectGitGuards } from '../git-guard/inspection.service.js';
import { loadManifest } from '../inspection/manifest.service.js';
import { markdownLinks } from '../markdown/markdown.service.js';
import { renameDocument } from '../naming/naming.service.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import { readWork } from '../work/reader.service.js';
import { nativeParticipation } from '../work/participation.service.js';
import type {
  InitializationGap,
  InitializationReadiness,
  InitializationReadinessOptions,
} from './initialization.types.js';
import { missingPinnedAssets } from './restoration.service.js';
import { philosophyOwnership } from '../philosophies/philosophy-ownership.service.js';
import { inspectPhilosophyStatus } from '../philosophies/philosophy-status.service.js';

/** Check selected setup components, independently of transient sessions and unrelated repository health. */
export function initializationReadiness(
  options: InitializationReadinessOptions,
): InitializationReadiness {
  const root = targetRoot(options.root),
    distribution = locateDistribution(options.sourceRoot),
    manifest = loadManifest(root);
  const resolved = resolveRepositoryConfiguration({
    root,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
  });
  const inputs: Record<string, string | null> = {
    ...resolved.inputs,
    '.stavel.json': fileHash(root, '.stavel.json'),
  };
  const gaps: InitializationGap[] = [];
  const read = (name: string): Buffer | null => {
    const bytes = fileBytes(root, name);
    inputs[name] = bytes ? digest(bytes) : null;
    return bytes;
  };
  const gap = (
    id: string,
    component: InitializationGap['component'],
    message: string,
    filename?: string,
    repairable = false,
  ): void => {
    if (!gaps.some((item) => item.id === id))
      gaps.push({ id, component, message, ...(filename ? { path: filename } : {}), repairable });
  };
  const track = manifest?.track as Track | undefined;
  const adoption = manifest ? 'installed' : resolved.kind === 'absent' ? 'none' : 'manual';
  if (resolved.kind === 'absent') {
    if (manifest)
      gap(
        'configuration:missing',
        'configuration',
        'The installed setup has no selected configuration; restore its actual policy ' +
          'before continuing.',
        'stavel.config.json',
      );
    return {
      state: manifest ? 'partial' : 'unconfigured',
      adoption,
      root,
      track,
      documentsReady: false,
      gaps,
      inputs,
      config: resolved.config,
    };
  }
  const config = resolved.config;
  // The apply engine acquires this coordination lock before checking content
  // inputs; it must not become a null content precondition in its own plan.
  if (fileBytes(root, '.stavel/runtime/writer.lock'))
    gap(
      'setup:writer',
      'configuration',
      'A repository writer is active or awaiting recovery; inspect it before treating ' +
        'setup as complete.',
      '.stavel/runtime/writer.lock',
    );
  const withinDocs = (name: string): boolean =>
    (config.documentation?.roots ?? ['docs/internal', 'docs/public']).some(
      (prefix) => name === prefix || name.startsWith(`${prefix}/`),
    );
  const enabled = (id: string): boolean => {
    const rule = config.rules?.[id];
    return (
      rule !== false &&
      !(rule && typeof rule === 'object' && (rule as { enabled?: boolean }).enabled === false)
    );
  };
  const document = (
    name: string,
    component: InitializationGap['component'],
    id: string,
  ): boolean => {
    const bytes = read(name);
    if (!bytes?.toString('utf8').trim()) {
      gap(id, component, 'A selected setup document is missing or empty.', name);
      return false;
    }
    const frameworkIssues = frameworkReferenceDiagnostics(
      distribution,
      name,
      bytes.toString('utf8'),
    );
    if (frameworkIssues.length) {
      gap(
        `${id}:framework-reference`,
        component,
        frameworkIssues.map((issue) => issue.message).join('; '),
        name,
      );
      return false;
    }
    if (withinDocs(name) && !['index.md', 'README.md'].includes(path.posix.basename(name))) {
      const metadata = parseMetadata(bytes.toString('utf8'));
      const required = config.documentation?.metadata?.requiredFields ??
        config.documentation?.metadata?.required ?? [
          'title',
          'kind',
          'state',
          'audience',
          'owner',
          'updated',
        ];
      if (
        !Array.isArray(required) ||
        required.some((field) => typeof field !== 'string' || !field.trim())
      )
        throw new Refused(
          'configured document metadata requirements must be an array of field paths',
        );
      if (
        enabled('doc-metadata') &&
        (metadata.issues.length ||
          required.some((field) => {
            const value = ownConfigurationValue(metadata.data, field);
            return !value.present || value.value === null || value.value === '';
          }))
      ) {
        gap(
          `${id}:metadata`,
          component,
          'The selected document does not satisfy its configured metadata requirements.',
          name,
        );
        return false;
      }
      if (
        enabled('doc-states') &&
        metadata.data.state !== undefined &&
        !(
          config.documentation?.states ?? ['draft', 'accepted', 'active', 'complete', 'deprecated']
        ).includes(String(metadata.data.state))
      ) {
        gap(
          `${id}:state`,
          component,
          'The selected document has an unsupported lifecycle state.',
          name,
        );
        return false;
      }
    }
    return true;
  };
  const rootAgents = read('AGENTS.md');
  if (!rootAgents?.toString('utf8').trim())
    gap(
      'instructions:missing',
      'instructions',
      'Root instructions are missing; map the existing instructions instead of copying a ' +
        'second framework.',
      'AGENTS.md',
    );
  type Route = { target: string; label: string; valid: boolean };
  const routes = (name: string, bytes: Buffer | null): Route[] => {
    if (!bytes) return [];
    const source = bytes.toString('utf8'),
      diagnostics = markdownLinks(root, name, source).diagnostics;
    return extractMarkdownLinks(source).flatMap((link) => {
      if (
        !['link', 'reference'].includes(link.kind) ||
        /^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(link.destination)
      )
        return [];
      try {
        const filename = decodeURIComponent(link.destination.split(/[?#]/)[0]);
        const target = path.posix.normalize(
          path.posix.join(path.posix.dirname(name), filename.replace(/\\/g, '/')),
        );
        contained(root, target);
        return [
          {
            target,
            label: source.slice(link.start, link.end).match(/^\[([^\]]+)\]/)?.[1] ?? '',
            valid: !diagnostics.some((issue) => issue.line === link.line),
          },
        ];
      } catch {
        return [];
      }
    });
  };
  const rootRoutes = routes('AGENTS.md', rootAgents);
  const allRoutes = [...rootRoutes];
  if (rootRoutes.some((route) => route.target === 'stavel-agents.policy.md'))
    allRoutes.push(...routes('stavel-agents.policy.md', read('stavel-agents.policy.md')));
  if (
    manifest?.entrypoint === 'stavel-agents.policy.md' &&
    !rootRoutes.some((route) => route.target === 'stavel-agents.policy.md' && route.valid)
  )
    gap(
      'instructions:companion-routing',
      'instructions',
      'The selected companion instructions are not routed from root instructions.',
      'AGENTS.md',
    );
  const defaultEntries = distribution.catalog.entrypoints ?? {
    index: 'docs/internal/index.md',
    constitution: 'docs/internal/process/development-constitution.policy.md',
    profile: 'docs/internal/dev/project-profile.overview.md',
  };
  const entries = manifest?.entrypoints;
  if (entries !== undefined && (!entries || typeof entries !== 'object' || Array.isArray(entries)))
    throw new Refused('installed setup has invalid entrypoints');
  let frameworkLicenseName: string | undefined;
  for (const [role, original] of Object.entries(defaultEntries)) {
    const match =
      role === 'index'
        ? /index|framework home/i
        : role === 'constitution'
          ? /constitution|charter/i
          : /profile|adoption record|local conventions/i;
    let filename = (entries as Record<string, unknown> | undefined)?.[role];
    if (filename !== undefined && (typeof filename !== 'string' || !filename.trim()))
      throw new Refused(`installed setup has invalid ${role} entrypoint`);
    if (!filename)
      filename = allRoutes.find((route) => route.valid && match.test(route.label))?.target;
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
    const selected = relativeName(String(filename));
    if (role === 'index')
      frameworkLicenseName = path.posix.join(path.posix.dirname(selected), 'LICENSE');
    document(selected, 'framework', `framework:${role}`);
    if (!allRoutes.some((route) => route.target === selected && route.valid))
      gap(
        `instructions:${role}`,
        'instructions',
        'Root or explicitly delegated instructions must route to the selected framework ' +
          'owner.',
        selected,
      );
  }
  const restorations = missingPinnedAssets({ root, sourceRoot: options.sourceRoot });
  const packOwned = philosophyOwnership(root);
  for (const name of packOwned.paths) read(name);
  const philosophyStatus = inspectPhilosophyStatus({ root });
  for (const diagnostic of philosophyStatus.diagnostics)
    gap(
      `philosophy:${diagnostic.path ?? 'integrity'}`,
      'framework',
      `Pinned philosophy integrity requires explicit repair/recovery: ${diagnostic.message}`,
      diagnostic.path,
    );
  for (const [name] of Object.entries((manifest?.files as Record<string, string>) ?? {})) {
    if (packOwned.paths.has(name)) continue;
    if (read(name) !== null) continue;
    const needsLicenseReview =
      packOwned.hasPacks && name === frameworkLicenseName && !restorations.has(name);
    gap(
      `installed:${name}`,
      'framework',
      needsLicenseReview
        ? 'An installed license notice is missing. Restore its scoped provenance or prepare a reviewed ' +
            'qualification migration; a bare framework MIT notice must not license adopted or adopter-owned material.'
        : 'An installed framework component is missing; preserve current amendments while restoring it.',
      name,
      restorations.has(name),
    );
  }
  const products = resolved.owners.filter((owner) => owner.role === 'product');
  if (!products.length)
    gap(
      'product:owner',
      'product',
      'Map the actual product documentation owner before completing setup.',
    );
  for (const owner of products) {
    let overview = owner.canonical?.['artifact.product-overview'];
    if (overview === undefined || overview === null) {
      const filename = renameDocument(
        'product.overview.md',
        config.documentation?.naming ?? { shape: 'typed', identifierCase: 'kebab' },
        config.documentation?.kinds ?? [],
      );
      overview = `${owner.path}/${filename}`;
    }
    document(overview, 'product', `product:${owner.id}`);
  }
  for (const name of Object.keys(
    (manifest?.repository_templates as Record<string, unknown> | undefined) ?? {},
  ))
    document(name, 'templates', `template:${name}`);
  if (
    config.workflow?.stories &&
    !(
      leanDelivery(config) &&
      config.workflow.stories.template === 'docs/internal/templates/design/story.template.md' &&
      !fileBytes(root, config.workflow.stories.template)
    )
  ) {
    const template = config.workflow.stories.template,
      bytes = read(template);
    if (!bytes || parseMetadata(bytes.toString('utf8')).data.kind !== 'template')
      gap(
        'template:story',
        'templates',
        'The selected editable story template is missing or does not declare kind: ' + 'template.',
        template,
      );
  }
  const work = nativeParticipation(root, config)
    ? readWork(workOptionsForConfiguration(root, config))
    : undefined;
  for (const source of work?.sources ?? []) inputs[source.path] = source.sha256;
  if (work && !['ready', 'empty'].includes(work.state))
    gap(
      'work:registry',
      'work',
      work.issues.join('; ') || `Selected work records need attention: ${work.state}.`,
      work.registryFile,
      work.state === 'migration-needed' && work.backend !== 'markdown',
    );
  // Missing routed documents can produce both an asset gap and a derived route
  // gap. Restoring their exact owned bytes resolves both without editing AGENTS.
  for (const item of gaps) if (item.path && restorations.has(item.path)) item.repairable = true;
  const documentsReady = gaps.length === 0;
  const guards = inspectGitGuards({
    root,
    config,
    sourceRoot: options.sourceRoot,
    bundlePath: options.guardBundlePath,
  });
  Object.assign(inputs, guards.inputs);
  if (!['not-selected', 'disabled', 'ready'].includes(guards.state))
    for (const [index, issue] of guards.issues.entries())
      gap(`guards:${issue.code}:${index}`, 'guards', issue.message, undefined, issue.repairable);
  if (!['not-selected', 'disabled', 'ready'].includes(guards.state) && !guards.issues.length)
    gap(
      'guards:incomplete',
      'guards',
      `Selected Git guards remain ${guards.state}.`,
      undefined,
      guards.repairable,
    );
  return {
    state: gaps.length ? 'partial' : 'ready',
    adoption,
    root,
    track,
    documentsReady,
    gaps,
    inputs,
    config,
    guards,
  };
}
