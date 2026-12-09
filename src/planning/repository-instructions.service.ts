import path from 'node:path';
import { repositoryFrameworkLicense } from '../distribution/license-provenance.service.js';
import { Refused, digest, fileBytes } from '../filesystem/filesystem.service.js';
import { fillTemplate } from './documents.service.js';
import type {
  PlannedInstructionRouting,
  PlannedRepositoryDocuments,
  PlanningContext,
} from './planning.types.js';

export function planRepositoryInstructions(
  context: PlanningContext,
  documents: PlannedRepositoryDocuments,
): PlannedInstructionRouting {
  const { distribution, desired, reasons, options, root, inspection, mode } = context;
  const { entrypoints, values } = documents;
  const license = fileBytes(distribution.root, 'LICENSE');
  if (!license) throw new Refused('upstream license is missing');
  const licenseName = path.posix.join(path.posix.dirname(entrypoints.index), 'LICENSE');
  const existingLicense = fileBytes(root, licenseName);
  const priorFiles = inspection.manifest?.files as Record<string, string> | undefined;
  const knownRawLicense =
    existingLicense?.equals(license) && priorFiles?.[licenseName] === digest(existingLicense);
  const qualifyLicense = !existingLicense || (mode === 'migrate' && knownRawLicense);
  desired.set(licenseName, qualifyLicense ? repositoryFrameworkLicense(license) : existingLicense!);
  reasons.set(
    licenseName,
    qualifyLicense
      ? 'qualify framework-only license provenance while retaining original license bytes'
      : 'preserve existing repository license notice and amendments',
  );

  const agentsTemplate = distribution.catalog.agentsTemplate
    ? fileBytes(distribution.root, distribution.catalog.agentsTemplate)
    : null;
  let agents = agentsTemplate
    ? fillTemplate(agentsTemplate.toString('utf8'), values)
    : `# ${options.name}: development instructions\n\n` +
      `Read the [development index](${entrypoints.index}), ` +
      `[constitution](${entrypoints.constitution}), and [project profile](${entrypoints.profile}).\n\n` +
      'Follow the accepted local profile and task scope. Preserve required mechanisms; ' +
      'report actual checks and missing evidence.\n';
  agents = agents
    .replace(/<!--\s*mdcomposer:meta[\s\S]*?-->/g, '')
    .replace(/<!--\s*Template output:[\s\S]*?-->/g, '');
  agents = agents
    .replaceAll(`${values.FRAMEWORK_ROOT}/constitution.md`, entrypoints.constitution)
    .replaceAll(`${values.FRAMEWORK_ROOT}/project-profile.md`, entrypoints.profile);
  const agentsExisting = fileBytes(root, 'AGENTS.md');
  const priorManifest = inspection.manifest;
  const previouslyInstalled = priorManifest?.files as Record<string, string> | undefined;
  const rootOwned = agentsExisting && previouslyInstalled?.['AGENTS.md'] === digest(agentsExisting);
  const entrypoint =
    !agentsExisting ||
    agentsExisting.toString('utf8') === agents ||
    (mode === 'migrate' && rootOwned)
      ? 'AGENTS.md'
      : 'stavel-agents.policy.md';
  if (entrypoint === 'AGENTS.md' || !fileBytes(root, entrypoint)) {
    desired.set(entrypoint, Buffer.from(agents));
    reasons.set(
      entrypoint,
      entrypoint === 'AGENTS.md'
        ? 'root agent routing'
        : 'preserve existing root instructions; companion integration remains pending',
    );
  }
  return { agentsExisting, priorManifest, entrypoint };
}
