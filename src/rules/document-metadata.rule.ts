import { parseMetadata } from '@worklogiq/mdcomposer';
import fs from 'node:fs';
import path from 'node:path';
import { docFiles } from './document-context.service.js';
import { fixedDocNames } from './document-naming.rule.js';
import type { PolicyDiagnostic, RuleModule } from './policy.types.js';
import { diagnostic, posix } from './shared.service.js';

export function metadataAt(object: Record<string, unknown>, key: string): unknown {
  return key
    .split('.')
    .reduce<unknown>(
      (value, part) =>
        value && typeof value === 'object' ? (value as Record<string, unknown>)[part] : undefined,
      object,
    );
}

export const metadataRule: RuleModule = {
  id: 'doc-metadata',
  version: 1,
  applicability: 'Canonical documents excluding fixed indexes and template placeholders',
  check(context, options) {
    const result: PolicyDiagnostic[] = [];
    const docs = context.config.documentation;
    const required = docs?.metadata?.requiredFields ??
      docs?.metadata?.required ?? ['title', 'kind', 'state', 'audience', 'owner', 'updated'];
    const acceptanceField = docs?.metadata?.acceptedRequires ?? 'acceptance';
    if (typeof acceptanceField !== 'string' || !acceptanceField.trim())
      throw new Error(
        'documentation.metadata.acceptedRequires must name a nonempty authority field',
      );
    for (const file of docFiles(context, options)) {
      const name = path.basename(file);
      const relative = posix(path.relative(context.root, file));
      if (fixedDocNames.has(name)) continue;
      const templates = docs?.templateRoots ?? [];
      if (templates.some((root) => relative === root || relative.startsWith(`${root}/`))) continue;
      const parsed = parseMetadata(fs.readFileSync(file, 'utf8'));
      for (const issue of parsed.issues)
        result.push(diagnostic('doc-metadata', relative, issue, options));
      for (const field of required) {
        const value = metadataAt(parsed.data, field);
        if (value === undefined || value === null || value === '')
          result.push(
            diagnostic('doc-metadata', relative, `Missing metadata field: ${field}`, options),
          );
      }
      if (
        parsed.data.state === 'accepted' &&
        (typeof metadataAt(parsed.data, acceptanceField) !== 'string' ||
          !String(metadataAt(parsed.data, acceptanceField)).trim())
      )
        result.push(
          diagnostic(
            'doc-metadata',
            relative,
            'Accepted authority must reference an actual acceptance record.' +
              (acceptanceField === 'acceptance' ? '' : ` Field: ${acceptanceField}.`),
            options,
          ),
        );
      if (
        parsed.data.updated &&
        !/^\d{4}-\d{2}-\d{2}$/.test(String(parsed.data.updated)) &&
        !relative.includes('/templates/')
      )
        result.push(diagnostic('doc-metadata', relative, 'updated must use YYYY-MM-DD.', options));
    }
    return result;
  },
};
