import type { PolicyConfig, RuleContext, RuleOptions } from './policy.types.js';
import { collectFiles } from './shared.service.js';

export function ruleOptions(config: PolicyConfig, id: string, fallback = true): RuleOptions | null {
  const entry = config.rules?.[id];
  if (entry === false || (typeof entry === 'object' && entry.enabled === false)) return null;
  if (entry === undefined && !fallback) return null;
  return typeof entry === 'object' ? entry : {};
}

export function docFiles(context: RuleContext): string[] {
  const roots = context.inputs ??
    context.config.documentation?.roots ?? ['docs/internal', 'docs/public'];
  return collectFiles(context.root, roots, context.config.ignore).filter((file) =>
    file.toLowerCase().endsWith('.md'),
  );
}
