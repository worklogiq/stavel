import path from 'node:path';
import defaultProfile from '../../config/default.profile.json' with { type: 'json' };
import { docFiles } from './document-context.service.js';
import type { NamingPolicy, RuleModule } from './policy.types.js';
import { diagnostic } from './shared.service.js';

export const defaultKinds = defaultProfile.documentation.kinds;

export const fixedDocNames = new Set(['README.md', 'index.md']);

export function validIdentifier(
  identifier: string,
  casing: NamingPolicy['identifierCase'] = 'kebab',
): boolean {
  const patterns = {
    camel: /^[a-z][A-Za-z0-9]*$/,
    snake: /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/,
    kebab: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    pascal: /^[A-Z][A-Za-z0-9]*$/,
    any: /^[A-Za-z0-9][A-Za-z0-9_-]*$/,
  };
  return patterns[casing].test(identifier);
}

export function validateDocumentFilename(
  filename: string,
  naming: NamingPolicy = {},
  kinds: string[] = defaultKinds,
): string[] {
  if (fixedDocNames.has(filename) || naming.allowedNames?.includes(filename)) return [];
  if (!filename.endsWith('.md')) return ['Documentation filename must end in .md.'];
  const stem = filename.slice(0, -3);
  if (naming.shape === 'plain')
    return validIdentifier(stem, naming.identifierCase)
      ? []
      : [`Identifier must use ${naming.identifierCase ?? 'kebab'} case.`];
  const firstDot = stem.indexOf('.');
  if (
    firstDot > 0 &&
    naming.typePatterns?.some((pattern) =>
      new RegExp(`^(?:${pattern})$`).test(stem.slice(firstDot + 1)),
    )
  ) {
    return validIdentifier(stem.slice(0, firstDot), naming.identifierCase)
      ? []
      : [`Identifier must use ${naming.identifierCase ?? 'kebab'} case.`];
  }
  const allowed = [...kinds, ...(naming.legacyKinds ?? [])].sort((a, b) => b.length - a.length);
  const kind = allowed.find((value) => stem.endsWith(`.${value}`));
  if (!kind) {
    return ['Expected <identifier>.<registered-doc-kind>.md; document kinds use kebab-case.'];
  }
  const identifier = stem.slice(0, -kind.length - 1);
  return validIdentifier(identifier, naming.identifierCase)
    ? []
    : [`Identifier must use ${naming.identifierCase ?? 'kebab'} case.`];
}

export const namingRule: RuleModule = {
  id: 'doc-naming',
  version: 1,
  applicability: 'Configured Markdown roots',
  check(context, options) {
    const docs = context.config.documentation;
    return docFiles(context).flatMap((file) =>
      validateDocumentFilename(path.basename(file), docs?.naming, docs?.kinds).map((message) =>
        diagnostic('doc-naming', path.relative(context.root, file), message, options),
      ),
    );
  },
};
