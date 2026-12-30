import { priorStoryTemplate } from '../configuration/retired-story.service.js';
import { reviewWork } from '../work/review.service.js';
import { resolveEngineeringContext } from '../inspection/engineering-context.service.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import { resolveDocumentMetadata } from '../markdown/document-metadata.service.js';
import { extractMarkdownLinks } from '@worklogiq/mdcomposer';
import path from 'node:path';
import { diagnoseExecutionPacket } from '../lifecycle/packet-diagnostics.service.js';
import { readExecutionPacket } from '../lifecycle/packet-reading.service.js';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { frameworkReferenceDiagnostics } from '../distribution/framework-references.service.js';
import {
  Refused,
  digest,
  fileBytes,
  repositoryFiles,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import type { CheckResult, Diagnostic } from '../framework.types.js';
import { loadManifest } from '../inspection/manifest.service.js';
import { lintRepository } from '../lint/lint.service.js';
import { markdownLinks } from '../markdown/markdown.service.js';
import { projectNavigation } from '../markdown/navigation.service.js';
import { DEFAULT_ENTRYPOINTS } from '../planning/planning.defaults.js';
import { resolveFrameworkEntrypoints } from '../initialization/framework-entrypoints.service.js';
import type { CheckRepositoryOptions } from './checking.types.js';

export async function checkRepository(options: CheckRepositoryOptions): Promise<CheckResult> {
  const root = targetRoot(options.root);
  const manifest = loadManifest(root);
  if (options.managedOnly && !manifest)
    throw new Refused(
      '--managed-only requires an adoption manifest; use the full check for manual adoption',
    );
  const managed = new Set(Object.keys((manifest?.files as Record<string, string>) ?? {}));
  const distribution = locateDistribution(options.sourceRoot);
  const resolved = resolveRepositoryConfiguration({
    root,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
    explicitConfig: options.config,
    scope: options.scope,
    taskAmendments: options.taskAmendments,
  });
  const config = structuredClone(resolved.config);
  const diagnostics: Diagnostic[] = [];
  const notes: string[] = [];
  const isTemplate = (bytes: Buffer, name: string) => {
    const record = resolveDocumentMetadata(bytes.toString('utf8'), name, config.documentation);
    return !record.issues.length && !record.acceptanceMissing && record.data.kind === 'template';
  };
  const validArtifactTemplates = new Set<string>();
  const historical = new Set(
    Object.entries((manifest?.repository_templates ?? {}) as Record<string, { source: string }>)
      .filter(([, entry]) => entry.source === priorStoryTemplate)
      .map(([name]) => name),
  );
  if (config.workflow?.stories) historical.add(config.workflow.stories.template);
  for (const name of historical) {
    const bytes = fileBytes(root, name);
    if (bytes && isTemplate(bytes, name)) validArtifactTemplates.add(name);
    else
      diagnostics.push({
        ruleId: 'historical-story-template',
        severity: 'warning',
        path: name,
        message: bytes
          ? 'Historical template no longer declares template metadata. Preserve the original record.'
          : 'Historical story template absent. No automatic restoration.',
      });
  }
  for (const artifact of Object.values(resolved.definitions.artifacts ?? {})) {
    if (artifact.templateSource !== 'repository' || typeof artifact.template !== 'string') continue;
    const bytes = fileBytes(root, artifact.template);
    if (!bytes || !isTemplate(bytes, artifact.template))
      diagnostics.push({
        ruleId: 'artifact-template',
        severity: 'error',
        path: artifact.template,
        message: 'configured repository artifact template must exist and declare kind: template',
      });
    else validArtifactTemplates.add(artifact.template);
  }
  const framework = Boolean(
    manifest || resolved.kind !== 'configured-directory' || resolved.layout?.baseline,
  );
  const rootAgents = framework ? fileBytes(root, 'AGENTS.md') : null;
  const rootText = rootAgents?.toString('utf8') ?? '';
  const rootLinks = markdownLinks(root, 'AGENTS.md', rootText);
  const rootTargets = rootLinks.targets;
  const routes = extractMarkdownLinks(rootText).flatMap((link) => {
    if (
      !['link', 'reference'].includes(link.kind) ||
      /^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(link.destination)
    )
      return [];
    try {
      const target = path.posix.normalize(
        decodeURIComponent(link.destination.split(/[?#]/)[0]).replace(/\\/g, '/'),
      );
      return [
        {
          target,
          label: rootText.slice(link.start, link.end).match(/^\[([^\]]+)\]/)?.[1] ?? '',
          valid:
            rootTargets.includes(target) &&
            !rootLinks.diagnostics.some((issue) => issue.line === link.line),
        },
      ];
    } catch {
      return [];
    }
  });
  const entrypoints = framework
    ? resolveFrameworkEntrypoints({
        config,
        routes,
        defaults: distribution.catalog.entrypoints ?? DEFAULT_ENTRYPOINTS,
        declared: manifest?.entrypoints,
      })
    : DEFAULT_ENTRYPOINTS;
  if (manifest && options.frameworkPath && options.frameworkPath !== manifest.framework_path)
    throw new Refused('--framework-path conflicts with the installed manifest');
  const required = framework
    ? [entrypoints.index, entrypoints.constitution, entrypoints.profile]
    : [];
  for (const name of required)
    if (!fileBytes(root, name))
      diagnostics.push({
        ruleId: 'framework-structure',
        severity: 'error',
        path: name,
        message: 'missing required framework file',
      });
  const markdown = repositoryFiles(root).filter(
    (name) => framework && name.endsWith('.md') && (!options.managedOnly || managed.has(name)),
  );
  for (const name of markdown) {
    if (name.includes('/templates/') || validArtifactTemplates.has(name)) continue;
    const bytes = fileBytes(root, name);
    if (bytes === null)
      throw new Refused(
        `check input disappeared before reading: ${name}; retry against a stable working tree`,
      );
    const text = bytes.toString('utf8');
    if (/\{\{[A-Z_]+\}\}/.test(text))
      diagnostics.push({
        ruleId: 'framework-tokens',
        severity: 'error',
        path: name,
        message: 'unresolved template token in a canonical document',
      });
    diagnostics.push(...markdownLinks(root, name, text).diagnostics);
    diagnostics.push(...frameworkReferenceDiagnostics(distribution, name, text));
  }
  for (const requiredTarget of framework ? [entrypoints.index, entrypoints.constitution] : [])
    if (!rootTargets.includes(requiredTarget))
      diagnostics.push({
        ruleId: 'framework-routing',
        severity: 'error',
        path: 'AGENTS.md',
        message:
          'root AGENTS.md must link to ' +
          requiredTarget +
          '; companion routing may still need integration',
      });
  if (manifest) {
    for (const [name, expected] of Object.entries(manifest.files as Record<string, string>)) {
      const bytes = fileBytes(root, name);
      if (!bytes)
        diagnostics.push({
          ruleId: 'framework-manifest',
          severity: 'error',
          path: name,
          message: 'installed file missing',
        });
      else if (digest(bytes) !== expected)
        notes.push(
          name === entrypoints.profile
            ? `local profile customized; review its status, owners, and decisions: ${name}`
            : `locally modified; review as amendment: ${name}`,
        );
    }
    notes.push(
      'Profile acceptance and semantic conformance require review; this check is structural.',
    );
  }
  const lint = await lintRepository({
    root,
    config: options.config,
    sourceRoot: options.sourceRoot,
    scope: options.scope,
    taskAmendments: options.taskAmendments,
  });
  const sourceRules = new Set([
    'source-naming',
    'file-length',
    'line-width',
    'api-client-usage',
    'api-error-codes',
    'frontend-i18n-copy',
    'frontend-error-surfaces',
  ]);
  diagnostics.push(
    ...lint.diagnostics.filter(
      (item) =>
        !options.managedOnly ||
        sourceRules.has(item.ruleId) ||
        !item.path ||
        item.path === '.' ||
        managed.has(item.path),
    ),
  );
  if (lint.baseline)
    notes.push(
      `Source tooling: canonical configuration; ${lint.accepted.length} existing debt findings accepted. ` +
        'Normal checks do not rewrite ratchet allowances.',
    );
  if (options.managedOnly)
    notes.push(
      'Managed-only scope: document/policy findings cover manifest-owned ' +
        'files; required framework structure, routing and manifest ' +
        'integrity are still checked. Run the full check to assess ' +
        'pre-existing repository documents.',
    );
  if (options.work !== undefined) {
    const view = {
      ...workOptionsForConfiguration(root, resolved.config),
      sourceRoot: options.sourceRoot,
      associationScope: options.scope,
    };
    const report = reviewWork(view, options.work);
    for (const message of report.diagnostics)
      diagnostics.push({ ruleId: 'work-review', severity: 'error', path: root, message });
    notes.push('Selected work reconciliation: ' + report.state + ' (' + report.coverage + ').');
  }
  if (options.navigation) {
    const projection = projectNavigation(resolved, distribution);
    diagnostics.push(...projection.diagnostics);
    notes.push(
      'Checked the complete navigation projection across all selected documentation roots.',
    );
  }
  const packet = options.packetManifest
    ? diagnoseExecutionPacket(root, options.packetManifest)
    : undefined;
  if (packet?.ok && options.packetManifest) {
    try {
      const { designReview } = readExecutionPacket(root, options.packetManifest);
      if (designReview.disposition === 'blocked')
        diagnostics.push({
          ruleId: 'design-review',
          severity: 'error',
          path: options.packetManifest,
          message: designReview.blockers.join(', '),
        });
    } catch (error) {
      if (!(error instanceof Refused)) throw error;
      diagnostics.push({
        ruleId: 'packet-evidence',
        severity: 'error',
        path: options.packetManifest,
        message: error.message,
      });
    }
  }
  if (packet && !packet.ok)
    diagnostics.push({
      ruleId: 'packet-evidence',
      severity: 'error',
      path:
        packet.findings.find((item) => item.role === 'manifest')?.locator ?? 'packet.manifest.json',
      message: 'Packet evidence unresolved. Inspect packet diagnostics before proceeding.',
    });
  let context: CheckResult['context'];
  if (options.context !== undefined) {
    const selection = options.context;
    if (
      !selection ||
      typeof selection !== 'object' ||
      Array.isArray(selection) ||
      options.managedOnly ||
      options.config ||
      options.taskAmendments ||
      ['root', 'sourceRoot', 'scope', 'owner', 'concept', 'text', 'cursor', 'limit'].some((k) =>
        Object.hasOwn(selection, k),
      ) ||
      (selection.packetManifest &&
        options.packetManifest &&
        selection.packetManifest !== options.packetManifest)
    )
      throw new Refused('Context check needs unfiltered current repository authority');
    context = resolveEngineeringContext({
      ...selection,
      root,
      sourceRoot: options.sourceRoot,
      scope: options.scope,
      packetManifest: options.packetManifest ?? selection.packetManifest,
    });
    if (context.gate.result === 'blocked' || context.inspectionCoverage === 'unavailable')
      diagnostics.push({
        ruleId: 'context-gate',
        severity: 'error',
        path: options.scope ?? '.',
        message: context.nextAction,
      });
    else if (context.gate.result === 'warning')
      notes.push('Context warning: ' + context.nextAction);
  }
  return {
    ...(context ? { context } : {}),
    ok: !diagnostics.some((item) => item.severity === 'error'),
    diagnostics,
    notes,
    ...(packet ? { packet } : {}),
  };
}
