import { isDeepStrictEqual } from 'node:util';
import type { AlignedDecisionsOptions, QuestionsOptions } from './inspection.types.js';

import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { ownConfigurationValue } from '../configuration/configuration-schema.service.js';
import {
  augmentDocumentationTaxonomy,
  mergeConfigurationOverrides,
} from '../configuration/configuration-values.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { Refused } from '../filesystem/filesystem.service.js';
import type { AnswerRecord, Question, QuestionsResult } from '../framework.types.js';

import {
  answerValue,
  expandAnswers,
  notApplicable,
  validAnswer,
} from './question-answers.service.js';
import { applicability } from './question-applicability.service.js';
import { inspectRepository } from './repository-inspection.service.js';

function namingStyle(value: unknown): string | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return;
  const naming = value as Record<string, unknown>;
  if (naming.shape === 'typed') return 'typed';
  if (naming.shape !== 'plain') return;
  const styles: Record<string, string> = {
    camel: 'camelCase',
    snake: 'snake_case',
    kebab: 'kebab-case',
    pascal: 'PascalCase',
  };
  return styles[
    String(naming.identifierCase === 'any' ? naming.generatedIdentifierCase : naming.identifierCase)
  ];
}

export function getQuestions(options: QuestionsOptions): QuestionsResult {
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
  const expanded = expandAnswers(options.answers ?? {});
  const suppliedConfiguration = expanded.configuration;
  const selectedConfiguration = mergeConfigurationOverrides(
    configuration.config,
    suppliedConfiguration,
  );
  if (configuration.kind !== 'absent') {
    expanded.configuration = selectedConfiguration;
  }
  const saved: Record<string, unknown> = {};
  const alignment = inspection.manifest?.alignment as
    { confirmed?: boolean; instruction?: string } | undefined;
  if (alignment?.confirmed === true && alignment.instruction?.trim())
    Object.assign(saved, inspection.manifest?.decisions ?? {});
  for (const decision of configuration.decisions)
    if (
      decision.status === 'accepted' &&
      (decision.scope === 'repository' || decision.scope === options.scope)
    )
      saved[decision.id] = decision.value;
  const supplied = { ...saved, ...expanded.answers };
  const customization = answerValue(supplied['documentation.taxonomy.customization']);
  const augmented =
    answerValue(supplied['documentation.taxonomy']) === 'augmented' && customization !== undefined
      ? mergeConfigurationOverrides(
          augmentDocumentationTaxonomy(configuration.config, customization),
          suppliedConfiguration,
        )
      : selectedConfiguration;
  const resolved: Record<string, unknown> = {};
  const unanswered: Question[] = [];
  for (const definition of Object.values(configuration.definitions.questions ?? {})) {
    if (
      definition.questionStage === 'artifact' ||
      (definition.questionStage === undefined &&
        typeof definition.fact === 'string' &&
        Array.isArray(definition.requiredFor))
    )
      continue;
    const question = definition as unknown as Question;
    if (!applicability(question, inspection, { ...supplied, ...resolved }, options.track)) continue;
    const answer = supplied[question.id];
    if (notApplicable(answer)) {
      const record = answer as AnswerRecord;
      const justified = Boolean(record.source || record.evidence?.length || record.reason);
      if (
        (record.status === 'deferred' && question.required !== false) ||
        (record.status === 'not-applicable' &&
          (!question.applicability || !justified) &&
          question.required !== false)
      )
        unanswered.push(question);
      else resolved[question.id] = answer;
      continue;
    }
    const record = answer && typeof answer === 'object' ? (answer as AnswerRecord) : undefined;
    if (
      record &&
      ['proposed-from-observation', 'unanswered', 'conflict'].includes(String(record.status))
    ) {
      unanswered.push(question);
      continue;
    }
    const namingFields: Record<string, string> = {
      'documentation.naming.style': 'documentation.naming',
      'documentation.naming.identifierCase': 'documentation.naming.identifierCase',
      'documentation.naming.generatedIdentifierCase':
        'documentation.naming.generatedIdentifierCase',
      'source.naming.identifierCase': 'source.naming.identifierCase',
    };
    const field = question.id.startsWith('configuration.')
      ? question.id.slice('configuration.'.length)
      : namingFields[question.id];
    const explicitField = field
      ? ownConfigurationValue(suppliedConfiguration, field)
      : { present: false };
    const configuredField =
      field && (configuration.kind !== 'absent' || explicitField.present)
        ? ownConfigurationValue(selectedConfiguration, field)
        : { present: false };
    const styleQuestion = question.id === 'documentation.naming.style';
    const explicitValue = styleQuestion
      ? namingStyle({
          ...selectedConfiguration.documentation?.naming,
          ...(explicitField.present ? (explicitField.value as object) : {}),
        })
      : explicitField.present
        ? explicitField.value
        : undefined;
    const configuredValue = styleQuestion
      ? namingStyle(configuredField.present ? configuredField.value : undefined)
      : configuredField.present
        ? configuredField.value
        : undefined;
    const explicitAnswer = expanded.answers?.[question.id];
    if (
      explicitField.present &&
      explicitAnswer !== undefined &&
      !isDeepStrictEqual(explicitValue, answerValue(explicitAnswer))
    ) {
      unanswered.push({
        ...question,
        required: true,
        prompt:
          `${question.prompt} Conflicting values exist in answers[${question.id}] ` +
          `and configuration.${field}; reconcile them before alignment.`,
      });
      continue;
    }
    // Free-text workflow policy needs a concrete structured commit choice. Do
    // not silently treat a default as an interpretation of arbitrary prose.
    const reviewNeedsCommitChoice =
      question.id === 'configuration.workflow.commits' &&
      typeof answerValue(supplied['workflow.review']) === 'string' &&
      String(answerValue(supplied['workflow.review'])).trim().length > 0 &&
      !explicitField.present &&
      answer === undefined;
    if (reviewNeedsCommitChoice) {
      unanswered.push({
        ...question,
        required: true,
        prompt:
          `${question.prompt} Reconcile this with workflow.review explicitly; ` +
          'useDefaults does not interpret that free-text policy.',
      });
      continue;
    }
    let candidate =
      namingFields[question.id] && explicitAnswer !== undefined
        ? answerValue(explicitAnswer)
        : configuredField.present
          ? configuredValue
          : (answerValue(answer) ?? (expanded.useDefaults ? question.default : undefined));
    const baselineProtection = selectedConfiguration.workflow?.gitProtection as
      { enabled?: boolean } | undefined;
    if (
      question.id === 'configuration.workflow.gitProtection' &&
      candidate === undefined &&
      baselineProtection?.enabled === true
    ) {
      unanswered.push({
        ...question,
        required: true,
        prompt:
          `${question.prompt} This baseline enables guards; select exact ` +
          'protectedBranches or explicitly disable guards before alignment.',
      });
      continue;
    }
    if (
      question.id === 'configuration.workflow.gitProtection' &&
      candidate &&
      typeof candidate === 'object' &&
      !Array.isArray(candidate)
    ) {
      const guards = candidate as { enabled?: boolean; protectedBranches?: string[] };
      if (guards.enabled && !guards.protectedBranches?.length) {
        const explicitBranches =
          explicitField.present &&
          explicitField.value &&
          typeof explicitField.value === 'object' &&
          Object.hasOwn(explicitField.value, 'protectedBranches');
        if (explicitBranches || !inspection.defaultBranch?.branch) {
          unanswered.push({
            ...question,
            required: true,
            prompt:
              `${question.prompt} ` +
              (explicitBranches
                ? 'Enabled protection cannot select an empty branch list; provide exact '
                : 'Default branch is inconclusive; provide exact ') +
              'protectedBranches or explicitly disable local guards.',
          });
          continue;
        }
        candidate = { ...guards, protectedBranches: [inspection.defaultBranch.branch] };
      }
    }
    if (validAnswer(question, candidate)) resolved[question.id] = candidate;
    else unanswered.push(answer === undefined ? question : { ...question, required: true });
  }
  const requireConfiguration = (
    id: string,
    prompt: string,
    value: unknown,
    valid: boolean,
  ): void => {
    if (valid) resolved[id] = value;
    else
      unanswered.push({
        id,
        group: 'configuration',
        prompt,
        type: /\.(?:roots|states)$/.test(id) ? 'list' : 'object',
        required: true,
        answerPath: id,
      });
  };
  const docs = expanded.configuration?.documentation;
  if (resolved['documentation.taxonomy'] === 'augmented') {
    requireConfiguration(
      'documentation.taxonomy.customization',
      'Provide a documentation customization JSON object: list fields add to inherited defaults; ' +
        'object fields override selected settings. Use configuration.documentation for explicit ' +
        'list replacements, and workflow definitions/amendments for artifact templates.',
      customization,
      Boolean(
        customization &&
        typeof customization === 'object' &&
        !Array.isArray(customization) &&
        Object.keys(customization).length,
      ),
    );
  }
  if (resolved['documentation.taxonomy'] === 'mapped') {
    requireConfiguration(
      'configuration.documentation.roots',
      'List the accepted repository-relative documentation roots (internal first, public second when applicable).',
      docs?.roots,
      Boolean(
        Array.isArray(docs?.roots) &&
        docs.roots.length &&
        docs.roots.every((root) => typeof root === 'string' && root.trim()),
      ),
    );
    requireConfiguration(
      'ownership',
      'Map canonical roles to their actual existing documents before using mapped taxonomy.',
      expanded.ownership,
      Boolean(
        expanded.ownership &&
        !Array.isArray(expanded.ownership) &&
        Object.keys(expanded.ownership).length &&
        Object.values(expanded.ownership).every(
          (value) => typeof value === 'string' && value.trim(),
        ),
      ),
    );
  }
  if (resolved['documentation.lifecycle'] === 'mapped-legacy') {
    requireConfiguration(
      'configuration.documentation.states',
      'Provide the explicit accepted lifecycle states for this repository.',
      docs?.states,
      Boolean(
        Array.isArray(docs?.states) &&
        docs.states.length &&
        docs.states.every((state) => typeof state === 'string' && state.trim()),
      ),
    );
    requireConfiguration(
      'lifecycleMappings',
      'Map legacy lifecycle labels explicitly; preserve their approval records and archive meaning.',
      expanded.lifecycleMappings,
      Boolean(expanded.lifecycleMappings && Object.keys(expanded.lifecycleMappings).length),
    );
  }
  if (resolved['tooling.modules'] === 'custom')
    requireConfiguration(
      'configuration.rules',
      'Select enabled rule modules and their explicit options.',
      expanded.configuration?.rules,
      Boolean(expanded.configuration?.rules && Object.keys(expanded.configuration.rules).length),
    );
  if (resolved['tooling.modules'] === 'markdown-and-javascript-typescript') {
    for (const id of [
      'api-client-usage',
      'api-error-codes',
      'frontend-i18n-copy',
      'frontend-error-surfaces',
    ]) {
      const rule = expanded.configuration?.rules?.[id] as Record<string, unknown> | undefined;
      const enabled = rule?.enabled === true;
      const roots = Array.isArray(rule?.roots) && rule.roots.length > 0;
      const valid = Boolean(
        rule &&
        (enabled
          ? roots &&
            (id !== 'api-client-usage' ||
              (typeof rule.apiClientModule === 'string' && rule.apiClientModule.trim()))
          : rule.enabled === false && typeof rule.reason === 'string' && rule.reason.trim()),
      );
      requireConfiguration(
        `configuration.rules.${id}`,
        `Configure ${id}: enabled with explicit source roots` +
          (id === 'api-client-usage' ? ' and the accepted API client module' : '') +
          ', or disabled with a reason when it does not apply.',
        rule,
        valid,
      );
    }
  }
  return {
    schemaVersion: 1,
    questions: unanswered,
    unresolved: unanswered
      .filter((question) => question.required !== false)
      .map((question) => question.id),
    resolved,
    observations: [
      ...inspection.notes,
      'Answers file: docs/internal/dev/configuration.contract.md (answers / useDefaults / alignment). ' +
        'Conditional follow-ups are listed on the options that trigger them.',
    ],
    taxonomy: {
      mode: String(resolved['documentation.taxonomy'] ?? 'unresolved'),
      effective: augmented.documentation ?? {},
      customization: customization ?? null,
    },
  };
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
  const questions = getQuestions(options);
  if (questions.unresolved.length)
    throw new Refused(
      `applicable required decisions remain unresolved: ${questions.unresolved.join(', ')}; ` +
        'gather all answers and alignment before generating files',
    );
  return questions.resolved;
}
