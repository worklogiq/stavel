import { parseMetadata } from '@worklogiq/mdcomposer';
import fs from 'node:fs';
import path from 'node:path';
import type { RuleModule } from './policy.types.js';
import { collectFiles, diagnostic, stringList } from './shared.service.js';

export const lifecycleConsistencyRule: RuleModule = {
  id: 'lifecycle-consistency',
  version: 1,
  applicability: 'Opt-in advisory review of document state and visible checklist progress',
  check(context, options) {
    const files = context.changedFiles
      ? collectFiles(
          context.root,
          context.changedFiles.filter((name) => name.endsWith('.md')),
          context.config.ignore,
        )
      : collectFiles(
          context.root,
          stringList(options.roots, context.config.documentation?.roots ?? ['docs']),
          context.config.ignore,
        );
    return files.flatMap((file) => {
      if (!file.endsWith('.md') || /(?:^|[\\/])templates[\\/]/.test(file)) return [];
      const text = fs.readFileSync(file, 'utf8');
      const state = String(parseMetadata(text).data.state ?? '');
      const visible = text.replace(/^\s*(`{3,}|~{3,}).*\r?\n[\s\S]*?^\s*\1\s*$/gm, '');
      const checklist = [...visible.matchAll(/^\s*[-*+]\s+\[([ xX])\]\s+/gm)];
      const checked = checklist.filter((item) => item[1].toLowerCase() === 'x').length;
      const activeFinished =
        state === 'active' && checklist.length > 0 && checked === checklist.length;
      const draftProgress = ['draft', 'planned'].includes(state) && checked > 0;
      if (!activeFinished && !draftProgress) return [];
      const message = activeFinished
        ? 'Active document has all visible checklist items checked; review ' +
          'its actual evidence and lifecycle state.'
        : 'Draft/planned document has checked checklist items; review ' +
          'whether its lifecycle metadata still describes the work.';
      return [
        diagnostic(
          'lifecycle-consistency',
          path.relative(context.root, file),
          `${message} Checklist state alone does not establish completion.`,
          { severity: options.severity ?? 'warning' },
        ),
      ];
    });
  },
};
