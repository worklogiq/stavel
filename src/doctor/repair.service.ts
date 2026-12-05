import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import { effectProvenance } from '../effects/provenance.service.js';
import {
  Refused,
  digest,
  fileBytes,
  fileHash,
  relativeName,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';
import { augmentGitGuardPlan } from '../git-guard/installation.service.js';
import { missingPinnedAssets } from '../initialization/restoration.service.js';
import { loadManifest } from '../inspection/manifest.service.js';
import { rewriteMarkdownLinks } from '../markdown/markdown.service.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import { planWorkMigration } from '../work/migration.service.js';
import type { RepairPreviewOptions } from './doctor.types.js';

export function previewRepairs(options: RepairPreviewOptions): MigrationPlan {
  const root = targetRoot(options.root);
  if (root !== options.report.root)
    throw new Refused('diagnosis belongs to a different repository');
  const distribution = locateDistribution(options.sourceRoot);
  for (const [name, hash] of Object.entries(options.report.inputs))
    if (fileHash(root, name) !== hash) throw new Refused(`stale diagnosis: ${name}`);
  const pending = new Map<string, { content: string | Buffer; reason: string }>();
  const manifest = loadManifest(root);
  const restorations = missingPinnedAssets({ root, sourceRoot: options.sourceRoot });
  for (const id of options.report.repairable) {
    if (id === 'git-guards') continue;
    if (id === 'migrate-work-schema') {
      const config = resolveRepositoryConfiguration({
        root,
        packagedBaseline: distribution.config,
        packagedDefinitions: packagedConfigurationDefinitions(distribution),
      }).config;
      const migration = planWorkMigration(workOptionsForConfiguration(root, config));
      for (const change of migration.changes)
        pending.set(change.path, {
          content: change.content,
          reason:
            'supported deterministic work schema migration preserving local fields and history',
        });
      continue;
    }
    const name = id.slice('restore:'.length);
    const bytes = restorations.get(name);
    if (
      !bytes ||
      digest(bytes) !== (manifest?.files as Record<string, string>)?.[name] ||
      fileHash(root, name) !== null
    )
      throw new Refused(`pinned restoration is unavailable or changed: ${name}`);
    pending.set(name, { content: bytes, reason: 'restore exact missing pinned framework asset' });
  }
  for (const block of options.generatedBlocks ?? []) {
    if (!/^[a-z][a-z0-9-]*$/.test(block.id) || !block.ownershipSource?.trim())
      throw new Refused('generated block requires a stable ID and explicit ownership source');
    const text =
      pending.get(block.path)?.content.toString() ?? fileBytes(root, block.path)?.toString('utf8');
    if (/<!--\s*\/?stavel:generated\b/.test(block.content))
      throw new Refused('generated block content cannot inject ownership delimiters');
    const markers = [
      ...(text ?? '').matchAll(/<!--\s*(\/?)stavel:generated ([a-z][a-z0-9-]*)\s*-->/g),
    ];
    let active: string | undefined;
    const seen = new Set<string>();
    for (const marker of markers) {
      if (!marker[1]) {
        if (active || seen.has(marker[2]))
          throw new Refused('nested or duplicate generated ownership blocks');
        active = marker[2];
        seen.add(marker[2]);
      } else {
        if (active !== marker[2]) throw new Refused('overlapping generated ownership blocks');
        active = undefined;
      }
    }
    if (active) throw new Refused('unclosed generated ownership block');
    const start = `<!-- stavel:generated ${block.id} -->`,
      end = `<!-- /stavel:generated ${block.id} -->`;
    if (
      !text ||
      text.split(start).length !== 2 ||
      text.split(end).length !== 2 ||
      text.indexOf(end) < text.indexOf(start)
    )
      throw new Refused(`missing or ambiguous owned block: ${block.path}`);
    const content =
      text.slice(0, text.indexOf(start) + start.length) +
      '\n' +
      block.content +
      '\n' +
      text.slice(text.indexOf(end));
    pending.set(block.path, {
      content,
      reason: `refresh explicitly owned blocks; ${block.ownershipSource}`,
    });
  }
  for (const [name, destination] of Object.entries(options.linkMappings ?? {})) {
    relativeName(name);
    relativeName(destination);
  }
  for (const name of options.linkFiles ?? []) {
    const bytes = pending.has(name)
      ? Buffer.from(pending.get(name)!.content)
      : fileBytes(root, name);
    if (!bytes) throw new Refused(`link repair source missing: ${name}`);
    pending.set(name, {
      content: rewriteMarkdownLinks(bytes.toString('utf8'), name, name, options.linkMappings ?? {}),
      reason: 'compose owned repair and explicitly accepted path rebases',
    });
  }
  // Schema migrations and accepted path rebases use their versioned planners;
  // this repair boundary never invents a schema or a semantic transformation.
  effectProvenance(options.kind, options.source);
  const plan = mutationPlan({
    root,
    alignment: options.alignment,
    changes: [...pending].map(([path, change]) => ({ path, ...change })),
    inputs: options.report.inputs,
    kind: options.kind,
    source: options.source,
    version: distribution.version,
  });
  if (!options.report.repairable.includes('git-guards')) return plan;
  const config = resolveRepositoryConfiguration({
    root,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
  }).config;
  return augmentGitGuardPlan(plan, {
    config,
    sourceRoot: options.sourceRoot,
    bundlePath: options.guardBundlePath,
  }).plan;
}
