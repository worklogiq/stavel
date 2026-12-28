import type { AlignedDecisionsOptions, QuestionsOptions } from './inspection.types.js';
import type { Question, QuestionsResult } from '../framework.types.js';
import {
  contextDecisions,
  surfaceCapabilities,
} from '../configuration/context-decisions.service.js';
import { resolvePhilosophies } from '../philosophies/concept-resolution.service.js';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { Refused } from '../filesystem/filesystem.service.js';
import { inspectRepository } from './repository-inspection.service.js';
import { evaluateQuestions } from './question-evaluation.service.js';

export function getQuestions(options: QuestionsOptions): QuestionsResult {
  return questions(options, false);
}
export function installationQuestions(options: QuestionsOptions): QuestionsResult {
  return questions(options, true);
}
function questions(options: QuestionsOptions, installation: boolean) {
  const inspection = inspectRepository(options);
  const distribution = locateDistribution(options.sourceRoot);
  const configuration = resolveRepositoryConfiguration({
    root: inspection.root,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
    scope: options.scope,
    taskAmendments: options.taskAmendments,
    upgradeBaseline: options.upgradeBaseline,
  });
  const checksOnly = configuration.config.workflow?.context?.use === 'checks-only';
  if (
    installation ||
    (!checksOnly &&
      !options.intentRef &&
      !configuration.decisionSchema &&
      !configuration.config.philosophies?.concepts)
  )
    return evaluateQuestions(options, inspection, configuration);
  const guidance = resolvePhilosophies({
    root: inspection.root,
    sourceRoot: options.sourceRoot,
    scope: options.scope,
    intentRef: options.intentRef,
  });
  const scope = options.scope ?? guidance.intent?.scope ?? 'repository';
  const assessment = contextDecisions(
    { ...inspection, configuration },
    scope,
    guidance.surfaces,
    distribution.root,
    checksOnly,
    options.track,
  );
  const allowed = new Set(assessment.questions.map((q) => q.id));
  const scoped = checksOnly
    ? {
        ...configuration,
        definitions: {
          ...configuration.definitions,
          questions: Object.fromEntries(
            Object.entries(configuration.definitions.questions ?? {}).filter(([id]) =>
              allowed.has(id),
            ),
          ),
        },
      }
    : configuration;
  const result = evaluateQuestions(
    { ...options, scope },
    inspection,
    scoped,
    surfaceCapabilities(guidance.surfaces),
  );
  for (const id of [...assessment.unresolved, ...assessment.unknown]) {
    if (Object.hasOwn(options.answers?.answers ?? {}, id) && Object.hasOwn(result.resolved, id))
      continue;
    if (!result.unresolved.includes(id)) result.unresolved.push(id);
    delete result.resolved[id];
    const existing = result.questions.find((q) => q.id === id);
    if (existing) existing.required = true;
    else
      result.questions.push({
        ...configuration.definitions.questions?.[id],
        id,
        required: true,
      } as Question);
  }
  return result;
}
export function alignedDecisions(options: AlignedDecisionsOptions): Record<string, unknown> {
  if (
    !options.answers ||
    options.answers.alignment?.confirmed !== true ||
    typeof options.answers.alignment.instruction !== 'string' ||
    !options.answers.alignment.instruction.trim()
  )
    throw new Refused(
      'generation requires an alignment record with confirmed=true and the actual user instruction ' +
        'reference; inspect/questions remain read-only',
    );
  const questions = installationQuestions(options);
  if (questions.unresolved.length)
    throw new Refused(
      `applicable required decisions remain unresolved: ${questions.unresolved.join(', ')}; ` +
        'gather all answers and alignment before generating files',
    );
  return questions.resolved;
}
