import { Refused } from '../filesystem/filesystem.service.js';

/** Document types retain every segment after the first dot; source roles are separate. */
export const documentKindSyntax = /^[a-z0-9-]+(?:\.[a-z0-9-]+)*$/;

export function splitDocumentStem(stem: string): { identifier: string; kind: string } {
  const firstDot = stem.indexOf('.');
  return firstDot < 0
    ? { identifier: stem, kind: '' }
    : { identifier: stem.slice(0, firstDot), kind: stem.slice(firstDot + 1) };
}

export function matchesDocumentKind(
  kind: string,
  kinds: string[],
  patterns: string[] = [],
): boolean {
  return (
    documentKindSyntax.test(kind) &&
    (kinds.includes(kind) || patterns.some((pattern) => new RegExp(`^(?:${pattern})$`).test(kind)))
  );
}

export function validateDocumentNaming(
  naming: Record<string, unknown> | undefined,
  kinds: unknown,
  source: string,
): void {
  if (kinds !== undefined) {
    if (
      !Array.isArray(kinds) ||
      !kinds.length ||
      kinds.some((kind) => typeof kind !== 'string' || !documentKindSyntax.test(kind)) ||
      new Set(kinds).size !== kinds.length
    )
      throw new Refused(`document kinds must be unique lowercase type segments at ${source}`);
  }
  if (!naming) return;
  for (const field of ['typePatterns', 'legacyKinds', 'archiveKinds', 'archiveTypePatterns']) {
    const values = naming[field];
    if (values === undefined) continue;
    if (
      !Array.isArray(values) ||
      values.some((value) => typeof value !== 'string' || !value.trim()) ||
      new Set(values).size !== values.length
    )
      throw new Refused(`document naming ${field} must be unique strings at ${source}`);
    if (field.endsWith('Kinds') && values.some((value) => !documentKindSyntax.test(value)))
      throw new Refused(`document naming ${field} contains an invalid type at ${source}`);
    if (field.endsWith('Patterns'))
      for (const pattern of values) validatePattern(pattern, `${source}.${field}`);
  }
  if (naming.identifierPattern !== undefined) {
    if (typeof naming.identifierPattern !== 'string' || !naming.identifierPattern.trim())
      throw new Refused(`document identifierPattern must be nonempty text at ${source}`);
    validatePattern(naming.identifierPattern, `${source}.identifierPattern`);
  }
}

function validatePattern(pattern: string, source: string): void {
  try {
    new RegExp(`^(?:${pattern})$`);
  } catch {
    throw new Refused(`invalid document naming pattern at ${source}: ${pattern}`);
  }
}
