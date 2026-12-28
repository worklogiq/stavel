import path from 'node:path';
import defaultProfile from '../../config/default.profile.json' with { type: 'json' };
import { Refused } from '../filesystem/filesystem.service.js';
import { matchesDocumentKind, splitDocumentStem } from '../naming/document-kinds.service.js';
import { docFiles } from './document-context.service.js';
import type { NamingPolicy, RuleModule } from './policy.types.js';
import { diagnostic, inside } from './shared.service.js';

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
  naming: NamingPolicy = defaultProfile.documentation.naming as NamingPolicy,
  kinds: string[] = defaultKinds,
  inArchive = false,
): string[] {
  if (fixedDocNames.has(filename) || naming.allowedNames?.includes(filename)) return [];
  if (!filename.endsWith('.md')) return ['Documentation filename must end in .md.'];
  const stem = filename.slice(0, -3);
  if (naming.shape === 'plain')
    return validIdentifier(stem, naming.identifierCase)
      ? []
      : [`Identifier must use ${naming.identifierCase ?? 'kebab'} case.`];
  const { identifier, kind } = splitDocumentStem(stem);
  const active = matchesDocumentKind(
    kind,
    [...kinds, ...(naming.legacyKinds ?? [])],
    naming.typePatterns,
  );
  const archiveOnly = matchesDocumentKind(
    kind,
    naming.archiveKinds ?? [],
    naming.archiveTypePatterns,
  );
  if (!active && archiveOnly && !inArchive)
    return [`Document kind ${kind} is allowed only beneath the configured archive root.`];
  if (!active && !(archiveOnly && inArchive))
    return [
      'Expected <identifier>.<registered-doc-kind>.md; document kinds use lowercase type segments.',
    ];
  const valid = naming.identifierPattern
    ? new RegExp(`^(?:${naming.identifierPattern})$`).test(identifier)
    : validIdentifier(identifier, naming.identifierCase);
  return valid ? [] : [`Identifier must use ${naming.identifierCase ?? 'kebab'} case.`];
}

export const namingRule: RuleModule = {
  id: 'doc-naming',
  version: 1,
  applicability: 'Configured Markdown roots',
  check(context, options) {
    const docs = context.config.documentation;
    const archiveRoot = path.resolve(context.root, docs?.archive?.root ?? 'docs/internal/_archive');
    if (!inside(context.root, archiveRoot)) throw new Refused('archive root leaves repository');
    const naming = {
      ...docs?.naming,
      allowedNames: [...(docs?.naming?.allowedNames ?? []), ...(docs?.exceptions ?? [])],
    };
    return docFiles(context, options).flatMap((file) =>
      validateDocumentFilename(
        path.basename(file),
        naming,
        [...(docs?.kinds ?? defaultKinds), ...Object.keys(docs?.metadata?.kindAliases ?? {})],
        inside(archiveRoot, file),
      ).map((message) =>
        diagnostic('doc-naming', path.relative(context.root, file), message, options),
      ),
    );
  },
};
