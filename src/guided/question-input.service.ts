import { Refused } from '../filesystem/filesystem.service.js';
import type { Question } from '../framework.types.js';

export function parseAnswer(question: Question, text: string): unknown {
  if (question.type === 'boolean') {
    if (!/^(true|false|yes|no)$/i.test(text))
      throw new Refused(`${question.id}: answer yes/no or true/false`);
    return /^(true|yes)$/i.test(text);
  }
  if (['object', 'list', 'array', 'multi-choice'].includes(String(question.type))) {
    try {
      return JSON.parse(text);
    } catch {
      if (question.type !== 'object')
        return text
          .split(',')
          .map((value) => value.trim())
          .filter(Boolean);
      throw new Refused(`${question.id}: expected JSON object`);
    }
  }
  return text;
}

export function questionPrompt(question: Question): string {
  const options = question.options
    ? '\nOptions: ' +
      `${question.options.map((item) => (typeof item === 'string' ? item : (item.value ?? item.id))).join(', ')}`
    : '';
  const followUps = question.followUps
    ? `\nConditional follow-ups: ${JSON.stringify(question.followUps)}`
    : '';
  return `${question.prompt}${options}${followUps}\n${question.id}: `;
}
