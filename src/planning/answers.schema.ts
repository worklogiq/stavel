import { Refused, relativeName } from '../filesystem/filesystem.service.js';
import type { AnswersDocument } from '../framework.types.js';

export function validateAnswers(answers: AnswersDocument): void {
  if (!answers || typeof answers !== 'object' || Array.isArray(answers))
    throw new Refused('answers must be a JSON object');
  const allowed = new Set([
    'answers',
    'alignment',
    'useDefaults',
    'configuration',
    'mappings',
    'lifecycleMappings',
    'ownership',
    'history',
    'acceptanceRecords',
    'revisionDates',
  ]);
  const unexpected = Object.keys(answers).filter((key) => !allowed.has(key));
  if (unexpected.length)
    throw new Refused(
      'unsupported answers fields: ' +
        `${unexpected.join(', ')}` +
        '; ownership maps canonical roles; mappings is migration-only',
    );
  if (!answers.answers || typeof answers.answers !== 'object' || Array.isArray(answers.answers))
    throw new Refused('answers.answers must be a decision-ID mapping');
  if (answers.useDefaults !== undefined && typeof answers.useDefaults !== 'boolean')
    throw new Refused('useDefaults must be a boolean');
  if (answers.configuration !== undefined) {
    if (
      !answers.configuration ||
      typeof answers.configuration !== 'object' ||
      Array.isArray(answers.configuration) ||
      (answers.configuration.schemaVersion !== undefined &&
        answers.configuration.schemaVersion !== 1)
    )
      throw new Refused('configuration must be a version-1 profile object');
    for (const key of ['roots', 'states'] as const) {
      const values = answers.configuration.documentation?.[key];
      if (
        values !== undefined &&
        (!Array.isArray(values) ||
          !values.length ||
          values.some((value) => typeof value !== 'string' || !value.trim()))
      )
        throw new Refused(`configuration.documentation.${key} must be a nonempty string array`);
      if (key === 'roots') for (const value of values ?? []) relativeName(value);
    }
  }
  for (const key of [
    'mappings',
    'lifecycleMappings',
    'ownership',
    'acceptanceRecords',
    'revisionDates',
  ] as const) {
    const record = answers[key];
    if (
      record !== undefined &&
      (!record ||
        typeof record !== 'object' ||
        Array.isArray(record) ||
        Object.values(record).some((value) => typeof value !== 'string' || !value.trim()))
    )
      throw new Refused(`${key} must be an object mapping names to nonempty strings`);
  }
  for (const [path, date] of Object.entries(answers.revisionDates ?? {})) {
    relativeName(path);
    if (!validRevisionDate(date)) throw new Refused('Invalid revisionDates entry for ' + path);
  }
}

export function validRevisionDate(date: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date
  );
}

export function decisionValue(value: unknown): unknown {
  return value && typeof value === 'object' && !Array.isArray(value) && 'value' in value
    ? (
        value as {
          value: unknown;
        }
      ).value
    : value;
}
