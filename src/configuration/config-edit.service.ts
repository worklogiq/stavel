import { planDigest } from '../planning/plan-digest.service.js';
import { isDeepStrictEqual as same } from 'node:util';
import { digest, jsonText, Refused, fileHash } from '../filesystem/filesystem.service.js';
import { discoverChanges } from '../distribution/release.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { inspectRepository } from '../inspection/repository-inspection.service.js';
import { resolveEngineeringContext } from '../inspection/engineering-context.service.js';
import { answerValue, validAnswer } from '../inspection/question-answers.service.js';
import { previewPhilosophies } from '../philosophies/concept-resolution.service.js';
import { passage } from '../philosophies/concept-sources.service.js';
import { validateAnswers } from '../planning/answers.schema.js';
import type { AnswersDocument, Question, Track } from '../framework.types.js';
import type { ConfigurationDecision } from './configuration.types.js';
import { plain } from '../work/work.schema.js';
import { packagedConfigurationDefinitions } from './configuration-definitions.service.js';
import { contextDecisions } from './context-decisions.service.js';
import { configurationFiles, policyChanges } from './config-edit-files.service.js';
import { resolveRepositoryConfiguration } from './repository-configuration.service.js';
import { selectPreset, presetStatus, type PresetSelection } from './preset.service.js';

export interface ConfigurationSelection {
  root: string;
  sourceRoot?: string;
  scope?: string;
  intentRef?: string;
  track?: Track;
}
export interface ConfigurationEdit extends ConfigurationSelection, PresetSelection {
  answers: AnswersDocument;
  decisionsV2?: boolean;
  kind?: 'deterministic' | 'agent-assisted';
  source?: string;
}
const hash = (value: unknown) => digest(jsonText(value));
const metadata = [
  'id',
  'scope',
  'status',
  'source',
  'value',
  'origin',
  'questionVersion',
  'questionDigest',
  'sourceSha256',
  'declared',
];

function selection({ root, sourceRoot, scope, intentRef, track }: ConfigurationSelection) {
  return { root, sourceRoot, scope, intentRef, track };
}

function current(options: ConfigurationSelection) {
  const selected = selection(options);
  const context = resolveEngineeringContext({ ...selected, limit: 100 });
  const scope = context.scope;
  const inspection = inspectRepository({ ...selected, scope });
  const distribution = locateDistribution(selected.sourceRoot);
  const root = inspection.root;
  const inspect = (preview?: Map<string, Buffer>) => {
    const configuration = preview
      ? resolveRepositoryConfiguration({
          root,
          scope,
          packagedBaseline: distribution.config,
          packagedDefinitions: packagedConfigurationDefinitions(distribution),
          preview,
        })
      : inspection.configuration;
    const guidance = previewPhilosophies(
      { root, scope, sourceRoot: selected.sourceRoot, intentRef: selected.intentRef },
      preview,
    );
    const policy = configuration.config.workflow?.context;
    const result = contextDecisions(
      { ...inspection, configuration },
      scope,
      guidance.surfaces,
      distribution.root,
      policy?.use === 'checks-only',
      selected.track,
    );
    const questions = result.questions.map((q) => {
      const definition = configuration.definitions.questions?.[q.id];
      return {
        ...q,
        type: definition?.type,
        prompt: definition?.prompt,
        options: definition?.options,
      };
    });
    return {
      configuration,
      guidance,
      assessment: {
        ...result,
        questions,
        alignment: result.unresolved.length
          ? 'incomplete'
          : result.unknown.length
            ? 'unknown'
            : 'complete',
        unresolvedSources: guidance.unresolvedSources,
        conflicts: guidance.conflicts,
        governing: { state: guidance.governing.state, revision: guidance.governing.revision },
        preset: presetStatus(root, policy, scope),
      },
    };
  };
  return { root, inspection, context, scope, inspect, distribution, ...inspect() };
}

export function configurationStatus(options: ConfigurationSelection) {
  const { scope, context, configuration, assessment } = current(options);
  const changes = discoverChanges({
    root: options.root,
    sourceRoot: options.sourceRoot,
    scope,
    intentRef: options.intentRef,
  });
  return {
    schemaVersion: 1,
    scope,
    changes,
    inputsDigest: context.inputsDigest,
    intentRef: context.intentRef,
    baseline: configuration.baseline,
    decisionSchema: configuration.decisionSchema,
    coverage: context.inspectionCoverage,
    ...assessment,
    nextAction:
      assessment.alignment === 'complete'
        ? context.nextAction
        : 'Review unresolved or unsupported choices with config edit',
  };
}

function prepare(options: ConfigurationEdit) {
  const { answers } = options;
  if (
    !plain(options) ||
    Object.keys(options).some(
      (key) =>
        ![
          'root',
          'scope',
          'intentRef',
          'track',
          'sourceRoot',
          'answers',
          'decisionsV2',
          'profile',
          'worklogiqDefaults',
          'kind',
          'source',
        ].includes(key),
    )
  )
    throw new Refused('Unknown configuration edit input');
  validateAnswers(answers);
  if (
    Object.keys(answers).some(
      (k) => !['answers', 'alignment', 'configuration', 'useDefaults'].includes(k),
    ) ||
    answers.useDefaults
  )
    throw new Refused(
      'Edit only named choices. Use guided init for defaults, mappings and adoption',
    );
  if (
    (options.decisionsV2 !== undefined && typeof options.decisionsV2 !== 'boolean') ||
    (options.worklogiqDefaults !== undefined && typeof options.worklogiqDefaults !== 'boolean')
  )
    throw new Refused('Invalid schema or preset selection');
  const {
    root,
    inspection,
    context,
    scope,
    inspect,
    configuration: before,
    assessment,
    distribution,
  } = current(options);
  const source = answers.alignment?.instruction;
  const aligned =
    answers.alignment?.confirmed === true && typeof source === 'string' && !!source.trim();
  const preset = selectPreset(root, options);
  const fields = policyChanges(answers, before, scope, preset?.pending);
  const decisions = structuredClone(before.decisions);
  const prospective = inspect(configurationFiles(before, fields, decisions));
  const sourceFiles: Record<string, string> = {};
  for (const [id, raw] of Object.entries(answers.answers)) {
    const q = prospective.assessment.questions.find((v) => v.id === id);
    const definition = prospective.configuration.definitions.questions?.[id] as unknown as Question;
    const record = plain(raw) && 'value' in raw ? raw : undefined;
    const value = answerValue(raw);
    if (
      record &&
      Object.keys(record).some(
        (key) => !['value', 'status', 'source', 'sourceSha256'].includes(key),
      )
    )
      throw new Refused('Unsupported supplied answer metadata: ' + id);
    if (
      !q ||
      !definition ||
      !validAnswer(definition, value) ||
      (record?.status !== undefined &&
        !['resolved-from-user', 'accepted', 'resolved-from-repository'].some(
          (s) => s === record.status,
        ))
    )
      throw new Refused('Unknown or invalid scoped answer: ' + id);
    const origin = record?.source ?? (aligned ? source : 'pending-alignment');
    if (typeof origin !== 'string' || !origin.trim())
      throw new Refused('Missing decision source for ' + id);
    const decision: ConfigurationDecision = {
      id,
      scope,
      value,
      source: origin,
      status: 'accepted',
      origin: 'explicit-answer',
      questionVersion: q.version,
      questionDigest: q.questionDigest,
    };
    if (/\.md(?:#.*)?$/i.test(origin) && !origin.includes(':')) {
      const evidence = passage(root, origin);
      decision.sourceSha256 = evidence.revision;
      sourceFiles[evidence.path] = evidence.revision;
    }
    if (record?.sourceSha256 !== undefined && record.sourceSha256 !== decision.sourceSha256)
      throw new Refused('Changed decision evidence: ' + id);
    const index = decisions.findIndex((d) => d.id === id && d.scope === scope);
    if (index === -1) decisions.push(decision);
    else {
      const previous = decisions[index];
      if (same(decision, previous)) continue;
      if (Object.keys(previous).some((k) => !metadata.includes(k)))
        throw new Refused('Unsupported prior decision metadata: ' + id);
      decisions[index] = decision;
    }
  }
  const files = configurationFiles(before, fields, decisions, options.decisionsV2);
  const { assessment: after, configuration: candidate, guidance } = inspect(files);
  const active = before.config.workflow?.context;
  if (
    (active?.mode === 'enforce' &&
      (candidate.config.workflow?.context?.mode !== 'enforce' ||
        candidate.config.workflow.context.use !== active.use)) ||
    (before.config.philosophies?.concepts?.mode === 'enforce' &&
      candidate.config.philosophies?.concepts?.mode !== 'enforce')
  )
    throw new Refused('Cannot weaken existing enforced policy through a configuration edit');
  if (fields.philosophies && ['conflicting', 'unavailable'].includes(after.governing.state))
    throw new Refused('Resolve governing source or authority conflicts before saving');
  for (const id of Object.keys(answers.answers)) {
    const q = after.questions.find((v) => v.id === id);
    if (
      !q ||
      q.applicable === false ||
      q.evidence === 'contradicted' ||
      q.validity === 'invalid' ||
      (q.applicable === true && !q.required && q.evidence !== 'supported')
    )
      throw new Refused('Inactive or contradictory choice: ' + id);
  }
  const decline = answers.configuration?.workflow?.stories !== undefined;
  const unresolved = [
    ...new Set([
      ...(decline ? [] : [...after.unresolved, ...after.unknown]),
      ...(!aligned ? ['alignment'] : []),
    ]),
  ];
  const report = {
    scope,
    root,
    before: assessment,
    after,
    preset,
    unresolved,
    inputsDigest: context.inputsDigest,
    baseline: before.baseline,
    beforePolicy: before.config,
    afterPolicy: candidate.config,
    beforeDecisions: before.decisions,
    afterDecisions: decisions,
    recovery: 'Use migrate rollback with the resulting journal before any intervening edits',
  };
  if (unresolved.length) return { report: { ...report, state: 'input-required' as const } };
  const inputs = {
    ...Object.fromEntries(inspection.files.map((f) => [f.path, f.hash])),
    ...before.inputs,
    ...sourceFiles,
  };
  for (const path of files.keys()) if (!Object.hasOwn(inputs, path)) inputs[path] = null;
  for (const [name, expected] of Object.entries(inputs))
    if (fileHash(root, name) !== expected)
      throw new Refused('Configuration inventory changed during preview: ' + name);
  const plan = mutationPlan({
    root,
    alignment: answers.alignment,
    inputs,
    version: distribution.version,
    profileVersion: before.baseline.id + '@' + before.baseline.version,
    kind: options.kind,
    source: options.source,
    changes: [...files].map(([path, content]) => ({
      path,
      content,
      reason: 'Apply scoped configuration selection',
    })),
  });
  // Link an actual governing edit to its selected adoption event. This is provenance,
  // never permission to apply the edit. Unrelated configuration needs no history.
  if (
    before.reviewRef &&
    after.governing.state === 'effective' &&
    !same(assessment.governing, after.governing) &&
    answers.configuration?.philosophies?.concepts?.bindings?.some(
      (b) => b.role === 'governing' && b.scope === scope,
    )
  ) {
    const result = discoverChanges({
      root,
      scope,
      sourceRoot: options.sourceRoot,
      intentRef: options.intentRef,
      operation: 'explain',
      id: 'philosophy.governing',
    });
    const row = result.items[0];
    if (
      result.coverage === 'complete' &&
      row &&
      'tips' in row &&
      row.settled &&
      row.decision === 'adopt' &&
      row.reviewedOption === 'bind' &&
      result.historyDigest
    ) {
      plan.inputs[before.reviewRef] = result.historyDigest;
      plan.decisions.adoptionEvent = row.tips[0];
      plan.id = planDigest(plan);
    }
  }
  const effects = plan.operations.map(({ path, beforeHash, afterHash, kind }) => ({
    path,
    beforeHash,
    afterHash,
    kind,
  }));
  const { createdAt: _time, id: _id, ...bound } = plan;
  const review = hash({
    options: selection(options),
    answers,
    bound,
    report,
    guidance: guidance.inputsDigest,
  });
  applyPlan(plan, { dryRun: true });
  return {
    report: {
      ...report,
      state: 'preview' as const,
      digest: review,
      effects,
      execution: plan.execution,
    },
    plan,
  };
}

export function previewConfigurationEdit(options: ConfigurationEdit) {
  return prepare(options).report;
}
export function applyConfigurationEdit(
  options: ConfigurationEdit,
  approved: string,
  test?: { failAfterOperations?: number },
) {
  const { report, plan } = prepare(options);
  if (report.state !== 'preview' || !plan || report.digest !== approved)
    throw new Refused('Review and approve the exact current configuration preview');
  const applied = applyPlan(plan, { failAfterOperations: test?.failAfterOperations });
  const status = configurationStatus(options);
  return { state: 'applied', ...applied, status };
}
