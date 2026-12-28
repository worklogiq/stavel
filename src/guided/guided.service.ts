import { selectPreset } from '../configuration/preset.service.js';
import fs from 'node:fs';
import path from 'node:path';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { plannedRepositoryConfiguration } from '../configuration/configuration-serialization.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { Refused, digest, fileHash, jsonText } from '../filesystem/filesystem.service.js';
import type { AnswersDocument } from '../framework.types.js';
import {
  augmentInitializationPlan,
  initializationProduct,
} from '../initialization/initialization.service.js';
import { initializationReadiness } from '../initialization/readiness.service.js';
import { previewInitializationCompletion } from '../initialization/restoration.service.js';
import { installationQuestions as getQuestions } from '../inspection/questions.service.js';
import { inspectRepository } from '../inspection/repository-inspection.service.js';
import { validateAnswers } from '../planning/answers.schema.js';
import { configurationForAnswers } from '../planning/configuration.mapper.js';
import { createPlan } from '../planning/planning.service.js';
import {
  clearDecisionSession,
  readDecisionSession,
  saveDecisionSession,
  sessionFile,
} from './decision-session.service.js';
import type { GuidedInitOptions, GuidedInitResult } from './guided.types.js';
import { parseAnswer, questionPrompt } from './question-input.service.js';
import { discoverScope } from './scope.service.js';

export async function prepareGuidedInit(
  options: GuidedInitOptions = {},
): Promise<GuidedInitResult> {
  if (options.mode !== undefined && !['bootstrap', 'adopt', 'migrate'].includes(options.mode))
    throw new Refused('explicit initialization mode must be bootstrap, adopt or migrate');
  if (options.upgradeBaseline && options.mode !== undefined && options.mode !== 'migrate')
    throw new Refused('baseline upgrade requires initialization mode migrate');
  let scope = discoverScope(options);
  if (scope.state === 'ambiguous') {
    if (!options.ask)
      return {
        state: 'input-required',
        scope,
        questions: [
          {
            id: 'scope',
            prompt: 'Select the project boundary.',
            options: scope.candidates.map((candidate) => candidate.path),
          },
        ],
      };
    const chosen = await options.ask(
      'Project scope is ambiguous. Enter one exact path:\n' +
        `${scope.candidates.map((candidate) => candidate.path).join('\n')}\n`,
    );
    if (!scope.candidates.some((candidate) => candidate.path === chosen.trim()))
      throw new Refused(
        'scope answer must select an observed project boundary; use --target for another ' + 'path',
      );
    scope = discoverScope({ target: chosen.trim() });
  }
  const root = scope.root!,
    distribution = locateDistribution(options.sourceRoot);
  const resolved = resolveRepositoryConfiguration({
    root,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
    upgradeBaseline: options.upgradeBaseline,
  });
  const readiness = initializationReadiness({
    root,
    sourceRoot: options.sourceRoot,
    guardBundlePath: options.guardBundlePath,
  });
  const preset = selectPreset(root, options, options.philosophyPack);
  const reconfigure =
    !!preset ||
    options.answers !== undefined ||
    options.name !== undefined ||
    options.track !== undefined ||
    options.mode !== undefined ||
    options.frameworkPath !== undefined ||
    options.configurationHome !== undefined ||
    options.philosophyPack !== undefined ||
    options.upgradeBaseline;
  // Durable selected setup wins over old pre-apply sessions. A session is only
  // authoritative while the installation itself is still incomplete.
  if (!reconfigure && readiness.state === 'ready')
    return {
      state: 'already-initialized',
      root,
      scope,
      questions: [],
      config: readiness.config,
      readiness,
    };
  const completingSetup =
    readiness.gaps.length > 0 && readiness.gaps.every((gap) => gap.repairable);
  if (
    !reconfigure &&
    readiness.state === 'partial' &&
    (readiness.documentsReady || completingSetup)
  ) {
    let alignment = options.alignment;
    if (!alignment?.confirmed && options.ask && completingSetup) {
      const recap = jsonText({ root, gaps: readiness.gaps, policy: readiness.guards?.policy });
      if (
        (
          await options.ask(
            `Review the selected setup gaps:\n${recap}\nType preview to prepare a preserving ` +
              'setup completion plan: ',
          )
        ).trim() === 'preview'
      )
        alignment = {
          confirmed: true,
          instruction: `terminal:accepted-setup-preview:${digest(recap)}`,
        };
    }
    if (alignment?.confirmed && completingSetup) {
      const completion = previewInitializationCompletion({
        readiness,
        alignment,
        sourceRoot: options.sourceRoot,
        guardBundlePath: options.guardBundlePath,
      });
      return {
        state: 'preview',
        root,
        scope,
        questions: [],
        config: readiness.config,
        readiness,
        ...completion,
      };
    }
    return {
      state: 'incomplete',
      root,
      scope,
      questions: readiness.gaps.map((gap) => ({ id: gap.id, prompt: gap.message })),
      config: readiness.config,
      readiness,
    };
  }
  const inspection = inspectRepository({ root, sourceRoot: options.sourceRoot });
  const track =
    options.track ?? readiness.track ?? (inspection.files.length ? 'existing' : 'greenfield');
  const requested = {
    name: options.name ?? null,
    track: options.track ?? null,
    mode: options.mode ?? null,
    frameworkPath: options.frameworkPath ?? null,
    configurationHome: options.configurationHome ?? null,
    upgradeBaseline: Boolean(options.upgradeBaseline),
    philosophyPack: options.philosophyPack ?? null,
    preset,
  };
  const bindingFor = (): string => {
    const source = locateDistribution(options.sourceRoot);
    const inspected = inspectRepository({ root, sourceRoot: options.sourceRoot });
    const selected = resolveRepositoryConfiguration({
      root,
      packagedBaseline: source.config,
      packagedDefinitions: packagedConfigurationDefinitions(source),
      upgradeBaseline: options.upgradeBaseline,
    });
    return digest(
      jsonText({
        root,
        track,
        requested,
        packageVersion: source.version,
        packagedProfile: digest(jsonText(source.config)),
        catalog: digest(jsonText(source.catalog)),
        questions: digest(jsonText(source.questions)),
        changes: fileHash(source.root, 'config/changes.catalog.json'),
        artifacts: fileHash(source.root, 'config/artifacts.catalog.json'),
        baseline: selected.baseline,
        inputs: {
          ...Object.fromEntries(inspected.files.map((file) => [file.path, file.hash])),
          ...selected.inputs,
        },
      }),
    );
  };
  const binding = bindingFor();
  if (options.resetSession && options.persistSession !== false)
    clearDecisionSession(root, options.cache);
  const saved =
    options.answers || options.resetSession
      ? undefined
      : readDecisionSession(root, binding, options.cache);
  if (!reconfigure && readiness.state === 'partial' && !saved)
    return {
      state: 'incomplete',
      root,
      scope,
      questions: readiness.gaps.map((gap) => ({ id: gap.id, prompt: gap.message })),
      config: readiness.config,
      readiness,
    };
  const answers: AnswersDocument = options.answers
    ? structuredClone(options.answers)
    : (saved ?? { answers: {}, alignment: { confirmed: false, instruction: '' } });
  validateAnswers(answers);
  if (
    answers.configuration?.workflow?.context?.pending &&
    (!saved ||
      jsonText(answers.configuration.workflow.context.pending) !== jsonText(preset?.pending))
  )
    throw new Refused('Use a named locked preset to prepare pending policy');
  if (preset?.pending) {
    answers.configuration ??= { schemaVersion: 1 };
    answers.configuration.workflow ??= {};
    answers.configuration.workflow.context = {
      schemaVersion: 1,
      ...answers.configuration.workflow.context,
      pending: preset.pending,
    };
  }
  const persistent = !options.answers && options.persistSession !== false;
  const currentSession = sessionFile(root, options.cache);
  let sessionHash = fs.existsSync(currentSession) ? digest(fs.readFileSync(currentSession)) : null;
  const save = (): void => {
    if (!persistent) return;
    saveDecisionSession(root, binding, answers, options.cache, sessionHash);
    sessionHash = digest(fs.readFileSync(currentSession));
  };
  const answer = (id: string, value: unknown): void => {
    answers.answers[id] = {
      value,
      source: 'terminal:explicit-response',
      status: 'resolved-from-user',
    };
    answers.alignment = { confirmed: false, instruction: '' };
    save();
  };
  if (options.name) {
    const prior = answers.answers['project.name'];
    const value = prior && typeof prior === 'object' && 'value' in prior ? prior.value : prior;
    if (value !== undefined && value !== options.name) {
      if (options.answers)
        throw new Refused('--name conflicts with the supplied project.name answer');
      answers.alignment = { confirmed: false, instruction: '' };
    }
    answers.answers['project.name'] = options.name;
  }
  if (options.mode) {
    const prior = answers.answers['workflow.mode'];
    const value = prior && typeof prior === 'object' && 'value' in prior ? prior.value : prior;
    if (value !== undefined && value !== options.mode) {
      if (options.answers)
        throw new Refused('--mode conflicts with the supplied workflow.mode answer');
      answers.alignment = { confirmed: false, instruction: '' };
    }
    answers.answers['workflow.mode'] = options.mode;
  }
  if (!options.answers && options.ask && answers.useDefaults === undefined) {
    const use = await options.ask(
      'Use the selected repository/profile defaults for unanswered choices? Type yes or ' + 'no: ',
    );
    if (!/^(yes|no)$/i.test(use.trim()))
      throw new Refused('default selection requires an explicit yes or no');
    answers.useDefaults = /^yes$/i.test(use.trim());
    answers.alignment = { confirmed: false, instruction: '' };
    save();
  }
  let questions = getQuestions({
    root,
    track,
    sourceRoot: options.sourceRoot,
    answers,
    upgradeBaseline: options.upgradeBaseline,
  });
  if (options.ask) {
    let iterations = 0;
    while (questions.unresolved.length) {
      if (++iterations > distribution.questions.length + 20)
        throw new Refused('questions did not converge; inspect answers and applicability');
      const question = questions.questions.find((item) => questions.unresolved.includes(item.id))!;
      const reply = await options.ask(questionPrompt(question));
      answer(question.id, parseAnswer(question, reply.trim()));
      questions = getQuestions({
        root,
        track,
        sourceRoot: options.sourceRoot,
        answers,
        upgradeBaseline: options.upgradeBaseline,
      });
    }
  }
  if (questions.unresolved.length)
    return {
      state: 'input-required',
      root,
      scope,
      config: resolved.config,
      questions: questions.questions.filter((question) =>
        questions.unresolved.includes(question.id),
      ),
    };
  const selectedAnswers = (): AnswersDocument => ({
    ...answers,
    answers: { ...questions.resolved, ...answers.answers },
  });
  const persisted = new Map(
    resolved.decisions
      .filter((record) => record.scope === 'repository')
      .map((record) => [record.id, record]),
  );
  const configurationChoices = options.upgradeBaseline
    ? Object.fromEntries(
        Object.entries(questions.resolved).filter(
          ([id]) =>
            Object.hasOwn(answers.answers, id) ||
            (persisted.has(id) && persisted.get(id)!.origin !== 'profile-default'),
        ),
      )
    : questions.resolved;
  let effectiveConfig = configurationForAnswers(
    resolved.config,
    selectedAnswers(),
    configurationChoices,
  );
  let product = initializationProduct({
    root,
    config: effectiveConfig,
    answers: selectedAnswers(),
    sourceRoot: options.sourceRoot,
  });
  let productAttempts = 0;
  while (!product.ready && options.ask && product.questions.length) {
    if (++productAttempts > 20)
      throw new Refused(
        'product questions did not converge; inspect the selected template and facts',
      );
    const question = product.questions[0];
    const id = `product.${question.fact}`;
    const reply = await options.ask(`${question.prompt}\n${id}: `);
    answer(id, reply.trim());
    product = initializationProduct({
      root,
      config: effectiveConfig,
      answers: selectedAnswers(),
      sourceRoot: options.sourceRoot,
    });
  }
  if (!product.ready)
    return {
      state: 'input-required',
      root,
      scope,
      config: effectiveConfig,
      questions: product.questions.length
        ? product.questions.map((question) => ({
            id: `product.${question.fact}`,
            prompt: question.prompt,
          }))
        : [{ id: 'product.ownership', prompt: product.unresolved.join('; ') }],
    };
  if (!answers.alignment?.confirmed && options.ask) {
    const recap = jsonText({
      root,
      track,
      requested,
      decisions: {
        ...questions.resolved,
        ...Object.fromEntries(
          Object.entries(answers.answers).filter(([id]) => id.startsWith('product.')),
        ),
      },
      configuration: effectiveConfig,
      artifacts: product.artifacts.map((artifact) => ({
        id: artifact.id,
        path: artifact.path,
        action: artifact.action,
      })),
    });
    const response = await options.ask(
      `Review these complete selected choices:\n${recap}\nType align to accept this ` +
        'configuration and generate a preview: ',
    );
    if (response.trim() === 'align')
      answers.alignment = {
        confirmed: true,
        instruction: `terminal:accepted-recap:${digest(recap)}`,
      };
    save();
  }
  if (!answers.alignment?.confirmed)
    return {
      state: 'input-required',
      root,
      scope,
      questions: [
        {
          id: 'alignment',
          prompt: 'Review the complete selected choices and record explicit alignment.',
          options: [questions.resolved],
        },
      ],
    };
  const name = options.name ?? String(questions.resolved['project.name'] ?? path.basename(root));
  if (bindingFor() !== binding)
    throw new Refused(
      'repository inputs or selected catalogs changed during questions; review the stale ' +
        'session before restarting',
    );
  const mode = String(questions.resolved['workflow.mode']);
  if (!['bootstrap', 'adopt', 'migrate'].includes(mode))
    throw new Refused('selected initialization mode must be bootstrap, adopt or migrate');
  const basePlan = createPlan({
    root,
    name,
    track,
    mode: mode as 'bootstrap' | 'adopt' | 'migrate',
    answers,
    sourceRoot: options.sourceRoot,
    configurationHome:
      options.configurationHome ?? (resolved.kind === 'absent' ? 'directory' : undefined),
    frameworkPath: options.frameworkPath,
    upgradeBaseline: options.upgradeBaseline,
    philosophyPack: options.philosophyPack,
  });
  effectiveConfig = plannedRepositoryConfiguration(basePlan, effectiveConfig);
  const plan = augmentInitializationPlan(basePlan, {
    config: effectiveConfig,
    answers: selectedAnswers(),
    sourceRoot: options.sourceRoot,
    guardBundlePath: options.guardBundlePath,
    upgradeRuntime: Boolean(options.upgradeBaseline),
  });
  return {
    state: 'preview',
    root,
    scope,
    questions: [],
    plan,
    config: effectiveConfig,
    preset,
    readiness,
    ...(plan.gitGuardActivation ? { guardActivation: plan.gitGuardActivation } : {}),
    ...(persistent ? { session: currentSession } : {}),
  };
}

export { discoverScope } from './scope.service.js';

export {
  applyDecisionSessionReset,
  clearDecisionSession,
  describeDecisionSessionReset,
  preflightDecisionSessionReset,
  readDecisionSession,
  saveDecisionSession,
  sessionDirectory,
  sessionFile,
} from './decision-session.service.js';

export type {
  Ask,
  DecisionSessionReset,
  GuidedInitOptions,
  GuidedInitResult,
  ScopeResult,
} from './guided.types.js';

export { prepareGuidedInit as guidedInit };
