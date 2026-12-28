import { ownConfigurationValue } from '../configuration/configuration-schema.service.js';
import type { ReleaseCatalog } from '../distribution/release-catalog.service.js';
import { hash, includes, list, nonempty } from '../distribution/release-data.service.js';
import type { AnswersDocument } from '../framework.types.js';
import { answerValue, notApplicable } from '../inspection/question-answers.service.js';

type RecordData = Record<string, unknown>;
const record = (value: unknown): value is RecordData =>
  !!value && typeof value === 'object' && !Array.isArray(value);

// Setup is not a release review. Only the catalog may connect a setup question
// to an optional change. Installation version and defaults cannot answer it.
function current(catalog: ReleaseCatalog) {
  return catalog.changes.filter(
    (e) => !e.fromRange && e.action === 'optional' && includes(e.targetRange, catalog.target),
  );
}

function receipt(manifest: RecordData, catalogDigest: string, answered: string[]) {
  const { decisions, alignment } = manifest;
  return {
    schemaVersion: 1,
    scope: 'repository' as const,
    catalogDigest,
    answered,
    setupDigest: hash({ decisions, alignment, catalogDigest, answered }),
  };
}

export function bootstrapReceipt(
  manifest: RecordData,
  catalog: ReleaseCatalog,
  catalogDigest: string,
  input: AnswersDocument,
) {
  const decisions = manifest.decisions as RecordData;
  const questions = new Set(current(catalog).flatMap((entry) => entry.questions ?? []));
  const answered = [...questions].filter((id) => {
    if (!Object.hasOwn(decisions, id) || notApplicable(decisions[id])) return false;
    if (Object.hasOwn(input.answers, id)) {
      const answer = input.answers[id];
      return (
        answerValue(answer) != null &&
        (!record(answer) || !answer.status || answer.status === 'resolved-from-user')
      );
    }
    return (
      id.startsWith('configuration.') &&
      ownConfigurationValue(input.configuration, id.slice('configuration.'.length)).present
    );
  });
  return receipt(manifest, catalogDigest, answered.sort());
}

export function bootstrapCoverage(
  manifest: RecordData | null,
  catalog: ReleaseCatalog,
  catalogDigest: string,
) {
  if (
    !manifest ||
    manifest.track !== 'greenfield' ||
    manifest.framework_version !== catalog.target ||
    !record(manifest.decisions) ||
    manifest.decisions['workflow.mode'] !== 'bootstrap' ||
    !record(manifest.alignment) ||
    manifest.alignment.confirmed !== true ||
    !nonempty(manifest.alignment.instruction) ||
    !record(manifest.bootstrap)
  )
    return;
  const { decisions, bootstrap } = manifest;
  const entries = current(catalog);
  const questions = new Set(entries.flatMap((entry) => entry.questions ?? []));
  const { answered } = bootstrap;
  if (
    !Array.isArray(answered) ||
    !list(answered, questions.size) ||
    !answered.every(
      (id): id is string =>
        typeof id === 'string' &&
        questions.has(id) &&
        Object.hasOwn(decisions, id) &&
        !notApplicable(decisions[id]),
    ) ||
    hash(bootstrap) !== hash(receipt(manifest, catalogDigest, answered))
  )
    return;
  const explicitAnswers = new Set(answered);
  const presented: string[] = [],
    explicit: string[] = [],
    pending: string[] = [];
  for (const e of entries) {
    if (e.questions?.some((q) => Object.hasOwn(decisions, q))) presented.push(e.id);
    if (e.questions?.length && e.questions.every((q) => explicitAnswers.has(q)))
      explicit.push(e.id);
    else pending.push(e.id);
  }
  return { scope: 'repository' as const, catalogDigest, presented, explicit, pending };
}
