import { documentText } from '../markdown/document-metadata.service.js';
import { fileBytes } from '../filesystem/filesystem.service.js';
import { Refused } from '../filesystem/filesystem.service.js';
import { rewriteMarkdownLinks } from '../markdown/markdown.service.js';
import { generateMetadata } from './documents.service.js';
import type { PlanningContext } from './planning.types.js';
import { rewriteRetiredReferences } from './retired-assets.service.js';

export function planMigratedReferences(context: PlanningContext): void {
  const {
    mode,
    mapping,
    inspection,
    desired,
    root,
    normalizedAnswers,
    config,
    projectOwner,
    reasons,
  } = context;
  if (mode === 'migrate') {
    const combinedMapping = { ...mapping };
    for (const file of inspection.files) {
      if (!file.path.endsWith('.md')) continue;
      if (context.protectedDeliverySources?.has(file.path)) {
        if (mapping[file.path] && mapping[file.path] !== file.path)
          throw new Refused(
            `lean migration cannot relocate pinned historical source without a reviewed proof migration: ${file.path}`,
          );
        continue;
      }
      if (context.retiredAssets?.[file.path] && !context.retiredAssets[file.path].retained)
        continue;
      const destination = mapping[file.path] ?? file.path;
      const source = fileBytes(root, file.path)!;
      const original = source.toString('utf8');
      const staged = desired.get(destination);
      let content = staged ? documentText(staged, destination) : original;
      const rewritten = rewriteRetiredReferences(
        rewriteMarkdownLinks(content, file.path, destination, combinedMapping),
        destination,
        context.retiredAssets ?? {},
      );
      content = mapping[file.path]
        ? generateMetadata(
            rewritten,
            destination,
            normalizedAnswers,
            config.documentation?.states,
            projectOwner,
            config.documentation,
          )
        : rewritten;
      if (content !== original || mapping[file.path]) {
        documentText(source, file.path);
        desired.set(destination, Buffer.from(content));
        reasons.set(
          destination,
          mapping[file.path]
            ? 'taxonomy move and reference/lifecycle transformation'
            : 'update references to moved documents',
        );
      }
    }
  }
}
