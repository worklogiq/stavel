import { resolveDocumentMetadata } from '../markdown/document-metadata.service.js';
import fs from 'node:fs';
import path from 'node:path';
import { docFiles } from './document-context.service.js';
import { fixedDocNames } from './document-naming.rule.js';
import type { PolicyDiagnostic, RuleModule } from './policy.types.js';
import { diagnostic, posix } from './shared.service.js';

export { metadataAt } from '../markdown/document-metadata.service.js';

export const metadataRule: RuleModule = {
  id: 'doc-metadata',
  version: 1,
  applicability: 'Canonical documents excluding fixed indexes and template placeholders',
  check(context, options) {
    const result: PolicyDiagnostic[] = [];
    const docs = context.config.documentation;
    for (const file of docFiles(context, options)) {
      const name = path.basename(file);
      const relative = posix(path.relative(context.root, file));
      if (fixedDocNames.has(name)) continue;
      const templates = docs?.templateRoots ?? [];
      if (templates.some((root) => relative === root || relative.startsWith(`${root}/`))) continue;
      const parsed = resolveDocumentMetadata(fs.readFileSync(file, 'utf8'), relative, docs);
      for (const issue of parsed.issues)
        result.push(diagnostic('doc-metadata', relative, issue, options));
      for (const field of parsed.localMissing)
        result.push(
          diagnostic('doc-metadata', relative, 'Missing metadata field: ' + field, options),
        );
      if (parsed.acceptanceMissing)
        result.push(
          diagnostic(
            'doc-metadata',
            relative,
            'Accepted authority must reference an actual acceptance record.' +
              (parsed.acceptanceField === 'acceptance'
                ? ''
                : ' Field: ' + parsed.acceptanceField + '.'),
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
