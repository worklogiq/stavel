import { assertCurrentArtifact } from '../configuration/retired-story.service.js';
import { validateInvocationTemplates } from './invocation-templates.service.js';
import type { ArtifactBaselineDefinitions } from './artifact.types.js';
import type { ConfigurationDefinition } from '../configuration/configuration.types.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { documentKindSyntax } from '../naming/document-kinds.service.js';
import {
  Refused,
  contained,
  fileBytes,
  readJson,
  relativeName,
} from '../filesystem/filesystem.service.js';

import type {
  ArtifactCatalog,
  ArtifactDefinition,
  ArtifactDefinitions,
  ArtifactQueryOptions,
  ArtifactSection,
  ArtifactSelection,
} from './artifact.types.js';

import { roleClosure, strings } from './role-closure.service.js';
export const stableId = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/;

function definition(
  value: unknown,
  expectedId: string,
  section = false,
): ArtifactDefinition | ArtifactSection {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Refused(`invalid artifact definition: ${expectedId}`);
  const item = value as ArtifactDefinition;
  if (
    item.id !== expectedId ||
    !stableId.test(item.id) ||
    typeof item.title !== 'string' ||
    !item.title.trim()
  )
    throw new Refused(`invalid artifact definition identity/title: ${expectedId}`);
  strings(item.triggers, 'obligation triggers');
  if (item.role !== undefined && (typeof item.role !== 'string' || !stableId.test(item.role)))
    throw new Refused('invalid artifact role ' + expectedId);
  if (section) {
    strings(item.aliases, 'section aliases');
    if (item.waivable !== undefined && typeof item.waivable !== 'boolean')
      throw new Refused('invalid section waiver policy');
    if (item.guidance !== undefined && typeof item.guidance !== 'string')
      throw new Refused(`invalid section guidance: ${expectedId}`);
    return item as unknown as ArtifactSection;
  }
  if (
    typeof item.family !== 'string' ||
    !stableId.test(item.family) ||
    typeof item.kind !== 'string' ||
    !documentKindSyntax.test(item.kind)
  )
    throw new Refused(`invalid artifact family/kind: ${expectedId}`);
  if (typeof item.template !== 'string' || !item.template.endsWith('.md'))
    throw new Refused(`artifact template must be Markdown: ${expectedId}`);
  relativeName(item.template);
  if (strings(item.kindAliases, 'kind aliases').some((alias) => !documentKindSyntax.test(alias)))
    throw new Refused('invalid kind alias ' + expectedId);
  if (
    item.templateSource !== undefined &&
    !['repository', 'distribution'].includes(item.templateSource)
  )
    throw new Refused(`unknown artifact template source: ${expectedId}`);
  if (
    item.identifierSuffix !== undefined &&
    (typeof item.identifierSuffix !== 'string' ||
      !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(item.identifierSuffix))
  )
    throw new Refused(
      `artifact identifierSuffix must be a portable kebab identifier: ${expectedId}`,
    );
  for (const field of ['surfaces', 'requiredFacts', 'sections', 'dependencies'] as const) {
    if (field === 'dependencies' && item[field] === undefined) continue;
    if (
      !Array.isArray(item[field]) ||
      item[field]!.some((value) => typeof value !== 'string' || !value.trim()) ||
      new Set(item[field]).size !== item[field]!.length
    )
      throw new Refused(`invalid artifact ${field}: ${expectedId}`);
  }
  return item;
}

export function loadArtifactCatalog(sourceRoot?: string): ArtifactCatalog {
  const distribution = locateDistribution(sourceRoot);
  const catalog = readJson<ArtifactCatalog>(
    contained(distribution.root, 'config/artifacts.catalog.json'),
  );
  if (
    !catalog ||
    catalog.product !== 'stavel' ||
    catalog.schemaVersion !== 1 ||
    !Number.isInteger(catalog.version) ||
    !Array.isArray(catalog.artifacts) ||
    !Array.isArray(catalog.sections)
  )
    throw new Refused('unsupported artifact catalog');
  const artifactIds = new Set<string>(),
    sectionIds = new Set<string>();
  for (const section of catalog.sections) {
    definition(section, section?.id, true);
    if (sectionIds.has(section.id)) throw new Refused(`duplicate artifact section: ${section.id}`);
    sectionIds.add(section.id);
  }
  for (const artifact of catalog.artifacts) {
    definition(artifact, artifact?.id);
    if (artifactIds.has(artifact.id)) throw new Refused(`duplicate artifact: ${artifact.id}`);
    artifactIds.add(artifact.id);
    if (artifact.sections.some((id) => !sectionIds.has(id)))
      throw new Refused(`unknown artifact section in ${artifact.id}`);
    const portable = distribution.catalog.assets.find(
      (asset) => asset.source === artifact.template,
    );
    if (
      !portable ||
      !['template', 'repository-template'].includes(portable.role) ||
      !fileBytes(distribution.root, artifact.template)?.length
    )
      throw new Refused(`artifact template is not a nonempty portable asset: ${artifact.template}`);
  }
  if (catalog.questions !== undefined) {
    if (
      !Array.isArray(catalog.questions) ||
      new Set(catalog.questions.map((item) => item?.id)).size !== catalog.questions.length
    )
      throw new Refused('invalid artifact question identities');
    for (const question of catalog.questions)
      if (
        !question ||
        !stableId.test(question.id) ||
        typeof question.fact !== 'string' ||
        !question.fact.trim() ||
        typeof question.prompt !== 'string' ||
        !question.prompt.trim() ||
        !Array.isArray(question.requiredFor) ||
        question.requiredFor.some((id) => !artifactIds.has(id))
      )
        throw new Refused('invalid artifact question definition');
  }
  validateInvocationTemplates(catalog, distribution);
  return catalog;
}

/** Definitions supplied by the common resolver are already amended; do not independently replay amendments. */
export function artifactBaselineDefinitions(catalog: ArtifactCatalog): ArtifactBaselineDefinitions {
  return {
    artifacts: Object.fromEntries(
      catalog.artifacts.map((item) => [item.id, structuredClone(item)]),
    ),
    sections: Object.fromEntries(catalog.sections.map((item) => [item.id, structuredClone(item)])),
    questions: Object.fromEntries(
      (catalog.questions ?? []).map((item) => [item.id, structuredClone(item)]),
    ),
  };
}

export function queryArtifacts(options: ArtifactQueryOptions = {}): ArtifactSelection {
  const catalog = options.catalog ?? loadArtifactCatalog(options.sourceRoot);
  const definitions = options.definitions ?? artifactBaselineDefinitions(catalog);
  for (const id of options.selectedIds ?? []) assertCurrentArtifact(id);
  const artifacts = Object.entries(definitions.artifacts ?? {})
    .filter(([id]) => id !== 'artifact.story')
    .map(([id, item]) => definition(item, id) as ArtifactDefinition);
  const sections = Object.entries(definitions.sections ?? {}).map(
    ([id, item]) => definition(item, id, true) as ArtifactSection,
  );
  for (const item of artifacts) assertCurrentArtifact(item.id, item);
  const sectionIds = new Set(sections.map((section) => section.id));
  const requirements = roleClosure(
    catalog,
    artifacts,
    sections,
    strings(options.surfaces, 'surfaces'),
  )
    .filter((r) => r.reasons.length)
    .map(({ role, sections }) => ({ role, sections }));
  const selected = options.selectedIds ? new Set(options.selectedIds) : null;
  const omissions = options.omissions ?? [];
  if (
    new Set(omissions.map((item) => item.id)).size !== omissions.length ||
    omissions.some((item) => !item.reason?.trim())
  )
    throw new Refused('artifact omissions require unique IDs and reasons');
  const omitted = [...omissions],
    unresolved: string[] = [];
  for (const artifact of catalog.artifacts)
    if (!artifacts.some((item) => item.id === artifact.id))
      omitted.push({
        id: artifact.id,
        reason: 'Omitted by the effective resolved artifact definitions.',
      });
  const result: ArtifactDefinition[] = [];
  for (const id of selected ?? [])
    if (!artifacts.some((item) => item.id === id))
      unresolved.push(`Unknown or omitted artifact: ${id}`);
  for (const omission of omissions)
    if (!artifacts.some((item) => item.id === omission.id))
      unresolved.push(`Unknown omission target: ${omission.id}`);
  for (const artifact of artifacts) {
    for (const id of artifact.sections.filter((id) => !sectionIds.has(id))) {
      const baseline = catalog.sections.find((section) => section.id === id);
      if (!baseline)
        throw new Refused(`artifact ${artifact.id} references an unknown section: ${id}`);
      if (baseline.required) throw new Refused(`cannot omit required artifact section: ${id}`);
      omitted.push({ id, reason: 'Omitted by the effective resolved section definitions.' });
    }
    if (selected && !selected.has(artifact.id)) continue;
    const omission = omissions.find((item) => item.id === artifact.id);
    if (omission) {
      if (artifact.required) throw new Refused(`cannot omit required artifact: ${artifact.id}`);
      continue;
    }
    if (
      !selected &&
      options.surfaces?.length &&
      !artifact.surfaces.includes('any') &&
      !options.surfaces.some((surface) => artifact.surfaces.includes(surface))
    ) {
      omitted.push({
        id: artifact.id,
        reason: `Not applicable to selected surfaces: ${options.surfaces.join(', ')}`,
      });
      continue;
    }
    result.push({ ...artifact, sections: artifact.sections.filter((id) => sectionIds.has(id)) });
  }
  for (const artifact of result)
    for (const dependency of artifact.dependencies ?? [])
      if (
        !/^(?:sections|checks|questions)\./.test(dependency) &&
        !result.some((item) => item.id === dependency.replace(/^artifacts\./, ''))
      )
        unresolved.push(`${artifact.id} requires selected artifact ${dependency}`);
  return {
    requirements,
    artifacts: structuredClone(result),
    sections: structuredClone(sections),
    omitted,
    unresolved,
  };
}
