import { Refused } from '../filesystem/filesystem.service.js';
import type { AnswerRecord, AnswersDocument, Question } from '../framework.types.js';

export function answerValue(answer: unknown): unknown {
  if (answer && typeof answer === 'object' && !Array.isArray(answer) && 'value' in answer)
    return (answer as AnswerRecord).value;
  return answer;
}

export function notApplicable(answer: unknown): boolean {
  return Boolean(
    answer &&
    typeof answer === 'object' &&
    ['not-applicable', 'deferred'].includes(String((answer as AnswerRecord).status)),
  );
}

export function validAnswer(question: Question, value: unknown): boolean {
  if (value === undefined || value === null || value === '') return false;
  if (typeof value === 'string' && !value.trim()) return false;
  if (question.type === 'choice') {
    if (typeof value !== 'string') return false;
  } else if (question.type === 'list' && typeof value === 'string') {
    if (!value.split(',').every((item) => item.trim())) return false;
  } else if (question.type === 'multi-choice' || question.type === 'list') {
    if (
      !Array.isArray(value) ||
      !value.length ||
      value.some((item) => typeof item !== 'string' || !item.trim())
    )
      return false;
  } else if (question.type === 'text' && typeof value !== 'string') return false;
  else if (
    question.type === 'object' &&
    (!value || typeof value !== 'object' || Array.isArray(value))
  )
    return false;
  if (question.options?.length) {
    const allowed = question.options.map((option) =>
      typeof option === 'string' ? option : (option.value ?? option.id ?? option.label),
    );
    return Array.isArray(value)
      ? question.type === 'multi-choice' &&
          value.length > 0 &&
          value.every((item) => allowed.includes(String(item)))
      : typeof value === 'string' && allowed.includes(value);
  }
  if (question.type === 'boolean') return typeof value === 'boolean';
  return true;
}

export function expandAnswers(document: Partial<AnswersDocument>): Partial<AnswersDocument> {
  const expanded = structuredClone(document);
  expanded.answers ??= {};
  for (const [id, record] of Object.entries(expanded.answers)) {
    const value = answerValue(record);
    if (id === 'ownership' || id === 'lifecycleMappings')
      (expanded as Record<string, unknown>)[id] ??= value;
    if (!id.startsWith('configuration.')) continue;
    const pieces = id.split('.').slice(1);
    if (
      !pieces.length ||
      pieces.some((piece) => ['__proto__', 'prototype', 'constructor'].includes(piece))
    )
      throw new Refused(`unsafe answer path: ${id}`);
    expanded.configuration ??= { schemaVersion: 1 };
    let cursor = expanded.configuration as Record<string, unknown>;
    for (const piece of pieces.slice(0, -1)) {
      if (!cursor[piece] || typeof cursor[piece] !== 'object' || Array.isArray(cursor[piece]))
        cursor[piece] = {};
      cursor = cursor[piece] as Record<string, unknown>;
    }
    cursor[pieces.at(-1)!] ??= value;
  }
  return expanded;
}
