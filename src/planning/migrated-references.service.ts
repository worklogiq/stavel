import { fileBytes } from '../filesystem/filesystem.service.js';
import { rewriteMarkdownLinks } from '../markdown/markdown.service.js';
import { generateMetadata } from './documents.service.js';
import type { PlanningContext } from './planning.types.js';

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
      const destination = mapping[file.path] ?? file.path;
      let content =
        desired.get(destination)?.toString('utf8') ?? fileBytes(root, file.path)!.toString('utf8');
      const rewritten = rewriteMarkdownLinks(content, file.path, destination, combinedMapping);
      content = mapping[file.path]
        ? generateMetadata(
            rewritten,
            destination,
            normalizedAnswers,
            config.documentation?.states,
            projectOwner,
          )
        : rewritten;
      if (content !== fileBytes(root, file.path)!.toString('utf8') || mapping[file.path]) {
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
