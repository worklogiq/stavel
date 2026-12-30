import type { Inspection, Question, Track } from '../framework.types.js';

import { answerValue } from './question-answers.service.js';

export function applicability(
  question: Question,
  inspection: Inspection,
  answers: Record<string, unknown>,
  track: Track = 'existing',
  extraCapabilities: string[] = [],
): boolean {
  const condition = question.applicability;
  if (!condition || condition === 'always' || condition === 'all') return true;
  if (Array.isArray(condition))
    return condition.some((item) =>
      applicability(
        { ...question, applicability: item },
        inspection,
        answers,
        track,
        extraCapabilities,
      ),
    );
  if (typeof condition === 'object') {
    const rule = condition as Record<string, unknown>;
    if (Array.isArray(rule.tracks)) return rule.tracks.includes(track);
    if (typeof rule.answer === 'string') return answerValue(answers[rule.answer]) === rule.equals;
    if (Array.isArray(rule.languages))
      return rule.languages.some((language) => inspection.languages.includes(String(language)));
    if (Array.isArray(rule.paths))
      return rule.paths.some((prefix) =>
        inspection.files.some((file) => file.path.startsWith(String(prefix))),
      );
    if (rule.requires) return Boolean(answerValue(answers[String(rule.requires)]));
    if (typeof rule.capability === 'string') {
      if (extraCapabilities.includes(rule.capability)) return true;
      const patterns: Record<string, RegExp> = {
        api: /(?:^|\/)(?:apis?|routes?|controllers?|openapi)(?:\/|\.)/i,
        persistence: /(?:migration|schema\.prisma|database|postgres|sqlite)/i,
        'human-interface': /\.(?:tsx|jsx|vue|svelte|html)$|(?:^|\/)ui\//i,
        runtime: /\.(?:ts|js|py|java|go|rs|cs)$/i,
        deployment: /(?:dockerfile|terraform|deploy|\.github\/workflows)/i,
        'external-integrations': /(?:integrations?|providers?|adapters?)\//i,
      };
      const pattern = patterns[rule.capability];
      const managed = inspection.manifest?.files as Record<string, unknown> | undefined;
      const templates = inspection.manifest?.repository_templates as
        Record<string, unknown> | undefined;
      const retired = inspection.manifest?.retired_assets as Record<string, unknown> | undefined;
      return pattern
        ? inspection.files.some(
            (file) =>
              ![managed, templates, retired].some((files) =>
                Object.hasOwn(files ?? {}, file.path),
              ) && pattern.test(file.path),
          ) ||
            Object.entries(answers).some(
              ([key, value]) =>
                key.includes('capabilities') &&
                JSON.stringify(answerValue(value)).includes(String(rule.capability)),
            )
        : true;
    }
    return true;
  }
  const text = String(condition).toLowerCase();
  if (text.includes('frontend'))
    return inspection.files.some((file) => /\.(?:tsx|jsx|vue|svelte|html)$/.test(file.path));
  if (text.includes('database') || text.includes('persistence'))
    return inspection.files.some((file) =>
      /(?:migration|schema\.prisma|database|postgres|sqlite)/i.test(file.path),
    );
  if (text.includes('java') && !text.includes('javascript'))
    return inspection.languages.includes('java');
  if (text.includes('python')) return inspection.languages.includes('python');
  if (text.includes('typescript') || text.includes('javascript'))
    return inspection.languages.some((language) => ['javascript', 'typescript'].includes(language));
  return true;
}
