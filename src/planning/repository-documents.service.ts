import { documentText } from '../markdown/document-metadata.service.js';
import { editDocumentMetadata } from '../markdown/metadata-edit.service.js';
import path from 'node:path';
import { Refused, fileBytes, relativeName } from '../filesystem/filesystem.service.js';
import { documentFilename, fixedFilenames, renameDocument } from '../naming/naming.service.js';
import {
  contextDocument,
  fillTemplate,
  generateMetadata,
  remapAsset,
} from './documents.service.js';
import { DEFAULT_ENTRYPOINTS } from './planning.defaults.js';
import type {
  PlannedCatalogAssets,
  PlannedRepositoryDocuments,
  PlanningContext,
} from './planning.types.js';

export function planRepositoryDocuments(
  context: PlanningContext,
  assets: PlannedCatalogAssets,
): PlannedRepositoryDocuments {
  const {
    distribution,
    frameworkRoot,
    config,
    naming,
    options,
    track,
    projectOwner,
    decisions,
    normalizedAnswers,
    mapping,
    root,
    desired,
    reasons,
  } = context;
  const { catalogMapping } = assets;
  const originalEntrypoints = distribution.catalog.entrypoints ?? DEFAULT_ENTRYPOINTS;
  const entrypoints = Object.fromEntries(
    Object.entries(originalEntrypoints).map(([key, name]) => [
      key,
      catalogMapping[name] ?? remapAsset(name, frameworkRoot, config),
    ]),
  ) as typeof DEFAULT_ENTRYPOINTS;
  if (!fixedFilenames.has(path.posix.basename(entrypoints.profile)))
    entrypoints.profile = renameDocument(
      entrypoints.profile,
      naming,
      config.documentation?.kinds ?? [],
    );
  const sourceProfile = distribution.catalog.profileTemplate
    ? fileBytes(distribution.root, distribution.catalog.profileTemplate)
    : null;
  const values = {
    PROJECT_NAME: options.name,
    TRACK: track,
    FRAMEWORK_VERSION: distribution.version,
    ALIGNMENT_INSTRUCTION: options.answers.alignment.instruction,
    OWNER: projectOwner,
    DECISIONS_JSON: JSON.stringify(decisions, null, 2),
    OWNERSHIP_LINKS:
      Object.entries(normalizedAnswers.ownership ?? {})
        .map(([role, name]) => {
          const original = relativeName(name);
          const destination = mapping[original] ?? original;
          return (
            `- ${role}: [${destination}](` +
            path.posix.relative(path.posix.dirname(entrypoints.profile), destination) +
            ')'
          );
        })
        .join('\n') ||
      'Canonical owners are not yet established; discover and link them before relying on an architecture assumption.',
    PROJECT_CONTEXT:
      'Historical observations and open questions are recorded separately from accepted policy.',
    INDEX_PATH: entrypoints.index,
    CONSTITUTION_PATH: entrypoints.constitution,
    PROFILE_PATH: entrypoints.profile,
    FRAMEWORK_ROOT: path.posix.dirname(entrypoints.index),
  };

  const profileExisting = fileBytes(root, entrypoints.profile);
  if (!profileExisting && !desired.has(entrypoints.profile)) {
    const profileValues = {
      ...values,
      INDEX_PATH: path.posix.relative(path.posix.dirname(entrypoints.profile), entrypoints.index),
      CONSTITUTION_PATH: path.posix.relative(
        path.posix.dirname(entrypoints.profile),
        entrypoints.constitution,
      ),
      PROFILE_PATH: path.posix.basename(entrypoints.profile),
    };
    const profile = sourceProfile
      ? editDocumentMetadata(
          fillTemplate(documentText(sourceProfile, entrypoints.profile), profileValues),
          { kind: 'overview', audience: 'internal' },
          config.documentation,
          'render',
        ).replace(/<!--\s*Template output:[\s\S]*?-->/g, '')
      : `# ${options.name}: development profile\n\n` +
        `Status: draft local adoption. Owner: ${values.OWNER}.\n\n` +
        'Acceptance authority/record: pending review.\n\n' +
        `Route: ${track}.\n\n` +
        `[Development index](${path.posix.relative(path.posix.dirname(entrypoints.profile), entrypoints.index)})\n\n` +
        '[Constitution](' +
        path.posix.relative(path.posix.dirname(entrypoints.profile), entrypoints.constitution) +
        ')\n\n' +
        `## Decisions\n\n\`\`\`json\n${values.DECISIONS_JSON}\n\`\`\`\n`;
    desired.set(
      entrypoints.profile,
      Buffer.from(
        generateMetadata(
          profile,
          entrypoints.profile,
          normalizedAnswers,
          config.documentation?.states,
          projectOwner,
          config.documentation,
          new Date().toISOString().slice(0, 10),
        ),
      ),
    );
    reasons.set(
      entrypoints.profile,
      'draft local profile; alignment does not manufacture document acceptance',
    );
  }
  const contextName = path.posix.join(
    path.posix.dirname(entrypoints.profile),
    documentFilename('repository-context', 'overview', naming),
  );
  if (!fileBytes(root, contextName) && !desired.has(contextName)) {
    desired.set(
      contextName,
      Buffer.from(
        contextDocument(options.name, track, normalizedAnswers, decisions, contextName, mapping),
      ),
    );
    reasons.set(
      contextName,
      'bounded historical context with observations distinguished from acceptance',
    );
  }
  return { entrypoints, values };
}
