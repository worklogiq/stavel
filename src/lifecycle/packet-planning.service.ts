import path from 'node:path';
import type { ExecutionPacketOptions, ExecutionPacketResult } from './lifecycle.types.js';

import { loadArtifactCatalog, queryArtifacts } from '../artifact/artifact-catalog.service.js';
import { renderArtifactTemplate } from '../artifact/artifact-rendering.service.js';
import type { ArtifactDefinition } from '../artifact/artifact.types.js';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import {
  Refused,
  digest,
  fileHash,
  jsonText,
  relativeName,
  targetRoot,
} from '../filesystem/filesystem.service.js';

import { prerequisiteState, readPrerequisite, requireFile } from './execution-evidence.service.js';
import { meaningful, plain, safeId } from './execution-validation.service.js';
import type {
  DeliverySlice,
  PacketManifest,
  SliceExecution,
  SourceReference,
} from './lifecycle.types.js';
import { validateManifest } from './manifest-validation.service.js';
import { manifestContent, packetGraph } from './packet-graph.service.js';
import { preparePacketSources } from './packet-sources.service.js';
import {
  executionBlock,
  packetFilename,
  trackerBlock,
  validatePacketLinks,
} from './packet-rendering.service.js';

export function planExecutionPacket(options: ExecutionPacketOptions): ExecutionPacketResult {
  const root = targetRoot(options.root),
    id = safeId(options.packetId),
    ownerPath = relativeName(options.ownerPath);
  const distribution = locateDistribution(options.sourceRoot);
  if (options.resolution && targetRoot(options.resolution.root) !== root)
    throw new Refused('packet configuration resolution belongs to another repository');
  const resolution =
    options.resolution ??
    resolveRepositoryConfiguration({
      root,
      packagedBaseline: distribution.config,
      packagedDefinitions: packagedConfigurationDefinitions(distribution),
      explicitConfig: options.config,
    });
  const config = resolution.config;
  const configuredPackets = config.workflow?.packets;
  if (configuredPackets !== undefined && !plain(configuredPackets))
    throw new Refused('workflow.packets must be an object');
  const referenceMode =
    options.referenceMode ??
    (configuredPackets as Record<string, unknown> | undefined)?.referenceMode ??
    'legacy';
  if (!['legacy', 'versioned'].includes(String(referenceMode)))
    throw new Refused('unsupported packet source-reference mode');
  const versioned = referenceMode === 'versioned';
  if (options.retainSources !== undefined && typeof options.retainSources !== 'boolean')
    throw new Refused('retainSources must be an explicit boolean');
  const storyPolicy = config.workflow?.stories?.generation ?? 'ask';
  if (
    !['ask-when-relevant', 'ask', 'always', 'never'].includes(storyPolicy) ||
    (options.stories !== undefined && typeof options.stories !== 'boolean')
  )
    throw new Refused('invalid story-generation decision');
  if (options.substantial !== undefined && typeof options.substantial !== 'boolean')
    throw new Refused('substantial scope must be an explicit boolean when supplied');
  if (
    options.stories === undefined &&
    (storyPolicy === 'ask' || (storyPolicy === 'ask-when-relevant' && options.substantial === true))
  )
    return {
      state: 'input-required',
      questions: ['Generate local story documents for this PLAN scope?'],
    };
  const stories = options.stories ?? storyPolicy === 'always';
  if (
    !Array.isArray(options.designs) ||
    !options.designs.length ||
    !Array.isArray(options.slices) ||
    !options.slices.length ||
    !meaningful(options.title) ||
    !meaningful(options.owner)
  )
    throw new Refused('packet requires designs, owner, title and coherent slices');
  const configuredReview = config.workflow?.review;
  if (configuredReview !== undefined && !plain(configuredReview))
    throw new Refused('workflow.review must be an object');
  const reviewPolicy =
    (configuredReview as Record<string, unknown> | undefined)?.design ??
    'recommended-for-substantial';
  if (
    typeof reviewPolicy !== 'string' ||
    !['recommended-for-substantial', 'required-for-substantial', 'none'].includes(reviewPolicy)
  )
    throw new Refused(`unsupported design-review policy: ${String(reviewPolicy)}`);
  if (
    reviewPolicy === 'required-for-substantial' &&
    options.substantial !== false &&
    (!options.review || options.review.kind === 'design-selection')
  )
    throw new Refused(
      'repository policy requires actual design review or an explicit ' +
        'task exception for substantial work',
    );
  if (
    options.review &&
    (!meaningful(options.review.source) ||
      !['accepted-design', 'task-exception', 'design-selection'].includes(options.review.kind))
  )
    throw new Refused('invalid selected design review/selection source');
  const inputs: Record<string, string | null> = { ...resolution.inputs };
  const preparedSources = preparePacketSources({
    root,
    designs: options.designs,
    review: options.review,
    versioned,
    retainSources: options.retainSources,
  });
  const { designs, review, changes: retained } = preparedSources;
  Object.assign(inputs, preparedSources.inputs);
  const ids = new Set(options.slices.map((slice) => safeId(slice.id)));
  if (ids.size !== options.slices.length) throw new Refused('duplicate slice ID');
  const prerequisiteEvidence: PacketManifest['prerequisiteEvidence'] = {};
  const prerequisiteReferences: SourceReference[] = [];
  for (const [dependency, evidence] of Object.entries(options.prerequisiteEvidence ?? {})) {
    const hash = (inputs[evidence] = requireFile(root, evidence));
    Object.assign(inputs, prerequisiteState(root, dependency, evidence));
    const prerequisite = readPrerequisite(root, dependency, evidence);
    prerequisiteReferences.push(...Object.values(prerequisite.state.sourceReferences ?? {}));
    prerequisiteEvidence[dependency] = versioned
      ? {
          path: evidence,
          sha256: digest(jsonText(prerequisite.state)),
          scope: 'execution-state',
        }
      : { path: evidence, sha256: hash };
  }
  const graph = new Map(options.slices.map((slice) => [slice.id, slice.dependencies ?? []]));
  const visiting = new Set<string>(),
    seen = new Set<string>();
  const visit = (slice: string): void => {
    if (visiting.has(slice)) throw new Refused('execution dependency cycle');
    if (seen.has(slice)) return;
    visiting.add(slice);
    for (const dependency of graph.get(slice)!) {
      if (ids.has(dependency)) visit(dependency);
      else if (!(dependency in prerequisiteEvidence))
        throw new Refused(`unknown or unverified prerequisite: ${dependency}`);
    }
    visiting.delete(slice);
    seen.add(slice);
  };
  for (const slice of options.slices) {
    if (
      !slice.objective?.trim() ||
      !slice.endpoint?.trim() ||
      !slice.checks?.length ||
      slice.checks.some((check) => !check.trim())
    )
      throw new Refused(`slice ${slice.id} requires objective, coherent endpoint and verification`);
    visit(slice.id);
  }
  const home = `${ownerPath}/execution/${id}`;
  const naming = config.documentation?.naming ?? {
    shape: 'typed' as const,
    identifierCase: 'kebab' as const,
  };
  const roleIds = [
    'artifact.execution-plan',
    'artifact.execution-slice',
    'artifact.macro-execution',
    ...(stories ? ['artifact.story'] : []),
  ];
  const selected = queryArtifacts({
    sourceRoot: options.sourceRoot,
    catalog: loadArtifactCatalog(options.sourceRoot),
    definitions: resolution.definitions,
    selectedIds: roleIds,
  });
  if (selected.unresolved.length) {
    const sources = roleIds
      .map(
        (roleId) =>
          roleId +
          ': ' +
          (resolution.provenance[`workflow.definitions.artifacts.${roleId}`]?.source ??
            resolution.baseline.path ??
            `selected ${resolution.kind} configuration`),
      )
      .join('; ');
    throw new Refused(
      'PLAN mandatory artifact roles are unresolved: ' +
        selected.unresolved.join('; ') +
        '; effective sources: ' +
        sources,
    );
  }
  const role = (roleId: string): ArtifactDefinition => {
    const artifact = selected.artifacts.find((artifact) => artifact.id === roleId);
    if (!artifact || (roleId !== 'artifact.story' && artifact.family !== 'execution'))
      throw new Refused(
        'PLAN needs compatible ' +
          roleId +
          '; resolve its effective artifact definition instead of silently ' +
          'falling back',
      );
    return artifact;
  };
  const macro = `${home}/${packetFilename(id, role('artifact.macro-execution').kind, naming)}`;
  const planFile = `${home}/${packetFilename(id, role('artifact.execution-plan').kind, naming)}`;
  const manifest: PacketManifest = {
    schemaVersion: versioned ? 2 : 1,
    id,
    ownerPath,
    plan: planFile,
    designs,
    review,
    slices: options.slices.map((slice) => ({
      id: slice.id,
      path: `${home}/${packetFilename(slice.id, role('artifact.execution-slice').kind, naming)}`,
      dependencies: slice.dependencies ?? [],
    })),
    prerequisiteEvidence,
    macro,
    stories: stories
      ? options.slices.map(
          (slice) => `${home}/${packetFilename(slice.id, role('artifact.story').kind, naming)}`,
        )
      : [],
  };
  const manifestPath = `${home}/packet.manifest.json`;
  validateManifest(root, manifestPath, manifest);
  const link = (from: string, label: string, target: string) =>
    `[${label.replace(/([\\\[\]])/g, '\\$1')}](<${encodeURI(
      path.posix.relative(path.posix.dirname(from), target),
    )
      .replace(/#/g, '%23')
      .replace(/\?/g, '%3F')}>)`;
  const dependencies = (from: string, slice: DeliverySlice) =>
    (slice.dependencies ?? [])
      .map((dependency) =>
        link(
          from,
          dependency,
          manifest.slices.find((item) => item.id === dependency)?.path ??
            prerequisiteEvidence[dependency]!.path,
        ),
      )
      .join(', ') || 'None declared';
  const sourceIndex = (from: string) =>
    designs
      .map(
        (source) =>
          '- ' +
          link(from, path.posix.basename(source.path), source.path) +
          ' — SHA-256: `' +
          source.sha256 +
          '`',
      )
      .join('\n');
  const sliceIndex = (from: string) =>
    '| Slice | Coherent endpoint | Dependencies |\n| --- | --- | --- |\n' +
    options.slices
      .map(
        (slice) =>
          '| ' +
          link(from, slice.id, manifest.slices.find((record) => record.id === slice.id)!.path) +
          ' | ' +
          slice.endpoint.replace(/\|/g, '\\|').replace(/[\r\n]+/g, ' ') +
          ' | ' +
          dependencies(from, slice) +
          ' |',
      )
      .join('\n');
  const dependencyIndex = (from: string) =>
    options.slices.map((slice) => `- ${slice.id}: ${dependencies(from, slice)}`).join('\n');
  const branch =
    options.branch ??
    options.facts?.branch ??
    'Not selected (working tree); source design hashes are recorded in packet.manifest.json.';
  if (!meaningful(branch))
    throw new Refused('branch/source snapshot must be actual text or omitted as not selected');
  const facts = (from: string, extra: Record<string, string> = {}): Record<string, string> => ({
    ...options.facts,
    title: options.title,
    owner: options.owner,
    branch,
    initiative: options.title,
    phase: 'planning',
    scope: options.title,
    source_design_index: sourceIndex(from),
    slice_index: sliceIndex(from),
    dependency_index: dependencyIndex(from),
    ...extra,
  });
  const mergeInputs = (selectedInputs: Record<string, string | null>) => {
    for (const [name, expected] of Object.entries(selectedInputs)) {
      if (name in inputs && inputs[name] !== expected)
        throw new Refused(`conflicting/stale packet rendering input: ${name}`);
      inputs[name] = expected;
    }
  };
  const render = (
    artifactId: string,
    destination: string,
    actualFacts: Record<string, string>,
    templateContent?: string,
  ): string => {
    const rendered = renderArtifactTemplate({
      root,
      sourceRoot: options.sourceRoot,
      config,
      definitions: resolution.definitions,
      artifactId,
      destination,
      facts: actualFacts,
      alignment: options.alignment,
      ...(templateContent !== undefined ? { templateContent } : {}),
    });
    mergeInputs(rendered.inputs);
    if (/<!--\s*stavel:(?:execution|generated execution-tracker)\b/.test(rendered.content))
      throw new Refused(
        `template must leave canonical execution state/tracker ownership to PLAN: ${artifactId}`,
      );
    // Remove only the competing template field; retain Mode/branch text on the
    // same line and retain every effective custom section/guidance body.
    return (
      rendered.content
        .replace(/^[ \t]*execution-status:[ \t]*[A-Za-z-]+\.?[ \t]*/gm, '')
        .trimEnd() + '\n'
    );
  };
  const changes: Array<{ path: string; content: string; reason: string }> = [],
    initialStates: SliceExecution[] = [];
  for (const slice of options.slices) {
    const record = manifest.slices.find((item) => item.id === slice.id)!;
    const state: SliceExecution = {
      schemaVersion: versioned ? 2 : 1,
      packetId: id,
      sliceId: slice.id,
      status: 'planned',
      evidence: [],
      checks: slice.checks.map((check, index) => ({
        id: `check-${index + 1}`,
        state: 'unavailable',
        required: true,
        evidence: check,
        description: check,
      })),
    };
    initialStates.push(state);
    const actualFacts = facts(record.path, {
      title: slice.title,
      slice: slice.id,
      objective: slice.objective,
      endpoint: slice.endpoint,
      checks: slice.checks.map((check) => `- ${check}`).join('\n'),
      dependencies: dependencies(record.path, slice),
    });
    const body =
      render('artifact.execution-slice', record.path, actualFacts) +
      ('\n' +
        executionBlock(state) +
        '\n\n## Planned slice contract\n\n' +
        slice.objective +
        '\n\nCoherent endpoint: ' +
        slice.endpoint +
        '\n\n### Selected verification\n\n' +
        actualFacts.checks +
        '\n\n### Source designs\n\n' +
        sourceIndex(record.path) +
        '\n\nDependencies: ' +
        actualFacts.dependencies +
        '\n');
    changes.push({
      path: record.path,
      content: body,
      reason:
        'render effective execution-slice artifact/sections and append canonical planned state',
    });
    if (stories) {
      const name = manifest.stories[options.slices.indexOf(slice)]!;
      let content = render(
        'artifact.story',
        name,
        facts(name, {
          title: slice.title,
          story_id: slice.id,
          requirement_id: 'See selected design requirements',
          acceptance: slice.endpoint,
          check_or_evidence: slice.checks.join('; '),
        }),
        options.storyContent,
      );
      content +=
        '\n\n## Planned outcome\n\n' +
        slice.objective +
        '\n\n[Canonical execution slice](' +
        path.posix.basename(record.path) +
        ')\n';
      changes.push({
        path: name,
        content,
        reason: 'render effective story artifact/sections from the selected repository template',
      });
    }
  }
  const selection =
    review.kind === 'design-selection'
      ? 'Selected design baseline; this is not accepted-review evidence.'
      : `Provided ${review.kind} source: ${review.source}.`;
  const planned =
    render(
      'artifact.execution-plan',
      planFile,
      facts(
        planFile,
        versioned
          ? {
              slice_index:
                'See the canonical delivery graph below; slice results own actual progress.',
              dependency_index:
                'Declared dependencies are owned by the canonical delivery graph below.',
            }
          : {},
      ),
    ) +
    ('\n## Canonical planning inputs\n\n' +
      selection +
      '\n\n' +
      sourceIndex(planFile) +
      (versioned
        ? ''
        : '\n\n## Canonical delivery index\n\n' +
          sliceIndex(planFile) +
          '\n\n## Qualified dependencies\n\n' +
          dependencyIndex(planFile)) +
      '\n' +
      (versioned ? '\n## Canonical delivery graph\n\n' + packetGraph(manifest) + '\n' : ''));
  changes.push({
    path: planFile,
    content: planned,
    reason:
      'render effective execution-plan artifact with actual source, ' +
      'slice and dependency indexes',
  });
  const macroBody =
    render('artifact.macro-execution', macro, facts(macro)) +
    `\n${trackerBlock(manifest, initialStates)}\n`;
  changes.push({
    path: macro,
    content: macroBody,
    reason: 'render effective macro artifact/sections and initialize its owned derived tracker',
  });
  changes.push({
    path: manifestPath,
    content: manifestContent(manifest),
    reason: 'versioned packet identity and selected design/review sources',
  });
  if (changes.some((change) => fileHash(root, change.path) !== null))
    throw new Refused('packet destination already exists; update or explicitly migrate it');
  validatePacketLinks(root, changes, inputs);
  const sourceReferences = [
    ...designs.flatMap((source) => (source.reference ? [source.reference] : [])),
    ...(review.reference ? [review.reference] : []),
    ...prerequisiteReferences,
  ];
  return {
    state: 'preview',
    questions: [],
    manifest,
    plan: mutationPlan({
      root,
      alignment: options.alignment,
      changes: [...changes, ...new Map(retained.map((change) => [change.path, change])).values()],
      inputs,
      ...(sourceReferences.length ? { sourceReferences } : {}),
    }),
  };
}
