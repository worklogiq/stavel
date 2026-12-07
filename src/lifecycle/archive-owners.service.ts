import path from 'node:path';

import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import {
  Refused,
  contained,
  digest,
  fileBytes,
  jsonText,
} from '../filesystem/filesystem.service.js';
import type { FrameworkConfig } from '../framework.types.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import { readWork } from '../work/reader.service.js';

import { requireFile } from './execution-evidence.service.js';
import { plain } from './execution-validation.service.js';
import type { ArchiveOrigin, SourceReference } from './lifecycle.types.js';

export function archiveOwnerReferences(
  root: string,
  config: FrameworkConfig,
  mapping: Record<string, string>,
  contents: Map<string, Buffer>,
  inputs: Record<string, string | null>,
  identity: string | ArchiveOrigin,
  sourceRoot?: string,
  sourceReferences?: SourceReference[],
): void {
  const origin = typeof identity === 'string' ? { packetId: identity } : identity;
  const sourcePath = (
    value: string,
    sourceFile?: string,
  ): { path: string; suffix: string } | undefined => {
    if (/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(value)) return undefined;
    const boundary = value.indexOf('#'),
      filename = boundary < 0 ? value : value.slice(0, boundary),
      suffix = boundary < 0 ? '' : value.slice(boundary);
    const name = sourceFile
      ? path.posix.normalize(path.posix.join(path.posix.dirname(sourceFile), filename))
      : filename;
    try {
      contained(root, name);
    } catch {
      return undefined;
    }
    return { path: name, suffix };
  };
  const distribution = locateDistribution(sourceRoot);
  const resolved = resolveRepositoryConfiguration({
    root,
    packagedBaseline: config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
  });
  Object.assign(inputs, resolved.inputs);
  for (const name of Object.keys(resolved.inputs))
    if (mapping[name])
      throw new Refused(
        'archive would move active configuration authority ' +
          name +
          '; explicitly relocate its configuration home first',
      );
  for (const owner of resolved.owners)
    for (const source of Object.values(owner.canonical ?? {}))
      if (mapping[source])
        throw new Refused(
          'archive would move current owner authority ' +
            owner.id +
            ': ' +
            source +
            '; resolve its current versus historical owner mapping first',
        );
  const amendments = [
    ...(Array.isArray(resolved.config.workflow?.amendments)
      ? resolved.config.workflow.amendments
      : []),
    ...(Array.isArray(resolved.config.workflow?.scopes)
      ? resolved.config.workflow.scopes.flatMap((scope) =>
          plain(scope) && Array.isArray(scope.amendments) ? scope.amendments : [],
        )
      : []),
  ];
  for (const amendment of amendments)
    if (
      plain(amendment) &&
      typeof amendment.source === 'string' &&
      mapping[sourcePath(amendment.source)?.path ?? '']
    )
      throw new Refused(
        'archive would move an active amendment source; explicitly align ' +
          'its historical provenance before archival',
      );
  const decisionsRef = resolved.layout?.topics.decisions;
  if (decisionsRef) {
    const filename = `.stavel-config/${decisionsRef}`,
      original = fileBytes(root, filename)!;
    const topic = JSON.parse(original.toString('utf8').replace(/^\uFEFF/, '')) as {
      schemaVersion: number;
      decisions: Array<Record<string, unknown>>;
    };
    let changed = false;
    for (const decision of topic.decisions) {
      const ref = typeof decision.source === 'string' ? sourcePath(decision.source) : undefined;
      if (!ref || !mapping[ref.path]) continue;
      if (decision.referenceHistory !== undefined && !Array.isArray(decision.referenceHistory))
        throw new Refused(`unsupported decision reference history: ${String(decision.id)}`);
      const previous = decision.source as string;
      decision.source = mapping[ref.path] + ref.suffix;
      decision.referenceHistory = [
        ...((decision.referenceHistory as unknown[]) ?? []),
        {
          operation: 'archive-reference-rebase',
          ...origin,
          from: previous,
          to: decision.source,
          sourceSha256: requireFile(root, ref.path),
        },
      ];
      changed = true;
    }
    if (changed) {
      inputs[filename] = digest(original);
      contents.set(filename, Buffer.from(jsonText(topic)));
    }
  }
  const work = readWork(workOptionsForConfiguration(root, config));
  sourceReferences?.push(...(work.sourceReferences ?? []));
  if (work.state === 'invalid')
    throw new Refused(
      `cannot safely preserve work references during archival: ${work.issues.join('; ')}`,
    );
  for (const source of work.sources) inputs[source.path] = source.sha256;
  if (mapping[work.registryFile] || work.capabilities.some((cap) => mapping[cap.sourceFile]))
    throw new Refused(
      'archive would move a current work registry/status owner; ' +
        'explicitly relocate the authoritative work record first',
    );
  for (const cap of work.capabilities) {
    const record = contents.has(cap.sourceFile)
      ? (JSON.parse(contents.get(cap.sourceFile)!.toString('utf8')) as typeof cap.record)
      : structuredClone(cap.record);
    let changed = false;
    for (const item of record.items) {
      const refs: Array<{ field: string; from: string; to: string; sourceSha256: string }> = [];
      for (const field of ['record', 'sourceIdea', 'tracker']) {
        if (typeof item[field] !== 'string') continue;
        const ref = sourcePath(item[field] as string, cap.sourceFile);
        if (!ref || !mapping[ref.path]) continue;
        const from = item[field] as string,
          to =
            path.posix.relative(path.posix.dirname(cap.sourceFile), mapping[ref.path]) + ref.suffix;
        item[field] = to;
        refs.push({ field, from, to, sourceSha256: requireFile(root, ref.path) });
      }
      if (refs.length) {
        item.history = [
          ...(item.history ?? []),
          {
            at: new Date().toISOString(),
            operation: 'archive-reference-rebase',
            ...origin,
            references: refs,
          },
        ];
        changed = true;
      }
    }
    if (changed) contents.set(cap.sourceFile, Buffer.from(jsonText(record)));
  }
}
