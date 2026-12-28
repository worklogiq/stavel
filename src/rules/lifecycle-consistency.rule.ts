import { resolveDocumentMetadata } from '../markdown/document-metadata.service.js';
import fs from 'node:fs';
import path from 'node:path';
import type { RuleModule } from './policy.types.js';
import { docFiles } from './document-context.service.js';
import { diagnostic, stringList } from './shared.service.js';

export const lifecycleConsistencyRule: RuleModule = {
  id: 'lifecycle-consistency',
  version: 1,
  applicability: 'Advisory review of governed lifecycle artifacts with explicit metadata kinds',
  check(context, options) {
    const files = docFiles(
      {
        ...context,
        inputs:
          context.changedFiles ??
          context.inputs ??
          stringList(options.roots, context.config.documentation?.roots ?? ['docs']),
      },
      options,
    );
    const kinds = stringList(options.kinds, [
      'execution-plan',
      'execution-slices',
      'execution-prompt',
      'execution-slice',
      'macro-execution',
      'project-phase-status',
      'task',
      'story',
      'verification',
      'experiment',
    ]);
    return files.flatMap((file) => {
      if (!file.endsWith('.md') || /(?:^|[\\/])templates[\\/]/.test(file)) return [];
      const text = fs.readFileSync(file, 'utf8');
      const metadata = resolveDocumentMetadata(
        text,
        path.relative(context.root, file).split(path.sep).join('/'),
        context.config.documentation,
      ).data;
      if (!kinds.includes(String(metadata.kind ?? ''))) return [];
      const state = String(metadata.state ?? '');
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
