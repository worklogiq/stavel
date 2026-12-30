import { resolveDocumentMetadata } from '../markdown/document-metadata.service.js';
import { renderArtifactTemplate } from '../artifact/artifact-rendering.service.js';
import type { ResolvedRepositoryConfiguration } from '../configuration/configuration.types.js';
import { Refused } from '../filesystem/filesystem.service.js';
import type { IdeaCaptureOptions, IdeaPayload, RenderedIdeaRecord } from './idea.types.js';

const safeJSON = (value: unknown): string =>
  JSON.stringify(value, null, 2)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\{\{/g, '\\u007b\\u007b');

const literal = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\{/g, '&#123;')
    .replace(/\}/g, '&#125;')
    .replace(/\[/g, '&#91;')
    .replace(/\]/g, '&#93;');

export function render(
  payload: IdeaPayload,
  maintainer: string,
  recordPath: string,
  options: IdeaCaptureOptions,
  resolution: ResolvedRepositoryConfiguration,
): RenderedIdeaRecord {
  const kind = options.captureKind ?? 'idea';
  const artifactId = `artifact.${kind}`;
  if (!resolution.definitions.artifacts?.[artifactId])
    throw new Refused(
      'IDEA artifact.idea definition is missing or omitted; ' +
        'use a compatible complete package and explicitly aligned idea template',
    );
  const rendered = renderArtifactTemplate({
    root: resolution.root,
    sourceRoot: options.sourceRoot,
    config: {
      ...resolution.config,
      documentation: { ...resolution.config.documentation, defaultAudience: 'internal' },
    },
    definitions: resolution.definitions,
    artifactId,
    destination: recordPath,
    facts: {
      title: literal(payload.title),
      owner: literal(maintainer),
      originalText: literal(payload.originalText),
      ...(payload.details
        ? {
            observed: literal(payload.details.observed ?? 'Unknown'),
            expected: literal(payload.details.expected ?? 'Unknown'),
          }
        : {}),
      source: literal(payload.source),
      capturedAt: payload.capturedAt,
      outcome: literal(payload.outcome ?? ''),
      acceptance: (payload.acceptance ?? []).map((value) => `- ${literal(value)}`).join('\n'),
    },
    alignment: { confirmed: true, instruction: payload.source },
  });
  const parsedMetadata = resolveDocumentMetadata(
    rendered.content,
    recordPath,
    resolution.config.documentation,
  );
  if (parsedMetadata.issues.length)
    throw new Refused(`IDEA template metadata is invalid: ${parsedMetadata.issues.join('; ')}`);
  const metadata = parsedMetadata.data;
  if (
    rendered.artifact.kind !== 'recon' ||
    metadata.kind !== 'recon' ||
    metadata.state !== 'draft' ||
    metadata.audience !== 'internal'
  )
    throw new Refused(
      'IDEA template must render draft internal recon metadata; capture does not approve or publish an idea',
    );
  if (/<!--\s*\/?stavel:(?:idea|task|defect)\b/.test(rendered.content))
    throw new Refused(
      'IDEA template must leave the literal original-text identity block to the capture operation',
    );
  return {
    content: `${rendered.content.trimEnd()}\n\n<!-- stavel:${kind}\n${safeJSON(payload)}\n-->\n`,
    inputs: rendered.inputs,
  };
}
