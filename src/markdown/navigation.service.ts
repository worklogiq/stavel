import { extractMarkdownLinks, planCompose } from '@worklogiq/mdcomposer';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import type { ResolvedRepositoryConfiguration } from '../configuration/configuration.types.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import { sourceInventory } from '../effects/source-inventory.service.js';
import {
  assertNoLinks,
  contained,
  digest,
  fileBytes,
  fileHash,
  Refused,
  targetRoot,
  validateDestinations,
  writeExclusive,
} from '../filesystem/filesystem.service.js';
import type { Distribution } from '../framework.types.js';
import { resolveFrameworkEntrypoints } from '../initialization/framework-entrypoints.service.js';
import { fillTemplate } from '../planning/documents.service.js';
import { DEFAULT_ENTRYPOINTS } from '../planning/planning.defaults.js';
import { documentText, metadataAt, resolveDocumentMetadata } from './document-metadata.service.js';
import { routePages, verifyProjection } from './navigation-graph.service.js';
import type { NavigationOptions, NavigationPage, NavigationResult } from './navigation.types.js';

export function planNavigation(options: NavigationOptions): NavigationResult {
  const root = targetRoot(options.root);
  const distribution = locateDistribution(options.sourceRoot);
  const resolution = resolveRepositoryConfiguration({
    root,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
  });
  return projectNavigation(resolution, distribution, options.instruction);
}

function templateEdges(
  name: string,
  text: string,
  pages: Map<string, NavigationPage>,
  resolution: ResolvedRepositoryConfiguration,
  distribution: Distribution,
  { edges, diagnostics }: NavigationResult,
) {
  const links = extractMarkdownLinks(text).filter((l) => /\{\{/.test(l.destination));
  if (!links.length) return;
  const routes = resolveFrameworkEntrypoints({
    config: resolution.config,
    defaults: distribution.catalog.entrypoints ?? DEFAULT_ENTRYPOINTS,
  });
  const values: Record<string, string> = {
    INDEX_PATH: routes.index,
    PROFILE_PATH: routes.profile,
    CONSTITUTION_PATH: routes.constitution,
    OWNER: 'sample',
    PROJECT_NAME: 'Sample',
  };
  const supported = name === distribution.catalog.agentsTemplate;
  const sample = supported ? fillTemplate(text, values) : '';
  const targets = new Set(extractMarkdownLinks(sample).map((l) => l.destination));
  for (const link of links) {
    const key = link.destination.match(/^\{\{([A-Z_]+)\}\}$/)?.[1];
    const target = key && Object.hasOwn(values, key) ? values[key] : undefined;
    const valid = supported && target && pages.has(target) && targets.has(target);
    edges.push({
      source: name,
      relation: 'template',
      line: link.line,
      target,
      status: valid ? 'verified' : 'blocked',
      reason: 'Internal host instruction sample: ' + link.destination,
    });
    if (!valid)
      diagnostics.push({
        ruleId: 'navigation-template',
        severity: 'error',
        path: name,
        line: link.line,
        message: 'Require a mapped, rendered template route for ' + link.destination,
      });
  }
  if (
    supported &&
    ([...text.matchAll(/\{\{([^{}]+)\}\}/g)].some((m) => !Object.hasOwn(values, m[1])) ||
      /\{\{/.test(sample))
  )
    diagnostics.push({
      ruleId: 'navigation-template',
      severity: 'error',
      path: name,
      message: 'Unknown sample template variable',
    });
}

// Composer expands imports before inserting navigation. A newly inserted nav
// block can change import whitespace and source hashes. Resolve those against
// the projected graph, never through an intermediate write in the repository.
function stabilizeImports(
  root: string,
  pages: Map<string, NavigationPage>,
  result: NavigationResult,
) {
  const hosts = result.edges.filter((e) => e.relation === 'import').map((e) => e.source);
  if (!hosts.length) return;
  const parent = fs.realpathSync.native(os.tmpdir());
  const relative = path.relative(root, parent);
  if (!path.isAbsolute(relative) && relative !== '..' && !relative.startsWith('..' + path.sep))
    throw new Refused('Temporary storage must be outside the repository.');
  const staging = fs.mkdtempSync(path.join(parent, 'stavel-navigation-'));
  try {
    let size = 0;
    for (const { name, text } of pages.values()) {
      size += Buffer.byteLength(text);
      if (size > 64 * 1024 * 1024) throw new Refused('Navigation staging exceeds 64 MiB.');
      writeExclusive(staging, name, Buffer.from(text));
    }
    // Non-Markdown links already have verified source hashes. Composer
    // needs only their existence, never the contents of linked assets.
    const assets = new Set(
      result.edges.flatMap((e) =>
        e.relation === 'link' && e.target && !pages.has(e.target) ? [e.target] : [],
      ),
    );
    for (const asset of assets) writeExclusive(staging, asset, Buffer.alloc(0));
    const project = () =>
      planCompose({ root: staging, inputs: [...new Set(hosts)], operations: ['include', 'embed'] });
    const expanded = project();
    result.diagnostics.push(...expanded.diagnostics);
    for (const change of expanded.changes) {
      const page = pages.get(change.path);
      if (!page || page.exclusion || change.beforeHash !== digest(page.text))
        throw new Refused('Unowned or stale projected import: ' + change.path);
      fs.writeFileSync(contained(staging, change.path), change.content);
      page.text = change.content;
    }
    if (expanded.changes.length) {
      const repeat = project();
      result.diagnostics.push(...repeat.diagnostics);
      if (repeat.changes.length)
        throw new Refused('Projected imports are unstable. Review the source directives.');
    }
  } finally {
    assertNoLinks(staging);
    if (
      path.dirname(staging) !== parent ||
      !path.basename(staging).startsWith('stavel-navigation-')
    )
      throw new Refused('Unsafe navigation staging cleanup path.');
    fs.rmSync(staging, { recursive: true });
  }
}

/** The same whole-graph check powers the read-only check and reviewed mutation preview. */
export function projectNavigation(
  resolution: ResolvedRepositoryConfiguration,
  distribution: Distribution,
  instruction?: string,
): NavigationResult {
  const { root, config, owners } = resolution;
  const docs = config.documentation;
  const roots = docs?.roots ?? [];
  const result: NavigationResult = { ok: false, edges: [], diagnostics: [] };
  const { diagnostics, edges } = result;
  const error = (name: string, message: string) =>
    diagnostics.push({ ruleId: 'navigation', severity: 'error', path: name, message });
  const files = roots.length ? sourceInventory(root, roots) : [];
  if (!files.length) {
    error('.', 'No Markdown documents found. Check the selected documentation roots.');
    return result;
  }
  validateDestinations(files);
  const inputs = { ...resolution.inputs };
  const originals = new Map<string, string>();
  const pages = new Map<string, NavigationPage>();
  const templates = new Map<string, string>();
  for (const name of files) {
    const bytes = fileBytes(root, name);
    if (!bytes) throw new Refused('Navigation input disappeared: ' + name);
    const text = documentText(bytes, name);
    const hash = digest(bytes);
    if (Object.hasOwn(inputs, name) && inputs[name] !== hash)
      throw new Refused('Stale configuration input: ' + name);
    inputs[name] = hash;
    originals.set(name, text);
    const record = resolveDocumentMetadata(text, name, docs);
    for (const message of record.issues) error(name, message);
    if (record.acceptanceMissing) error(name, 'Resolve acceptance before regenerating navigation.');
    const { audience, owner, kind } = record.data;
    if (kind === 'template') {
      const templateRoots = Array.isArray(docs?.templateRoots) ? docs.templateRoots : [];
      if (
        roots[1] &&
        name.startsWith(roots[1] + '/') &&
        !templateRoots.some((root) => name.startsWith(root + '/'))
      )
        error(name, 'Unrendered template in public output. Separate template sources first.');
      templates.set(name, text);
      for (const relation of ['home', 'up'] as const)
        edges.push({
          source: name,
          relation,
          status: 'excluded',
          reason: 'Template source. Validate its rendered destination.',
        });
      continue;
    }
    if (
      (audience !== 'internal' && audience !== 'public') ||
      record.raw.audience !== audience ||
      typeof owner !== 'string' ||
      !owner.trim() ||
      typeof kind !== 'string' ||
      !kind.trim()
    ) {
      error(name, 'Require explicit public/internal audience, owner and kind before navigation.');
      continue;
    }
    const include = metadataAt(record.data, 'index.include');
    const reason = metadataAt(record.data, 'index.reason');
    if (include !== undefined && typeof include !== 'boolean')
      error(name, 'index.include must be boolean.');
    if (include === false && (typeof reason !== 'string' || !reason.trim()))
      error(name, 'Provide index.reason for this exclusion under the declared owner.');
    const exclusion = include === false ? owner + ': ' + String(reason) : undefined;
    pages.set(name, { name, text, audience, owner, kind, exclusion });
  }
  for (const [name, text] of templates)
    templateEdges(name, text, pages, resolution, distribution, result);
  if (!pages.size) error('.', 'No annotated reading material found for navigation.');
  for (const owner of owners) {
    const paths = [owner.path, ...(owner.alternateRoots ?? [])];
    if (![...pages.keys()].some((name) => paths.some((dir) => name.startsWith(dir + '/'))))
      error(owner.path, 'No discoverable navigation source for declared owner ' + owner.id);
    for (const canonical of Object.values(owner.canonical ?? {}))
      if (canonical.endsWith('.md') && !pages.has(canonical))
        error(canonical, 'Missing declared owner destination: ' + owner.id);
  }
  const groups = routePages(pages, roots, edges, diagnostics);
  function compose(names: string[], home?: string) {
    if (!names.length) return;
    const plan = planCompose({
      root,
      inputs: names,
      operations: home ? ['include', 'embed', 'index'] : ['include', 'embed'],
      config: {
        roots: home ? [path.posix.dirname(home)] : roots,
        audience: home ? (pages.get(home)!.audience as 'internal' | 'public') : 'all',
      },
    });
    diagnostics.push(...plan.diagnostics);
    for (const [name, hash] of Object.entries(plan.sources)) {
      if (inputs[name] !== hash)
        error(name, 'Unreviewed or stale composition dependency. Check the whole source graph.');
      if (templates.has(name))
        error(name, 'Raw template dependency. Render the template before composing.');
    }
    const selected = new Set(names);
    for (const change of plan.changes) {
      const page = pages.get(change.path);
      if (!page || !selected.has(change.path) || inputs[change.path] !== change.beforeHash) {
        error(change.path, 'Unowned or changed output. Supply a reviewed index before retrying.');
        continue;
      }
      if (page.exclusion) {
        error(page.name, 'Excluded source has stale generated imports. Refresh it separately.');
        continue;
      }
      const before = resolveDocumentMetadata(page.text, page.name, docs);
      const after = resolveDocumentMetadata(change.content, page.name, docs);
      if (!isDeepStrictEqual(before.raw, after.raw) || after.issues.length)
        error(page.name, 'Composition would change or obscure document authority.');
      page.text = change.content;
    }
  }
  for (const [home, names] of groups) compose(names, home);
  // Suppressing navigation never suppresses validation.
  compose([...pages.values()].filter((p) => !p.home).map((p) => p.name));
  const initialEdges = edges.length;
  verifyProjection(root, pages, inputs, edges, diagnostics, roots[1]);
  if (
    !diagnostics.some((d) => d.severity === 'error') &&
    edges.some((e) => e.relation === 'import')
  ) {
    stabilizeImports(root, pages, result);
    edges.length = initialEdges;
    verifyProjection(root, pages, inputs, edges, diagnostics, roots[1]);
  }
  result.ok = !diagnostics.some((d) => d.severity === 'error');
  if (result.ok && instruction !== undefined) {
    for (const [name, hash] of Object.entries(inputs))
      if (fileHash(root, name) !== hash) throw new Refused('Stale navigation dependency: ' + name);
    result.plan = mutationPlan({
      root,
      inputs,
      sourceInventories: [{ roots, files }],
      alignment: { confirmed: true, instruction },
      version: distribution.version,
      profileVersion: resolution.baseline.id + '@' + resolution.baseline.version,
      changes: [...pages.values()]
        .filter((page) => page.text !== originals.get(page.name))
        .map((page) => ({
          path: page.name,
          content: page.text,
          reason: 'Regenerate checked navigation and imported regions',
        })),
    });
  }
  return result;
}
