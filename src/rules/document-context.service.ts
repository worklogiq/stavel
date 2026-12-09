import type { PolicyConfig, RuleContext, RuleOptions } from './policy.types.js';
import path from 'node:path';
import { collectFiles, matchesAny, posix, stringList } from './shared.service.js';

export function ruleOptions(config: PolicyConfig, id: string, fallback = true): RuleOptions | null {
  const entry = config.rules?.[id];
  if (entry === false || (typeof entry === 'object' && entry.enabled === false)) return null;
  if (entry === undefined && !fallback) return null;
  return typeof entry === 'object' ? entry : {};
}

export function docFiles(context: RuleContext, options: RuleOptions = {}): string[] {
  const roots = context.inputs ??
    context.config.documentation?.roots ?? ['docs/internal', 'docs/public'];
  const exceptions = context.config.documentation?.exceptions ?? [];
  return collectFiles(context.root, roots, context.config.ignore).filter((file) => {
    const relative = posix(path.relative(context.root, file));
    return (
      file.toLowerCase().endsWith('.md') &&
      !matchesAny(relative, stringList(options.exclude)) &&
      !exceptions.some(
        (pattern) =>
          matchesAny(relative, [pattern]) ||
          (!pattern.includes('/') && matchesAny(path.basename(file), [pattern])),
      )
    );
  });
}
