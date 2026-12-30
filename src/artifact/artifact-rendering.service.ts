import {
  documentAudience,
  requireAuthority,
  resolveDocumentMetadata,
} from '../markdown/document-metadata.service.js';
import { editDocumentMetadata } from '../markdown/metadata-edit.service.js';
import type { ArtifactTemplateContentOptions } from './artifact.types.js';
import fs from 'node:fs';
import path from 'node:path';

import { extractMarkdownLinks, headings as markdownHeadings } from '@worklogiq/mdcomposer';

import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import {
  Refused,
  contained,
  fileHash,
  relativeName,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import type { Alignment, FrameworkConfig } from '../framework.types.js';
import { rewriteMarkdownLinks } from '../markdown/markdown.service.js';
import { matchesDocumentKind } from '../naming/document-kinds.service.js';

import { loadArtifactCatalog, queryArtifacts } from './artifact-catalog.service.js';
import { artifactTemplateSource } from './artifact-template-source.service.js';
import type {
  ArtifactCatalog,
  ArtifactDefinition,
  ArtifactSection,
  RenderArtifactTemplateOptions,
  RenderedArtifactTemplate,
} from './artifact.types.js';

import { assertCurrentArtifact } from '../configuration/retired-story.service.js';
export function effectiveKind(artifact: ArtifactDefinition, config: FrameworkConfig) {
  assertCurrentArtifact(artifact.id, artifact);
  const docs = config.documentation;
  if (!docs?.kinds) return artifact.kind;
  return (
    [artifact.kind, ...(artifact.kindAliases ?? [])].find((k) =>
      matchesDocumentKind(k, docs.kinds!, docs.naming?.typePatterns),
    ) ?? artifact.kind
  );
}
export function guardPublicLink(name: string, config: FrameworkConfig) {
  if (documentAudience(name, config.documentation) !== 'public')
    throw new Refused('public artifact references internal path ' + name);
}

function sectionOverrides(
  text: string,
  artifact: ArtifactDefinition,
  sections: ArtifactSection[],
  baselineSections: ArtifactSection[],
  strict: boolean,
): string {
  const headings = markdownHeadings(text)
    .filter((h) => h.depth === 2)
    .map((h) => ({
      ...h,
      title: text
        .slice(h.start, h.end)
        .replace(/^##\s*/, '')
        .trim(),
    }));
  const matches = (s: ArtifactSection | undefined, title: string) =>
    s?.title === title || s?.aliases?.includes(title);
  if (strict)
    for (const section of baselineSections) {
      if (headings.filter((h) => matches(section, h.title)).length !== 1)
        throw new Refused(
          'catalog and distributed template disagree on ' +
            section.id +
            '; restore a matched release',
        );
    }
  let output = text;
  for (let index = headings.length - 1; index >= 0; index--) {
    const heading = headings[index];
    const baseline = baselineSections.find((item) => matches(item, heading.title));
    const section = sections.find(
      (item) =>
        artifact.sections.includes(item.id) &&
        (matches(item, heading.title) || item.id === baseline?.id),
    );
    const end = index + 1 < headings.length ? headings[index + 1].start : text.length;
    if (baseline && !artifact.sections.includes(baseline.id))
      output = output.slice(0, heading.start) + output.slice(end);
    else if (section?.guidance !== undefined || (section && section.title !== heading.title)) {
      const body =
        section.guidance !== undefined
          ? `${section.guidance.trim()}\n\n`
          : text.slice(heading.end, end).replace(/^\r?\n/, '');
      output =
        output.slice(0, heading.start) + `## ${section.title}\n\n${body}` + output.slice(end);
    }
  }
  for (const id of artifact.sections) {
    const section = sections.find((item) => item.id === id)!;
    const baseline = baselineSections.find((item) => item.id === id);
    if (
      !headings.some(
        (heading) => matches(section, heading.title) || matches(baseline, heading.title),
      ) &&
      (!baseline || section.guidance !== undefined)
    )
      output += `\n## ${section.title}\n\n${section.guidance ?? 'Record applicable facts and evidence.'}\n`;
  }
  return output;
}

export function artifactTemplateContent(options: ArtifactTemplateContentOptions): string {
  const { artifact, facts } = options;
  let content = sectionOverrides(
    options.template.text,
    artifact,
    options.sections,
    options.catalog.sections.filter((section) =>
      options.catalog.artifacts
        .find((item) => item.id === artifact.id)
        ?.sections.includes(section.id),
    ),
    !options.template.repositoryPath &&
      !options.template.inline &&
      options.catalog.artifacts.some(
        (a) => a.id === artifact.id && a.template === artifact.template,
      ),
  );
  if (options.template.repositoryPath)
    content = rewriteMarkdownLinks(
      content,
      options.template.repositoryPath,
      options.destination,
      {},
    );
  const documentId = path.posix.basename(options.destination).split('.')[0];
  const replacements: Record<string, string> = {
    TITLE: facts.title,
    CAPABILITY: facts.title,
    SURFACE: facts.title,
    INITIATIVE: facts.title,
    PROJECT_NAME: facts.title,
    HYPOTHESIS: facts.title,
    SCOPE: facts.scope ?? facts.title,
    OWNER: facts.owner,
    CAPABILITIES:
      'Link actual capability and shared-contract owners when selected. This renderer does not infer owner mappings.',
    SLICE: documentId,
    DECISION_ID: documentId,
    PHASE: 'draft',
    RECORD: options.alignment.instruction,
    REQUIREMENTS: 'Link accepted requirements when available.',
    REQUIREMENT_ID: 'Pending',
    ACCEPTANCE: 'Define observable acceptance before execution.',
    CHECK_OR_EVIDENCE: 'Pending verification',
    SLICE_INDEX:
      'No execution slices have been selected in this draft. ' +
      'Link actual slice owners, dependencies and acceptance when PLAN selects them.',
  };
  for (const [key, value] of Object.entries(facts)) {
    if (typeof value !== 'string') throw new Refused(`artifact fact must be text: ${key}`);
    replacements[
      key
        .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
        .toUpperCase()
        .replace(/[-\s]/g, '_')
    ] = value;
  }
  const audience =
    artifact.id === 'artifact.public-docs'
      ? 'public'
      : documentAudience(options.destination, options.config.documentation);
  try {
    content = editDocumentMetadata(
      content,
      {
        title: facts.title + ': ' + artifact.title,
        owner: facts.owner,
        kind: artifact.kind,
        state: 'draft',
        audience,
        updated: new Date().toISOString().slice(0, 10),
      },
      options.config.documentation,
      'render',
    );
  } catch (error) {
    const label = artifact.id.replace(/^artifact\./, '').toUpperCase();
    throw new Refused(label + ' template metadata is invalid: ' + (error as Error).message);
  }
  content = content.replace(
    /\{\{([A-Z_]+)\}\}/g,
    (token, key: string) => replacements[key] ?? token,
  );
  const unresolvedTokens = [...new Set(content.match(/\{\{[^}]+\}\}/g) ?? [])];
  if (unresolvedTokens.length)
    throw new Refused(
      `${artifact.id} has unanswered template fields: ${unresolvedTokens.join(', ')}`,
    );
  const rendered = resolveDocumentMetadata(
    content,
    options.destination,
    options.config.documentation,
  );
  requireAuthority(rendered);
  if (
    rendered.data.state !== 'draft' ||
    rendered.data.audience !== audience ||
    rendered.data.owner !== facts.owner
  )
    throw new Refused('Rendered metadata changed during template substitution.');
  return (
    content
      .replace(/<!--\s*(?:Template output:|Repository-owned template:)[\s\S]*?-->/g, '')
      .trimEnd() + '\n'
  );
}

/** Render only; destination preservation and complete output-link validation stay with the orchestrator. */
export function renderArtifactTemplate(
  options: RenderArtifactTemplateOptions,
): RenderedArtifactTemplate {
  if (
    options.alignment?.confirmed !== true ||
    typeof options.alignment.instruction !== 'string' ||
    !options.alignment.instruction.trim()
  )
    throw new Refused('artifact rendering requires actual aligned decisions');
  assertCurrentArtifact(options.artifactId);
  if (!options.facts || typeof options.facts !== 'object' || Array.isArray(options.facts))
    throw new Refused('artifact rendering requires explicit textual facts');
  const root = targetRoot(options.root),
    destination = relativeName(options.destination);
  if (!destination.endsWith('.md')) throw new Refused('artifact destination must be Markdown');
  contained(root, destination);
  const distribution = locateDistribution(options.sourceRoot),
    catalog = loadArtifactCatalog(options.sourceRoot);
  const resolution = options.definitions
    ? undefined
    : resolveRepositoryConfiguration({
        root,
        packagedBaseline: distribution.config,
        packagedDefinitions: packagedConfigurationDefinitions(distribution),
        explicitConfig: options.config,
      });
  const config = resolution?.config ?? options.config;
  const selection = queryArtifacts({
    catalog,
    definitions: options.definitions ?? resolution?.definitions,
  });
  if (selection.unresolved.length)
    throw new Refused(`artifact definitions unresolved: ${selection.unresolved.join('; ')}`);
  const artifact = selection.artifacts.find((item) => item.id === options.artifactId);
  if (!artifact) throw new Refused(`unknown or omitted artifact: ${options.artifactId}`);
  artifact.kind = effectiveKind(artifact, config);
  const knownKinds = config.documentation?.kinds;
  if (
    knownKinds &&
    !matchesDocumentKind(artifact.kind, knownKinds, config.documentation?.naming?.typePatterns)
  )
    throw new Refused(`${artifact.id} requires registering document kind ${artifact.kind}`);
  const missing = artifact.requiredFacts.filter(
    (key) => typeof options.facts[key] !== 'string' || !options.facts[key].trim(),
  );
  if (missing.length)
    throw new Refused(`${artifact.id} needs aligned facts: ${missing.join(', ')}`);
  let template = artifactTemplateSource(root, distribution.root, config, artifact);
  if (options.templateContent !== undefined) {
    if (typeof options.templateContent !== 'string' || !options.templateContent.trim())
      throw new Refused('inline artifact template content must be nonempty Markdown');
    template = { ...template, text: options.templateContent, inline: true };
  }
  const content = artifactTemplateContent({
    template,
    artifact,
    sections: selection.sections,
    catalog,
    config,
    destination,
    facts: options.facts,
    alignment: options.alignment,
  });
  const inputs = {
    ...resolution?.inputs,
    ...template.inputs,
    [destination]: fileHash(root, destination),
  };
  for (const link of extractMarkdownLinks(content)) {
    if (link.unresolvedReference)
      throw new Refused(`unresolved Markdown reference: ${link.unresolvedReference}`);
    if (/^[a-z][a-z0-9+.-]*:/i.test(link.destination) || link.destination.startsWith('//'))
      continue;
    const raw = link.destination.split(/[?#]/)[0];
    let decoded: string;
    try {
      decoded = decodeURIComponent(raw);
    } catch {
      throw new Refused(`invalid encoded artifact link: ${link.destination}`);
    }
    const target = !decoded
      ? destination
      : decoded.startsWith('/')
        ? path.posix.normalize(decoded.slice(1))
        : path.posix.normalize(path.posix.join(path.posix.dirname(destination), decoded));
    if (artifact.id === 'artifact.public-docs') guardPublicLink(target, config);
    const absolute = contained(root, target);
    if (target !== destination && (!fs.existsSync(absolute) || fs.statSync(absolute).isFile()))
      inputs[target] = fileHash(root, target);
  }
  return { content, inputs, artifact: structuredClone(artifact) };
}
