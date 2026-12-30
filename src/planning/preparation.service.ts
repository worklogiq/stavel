import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { Refused, fileBytes, relativeName, targetRoot } from '../filesystem/filesystem.service.js';
import type { AnswersDocument } from '../framework.types.js';
import { expandAnswers } from '../inspection/question-answers.service.js';
import { alignedDecisions } from '../inspection/questions.service.js';
import { inspectRepository } from '../inspection/repository-inspection.service.js';
import { decisionValue, validateAnswers } from './answers.schema.js';
import { configurationForAnswers } from './configuration.mapper.js';
import { migrationMappings } from './documents.service.js';
import type { PlanningContext, PlanningOptions } from './planning.types.js';

export function preparePlanning(options: PlanningOptions): PlanningContext {
  const root = targetRoot(options.root);
  if (!options.name?.trim() || /[\x00-\x1f]/.test(options.name))
    throw new Refused('project name must be nonempty and contain no control characters');
  const track = options.track ?? 'existing';
  if (!['greenfield', 'existing', 'research'].includes(track))
    throw new Refused(`invalid track: ${track}`);
  const mode = options.mode ?? (track === 'greenfield' ? 'bootstrap' : 'adopt');
  validateAnswers(options.answers);
  if (mode !== 'migrate' && Object.keys(options.answers.mappings ?? {}).length)
    throw new Refused(
      'mappings is migration-only; use ownership for canonical-document roles when adopting without renaming',
    );
  const recordedName = decisionValue(options.answers.answers['project.name']);
  if (recordedName !== undefined && recordedName !== options.name)
    throw new Refused('--name conflicts with the aligned project.name answer');
  const recordedMode = decisionValue(options.answers.answers['workflow.mode']);
  if (recordedMode !== undefined && recordedMode !== mode)
    throw new Refused('--mode conflicts with the aligned workflow.mode answer');

  const expanded = expandAnswers(options.answers) as AnswersDocument;
  const normalizedAnswers: AnswersDocument = {
    ...expanded,
    answers: {
      ...expanded.answers,
      'project.name': expanded.answers['project.name'] ?? options.name,
      'workflow.mode': expanded.answers['workflow.mode'] ?? mode,
    },
  };

  const distribution = locateDistribution(options.sourceRoot);
  if (options.upgradeBaseline && mode !== 'migrate')
    throw new Refused('baseline upgrade requires an aligned mode migrate plan');
  const resolved = resolveRepositoryConfiguration({
    root,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
    scope: options.scope,
    taskAmendments: options.taskAmendments,
    upgradeBaseline: options.upgradeBaseline,
  });
  if (options.scope || options.taskAmendments?.length)
    throw new Refused(
      'adoption plans persist repository policy only; task/scope amendments are read-only inputs ' +
        'for their workflow, not standing configuration writes',
    );
  if (
    options.configurationHome !== undefined &&
    !['root', 'directory'].includes(options.configurationHome)
  )
    throw new Refused('configurationHome must be root or directory');
  if (resolved.kind === 'configured-directory' && options.configurationHome === 'root')
    throw new Refused(
      'directory-to-root configuration downgrade requires a separate explicit migration',
    );
  const configurationHome =
    options.configurationHome ?? (resolved.kind === 'legacy-root' ? 'root' : 'directory');
  if (resolved.kind === 'legacy-root' && configurationHome === 'directory' && mode !== 'migrate')
    throw new Refused('root configuration retirement requires mode migrate with aligned decisions');

  const decisions = alignedDecisions({ ...options, root, track, answers: normalizedAnswers });
  decisions['project.name'] = options.name;
  decisions['workflow.mode'] = mode;
  const projectOwner = String(decisions['project.owner'] ?? 'project-maintainer');
  const persistedDecisions = new Map(
    resolved.decisions
      .filter((record) => record.scope === 'repository')
      .map((record) => [record.id, record]),
  );
  const configurationDecisions = options.upgradeBaseline
    ? Object.fromEntries(
        Object.entries(decisions).filter(
          ([id]) =>
            Object.hasOwn(options.answers.answers, id) ||
            (persistedDecisions.has(id) &&
              persistedDecisions.get(id)!.origin !== 'profile-default'),
        ),
      )
    : decisions;
  const config = configurationForAnswers(
    resolved.config,
    normalizedAnswers,
    configurationDecisions,
  );
  const frameworkRoot =
    options.frameworkPath ??
    (normalizedAnswers.configuration?.documentation?.roots ||
    decisions['documentation.taxonomy'] === 'mapped' ||
    resolved.kind !== 'absent'
      ? config.documentation?.roots?.[0]
      : undefined);
  if (frameworkRoot) {
    relativeName(frameworkRoot);
    const work = config.workflow?.work as Record<string, unknown> | undefined;
    const explicitWork = normalizedAnswers.configuration?.workflow?.work as
      Record<string, unknown> | undefined;
    if (resolved.kind === 'absent' && Array.isArray(work?.roots) && !explicitWork?.roots)
      work.roots = work.roots.map((name) =>
        typeof name === 'string' && (name === 'docs/internal' || name.startsWith('docs/internal/'))
          ? `${frameworkRoot}${name.slice('docs/internal'.length)}`
          : name,
      );
    config.documentation!.roots = (
      config.documentation?.roots ?? ['docs/internal', 'docs/public']
    ).map((name) =>
      name === 'docs/internal' || name.startsWith('docs/internal/')
        ? `${frameworkRoot}${name.slice('docs/internal'.length)}`
        : name,
    );
    const owners = config.documentation?.ownershipRoots as Record<string, string> | undefined;
    if (owners)
      config.documentation!.ownershipRoots = Object.fromEntries(
        Object.entries(owners).map(([role, name]) => [
          role,
          name === 'docs/internal' || name.startsWith('docs/internal/')
            ? `${frameworkRoot}${name.slice('docs/internal'.length)}`
            : name,
        ]),
      );
    const defaultOwnerPaths = new Set(
      (
        (distribution.config.documentation?.owners as
          | Array<{
              path: string;
            }>
          | undefined) ?? []
      ).map((owner) => owner.path),
    );
    if (
      !normalizedAnswers.configuration?.documentation?.owners &&
      Array.isArray(config.documentation?.owners)
    )
      config.documentation.owners = config.documentation.owners.map((owner) => {
        const record = owner as Record<string, unknown>;
        const name = String(record.path);
        return defaultOwnerPaths.has(name) &&
          (name === 'docs/internal' || name.startsWith('docs/internal/'))
          ? { ...record, path: `${frameworkRoot}${name.slice('docs/internal'.length)}` }
          : record;
      });
    if (
      config.documentation?.archive &&
      typeof config.documentation.archive.root === 'string' &&
      config.documentation.archive.root.startsWith('docs/internal/')
    )
      config.documentation.archive.root =
        frameworkRoot + config.documentation.archive.root.slice('docs/internal'.length);
  }

  const naming = config.documentation?.naming ?? { shape: 'typed', identifierCase: 'kebab' };
  const inspection = inspectRepository({ root, track });
  const inputs: Record<string, string | null> = {
    ...Object.fromEntries(inspection.files.map((file) => [file.path, file.hash])),
    ...resolved.inputs,
  };
  const desired = new Map<string, Buffer>();
  const reasons = new Map<string, string>();
  const origins: Record<string, string> = {};
  const mapping =
    mode === 'migrate'
      ? migrationMappings(
          inspection.files.map((file) => file.path),
          normalizedAnswers,
          naming,
          [
            ...(config.documentation?.kinds ?? []),
            ...Object.keys(config.documentation?.metadata?.kindAliases ?? {}),
          ],
          config.documentation?.archive?.root as string | undefined,
        )
      : {};
  for (const [from, to] of Object.entries(mapping)) {
    const source = fileBytes(root, from)!;
    const oldDestination = fileBytes(root, to);
    if (oldDestination && !mapping[to] && from !== to && !oldDestination.equals(source))
      throw new Refused(`no files written; differing migration destination requires review: ${to}`);
    desired.set(to, source);
    origins[to] = from;
    reasons.set(to, 'approved taxonomy migration preserving the original document');
  }
  return {
    options,
    root,
    track,
    mode,
    normalizedAnswers,
    distribution,
    resolved,
    configurationHome,
    decisions,
    projectOwner,
    persistedDecisions,
    config,
    frameworkRoot,
    naming,
    inspection,
    inputs,
    desired,
    reasons,
    origins,
    mapping,
  };
}
