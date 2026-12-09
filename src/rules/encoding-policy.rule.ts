import fs from 'node:fs';
import path from 'node:path';
import { findMojibakeInText } from './encoding.rule.js';
import type { PolicyDiagnostic, RuleModule } from './policy.types.js';
import { collectFiles, diagnostic, stringList } from './shared.service.js';

export const encodingRule: RuleModule = {
  id: 'encoding',
  version: 1,
  applicability: 'Configured text files; binary files excluded',
  check(context, options) {
    const result: PolicyDiagnostic[] = [];
    const files = collectFiles(
      context.root,
      context.inputs ?? stringList(options.roots, context.config.documentation?.roots ?? ['docs']),
      [...(context.config.ignore ?? []), ...stringList(options.exclude)],
    );
    for (const file of files) {
      if (!/\.(?:md|json|ya?ml|[cm]?[jt]sx?|txt|html|css|sh|ps1)$/.test(file)) continue;
      const bytes = fs.readFileSync(file);
      if (bytes.includes(0)) continue;
      for (const finding of findMojibakeInText(bytes.toString('utf8')))
        result.push({
          ...diagnostic(
            'encoding',
            path.relative(context.root, file),
            `Possible text corruption: ${finding.code}`,
            options,
            finding.line,
          ),
          column: finding.column,
        });
    }
    return result;
  },
};
