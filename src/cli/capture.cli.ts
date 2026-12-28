import path from 'node:path';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { Refused, jsonText } from '../filesystem/filesystem.service.js';
import { planDefectCapture } from '../idea/defect.service.js';
import type { DefectCaptureOptions } from '../idea/idea.types.js';
import { planIdeaCapture } from '../idea/planning.service.js';
import { applyPlan } from '../migration/migration.service.js';
import { planTaskPromotion } from '../task/promotion.service.js';
import type { CliCommandContext } from './cli.types.js';

export async function runCaptureCommand(context: CliCommandContext): Promise<number> {
  const {
    parsed,
    values,
    flags,
    sourceRoot,
    ask,
    out,
    selectedScope,
    input,
    reportProvenance,
    applyOrPreview,
  } = context;
  const selected = await selectedScope();
  if (!selected) return 2;
  if (parsed.command === 'task' && parsed.subcommand === 'promote') {
    const promotion = input<Omit<Parameters<typeof planTaskPromotion>[0], 'root' | 'sourceRoot'>>();
    if (values.scope && promotion.scope && values.scope !== promotion.scope)
      throw new Refused('promotion scope differs from --scope');
    applyOrPreview(
      planTaskPromotion({
        ...promotion,
        root: selected,
        sourceRoot,
        scope: values.scope ?? promotion.scope,
      }),
    );
    return 0;
  }
  const defect = parsed.command === 'defect';
  if (defect && !values.input)
    throw new Refused('defect requires --input FILE with summary, observed, expected and source');
  if (defect) {
    const allowed = [
      'target',
      'source-root',
      'scope',
      'input',
      'request-id',
      'owner',
      'capability',
      'instruction',
    ];
    if (
      Object.keys(values).some((k) => !allowed.includes(k)) ||
      [...flags].some(
        (k) => !['apply', 'preview', 'dry-run', 'json', 'non-interactive'].includes(k),
      ) ||
      (flags.has('apply') && flags.has('preview'))
    )
      throw new Refused('use the reported summary and select one defect capture operation');
  }
  if (parsed.ideaText !== undefined && values.input)
    throw new Refused('idea text and --input cannot be combined; use one capture source');
  const supplied = values.input ? input<Record<string, unknown>>() : {};
  if (
    !supplied ||
    typeof supplied !== 'object' ||
    Array.isArray(supplied) ||
    Object.keys(supplied).some(
      (key) =>
        ![
          ...(defect
            ? ['summary', 'observed', 'expected', 'details']
            : ['text', 'title', 'outcome', 'acceptance']),
          'source',
          'requestId',
          'capabilityId',
          'ownerId',
          'contextPath',
        ].includes(key),
    )
  )
    throw new Refused(
      defect
        ? 'invalid defect capture fields'
        : 'idea input must contain only text, title, source, requestId, ' +
            'capabilityId, ownerId or contextPath',
    );
  for (const [key, value] of Object.entries(supplied))
    if (
      defect &&
      (key === 'details' || ((key === 'observed' || key === 'expected') && value === null))
        ? false
        : key === 'acceptance'
          ? !Array.isArray(value) || value.some((entry) => typeof entry !== 'string')
          : typeof value !== 'string'
    )
      throw new Refused(`capture ${key} must be text (acceptance must be a text array)`);
  for (const [flag, key] of [
    ['title', 'title'],
    ['capability', 'capabilityId'],
    ['owner', 'ownerId'],
    ['request-id', 'requestId'],
    ['instruction', 'source'],
  ])
    if (values[flag] !== undefined && supplied[key] !== undefined && values[flag] !== supplied[key])
      throw new Refused(`--${flag} conflicts with idea input ${key}`);
  const contextRelative = path.relative(selected, process.cwd());
  const localContext =
    contextRelative === '' ||
    (contextRelative !== '..' &&
      !contextRelative.startsWith(`..${path.sep}`) &&
      !path.isAbsolute(contextRelative))
      ? process.cwd()
      : undefined;
  const ideaDistribution = locateDistribution(sourceRoot);
  const resolution = resolveRepositoryConfiguration({
    root: selected,
    packagedBaseline: ideaDistribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(ideaDistribution),
    scope: values.scope,
  });
  const capture = {
    root: selected,
    sourceRoot,
    resolution,
    captureKind: parsed.command as 'idea' | 'task',
    outcome: supplied.outcome as string | undefined,
    acceptance: supplied.acceptance as string[] | undefined,
    text: parsed.ideaText ?? (supplied.text as string | undefined),
    title: values.title ?? (supplied.title as string | undefined),
    source: values.instruction ?? (supplied.source as string | undefined),
    requestId: values['request-id'] ?? (supplied.requestId as string | undefined),
    capabilityId: values.capability ?? (supplied.capabilityId as string | undefined),
    ownerId: values.owner ?? (supplied.ownerId as string | undefined),
    contextPath: (supplied.contextPath as string | undefined) ?? localContext,
  };
  const preview = () => {
    if (!defect) return planIdeaCapture(capture);
    const { summary, observed, expected, details } = supplied;
    if (
      typeof summary !== 'string' ||
      !summary.trim() ||
      !capture.source?.trim() ||
      (observed !== null && typeof observed !== 'string') ||
      (expected !== null && typeof expected !== 'string')
    )
      throw new Refused(
        'supply summary, source, observed and expected. Use null for unknown behavior.',
      );
    return planDefectCapture({
      root: capture.root,
      sourceRoot,
      resolution,
      summary,
      observed,
      expected,
      details: details as DefectCaptureOptions['details'],
      source: capture.source,
      requestId: capture.requestId,
      ownerId: capture.ownerId,
      capabilityId: capture.capabilityId,
      contextPath: capture.contextPath,
    });
  };
  let result = preview();
  let attempts = 0;
  while (result.state === 'input-required' && ask && result.questions.length) {
    if (++attempts > 8)
      throw new Refused('idea questions did not converge; select a valid owner and capture text');
    const question = result.questions[0];
    const reply = await ask(
      question.prompt + (question.options ? `\nOptions: ${JSON.stringify(question.options)}` : ''),
    );
    if (/capability/i.test(question.id)) capture.capabilityId = reply.trim();
    else if (/owner/i.test(question.id)) capture.ownerId = reply.trim();
    else if (/text/i.test(question.id)) capture.text = reply;
    else {
      out(jsonText(result));
      return 2;
    }
    result = preview();
  }
  if (result.state === 'input-required' || result.state === 'setup-needed') {
    out(jsonText(result));
    return 2;
  }
  if (!result.plan) {
    out(jsonText(result));
    return 0;
  }
  const plan = reportProvenance(result.plan);
  if (flags.has('preview') || flags.has('dry-run')) {
    out(
      jsonText({
        ...result,
        plan,
        ...(flags.has('dry-run') ? { preflight: applyPlan(plan, { dryRun: true }) } : {}),
      }),
    );
    return 0;
  }
  const effect = applyPlan(plan);
  const { plan: ignoredPlan, ...summary } = result;
  out(jsonText({ ...summary, state: 'captured', result: effect }));
  return 0;
}
