import fs from 'node:fs';
import path from 'node:path';
import type { PolicyDiagnostic, RuleModule } from './policy.types.js';
import { diagnostic, inside, stringList } from './shared.service.js';

export const readmeRule: RuleModule = {
  id: 'readme',
  version: 1,
  applicability: 'Configured package README requirements',
  check(context, options) {
    const result: PolicyDiagnostic[] = [];
    for (const item of stringList(options.files, ['README.md'])) {
      const file = path.resolve(context.root, item);
      if (!inside(context.root, file)) {
        result.push(diagnostic('readme', item, 'README target leaves repository.', options));
        continue;
      }
      if (!fs.existsSync(file)) {
        result.push(diagnostic('readme', item, 'README is missing.', options));
        continue;
      }
      const content = fs.readFileSync(file, 'utf8');
      for (const heading of stringList(options.headings, [
        'What is this?',
        'How to run locally',
        'Canonical documentation',
      ])) {
        if (!content.split(/\r?\n/).some((line) => line.trim() === `## ${heading}`))
          result.push(diagnostic('readme', item, `Missing README heading: ${heading}`, options));
      }
    }
    return result;
  },
};
