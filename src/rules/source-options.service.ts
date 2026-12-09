import type { RuleContext, RuleOptions } from './policy.types.js';
import { matchesAny, posix, stringList } from './shared.service.js';

/** Validate options even when a selected scope currently contains no matching files. */
export function validateSourceOptions(
  context: RuleContext,
  id: string,
  options: RuleOptions,
): void {
  if (
    id === 'api-error-codes' &&
    !Array.isArray(options.roots) &&
    !stringList(options.include).length
  )
    throw new Error(
      'api-error-codes requires explicit roots or include globs for API error contexts.',
    );
  if (options.overrides !== undefined && !Array.isArray(options.overrides))
    throw new Error(`${id}.overrides must be an ordered array`);
  const records = [options, ...((options.overrides ?? []) as RuleOptions[])];
  for (const [index, record] of records.entries()) {
    if (!record || typeof record !== 'object' || Array.isArray(record))
      throw new Error(`${id} override must be an object`);
    if (record.enabled !== undefined && typeof record.enabled !== 'boolean')
      throw new Error(`${id}.enabled must be boolean`);
    if (record.severity !== undefined && !['error', 'warning'].includes(record.severity))
      throw new Error(`${id}.severity must be error or warning`);
    for (const key of [
      'roots',
      'include',
      'exclude',
      'allowlist',
      'callbackAllowlist',
      'transportAllowlist',
      'queryModules',
      'queryHooks',
      'allowedExports',
      'forbiddenTransports',
      'properties',
      'errorIdentifiers',
      'errorProperties',
      'forbiddenHelpers',
      'copyAttributes',
    ]) {
      if (
        record[key] !== undefined &&
        (!Array.isArray(record[key]) ||
          (record[key] as unknown[]).some((value) => typeof value !== 'string'))
      )
        throw new Error(`${id}.${key} must be an array of strings`);
    }
    for (const key of ['forbidRawFetch', 'requireQueryCallbacks', 'forbidStringCoercion'])
      if (record[key] !== undefined && typeof record[key] !== 'boolean')
        throw new Error(`${id}.${key} must be boolean`);
    if (
      index > 0 &&
      (!Array.isArray(record.files) ||
        !record.files.length ||
        record.files.some(
          (value) =>
            typeof value !== 'string' || !value || /(^|\/)\.\.(\/|$)|^\/|:/.test(posix(value)),
        ))
    )
      throw new Error(`${id} override requires contained files globs`);
    const metric =
      id === 'file-length' ? 'maxLines' : id === 'line-width' ? 'maxColumns' : undefined;
    if (metric) {
      const value =
        record[metric] ??
        (index === 0
          ? id === 'file-length'
            ? (context.config.source?.maxLines ?? 500)
            : 120
          : undefined);
      if (value !== undefined && (!Number.isInteger(value) || (Number(value) < 1 && value !== -1)))
        throw new Error(`${id}.${metric} must be a positive integer or -1 (excluded)`);
    }
    if (
      id === 'line-width' &&
      record.tabWidth !== undefined &&
      (!Number.isInteger(record.tabWidth) || Number(record.tabWidth) < 1)
    )
      throw new Error('line-width.tabWidth must be a positive integer');
  }
}

export function optionsFor(context: RuleContext, id: string): RuleOptions | undefined {
  const options = context.config.rules?.[id];
  if (!options || (typeof options === 'object' && options.enabled === false)) return undefined;
  return options === true ? {} : options;
}

export function scopedOptions(
  context: RuleContext,
  relative: string,
  id: string,
  options: RuleOptions,
): RuleOptions | undefined {
  let selected = { ...options };
  const scopes = Object.entries(context.config.source?.scopes ?? {})
    .map(([root, scope]) => [posix(root).replace(/^\.\//, '').replace(/\/$/, ''), scope] as const)
    .filter(([root]) => root === '.' || relative === root || relative.startsWith(`${root}/`))
    .sort(([left], [right]) => left.length - right.length);
  for (const [, scope] of scopes) {
    if (id === 'source-naming') {
      selected = { ...selected, ...scope.naming, ...(scope.roles ? { roles: scope.roles } : {}) };
    }
    const override = scope.rules?.[id];
    if (typeof override === 'boolean') selected.enabled = override;
    else if (typeof override === 'object') selected = { ...selected, ...override };
  }
  if (selected.overrides !== undefined) {
    if (!Array.isArray(selected.overrides))
      throw new Error(`${id}.overrides must be an ordered array`);
    for (const override of selected.overrides) {
      if (!override || typeof override !== 'object' || Array.isArray(override))
        throw new Error(`${id} override must be an object`);
      const item = override as Record<string, unknown>;
      if (
        !Array.isArray(item.files) ||
        !item.files.length ||
        item.files.some(
          (pattern) =>
            typeof pattern !== 'string' || !pattern || /(^|\/)\.\.(\/|$)|^[\/]|:/.test(pattern),
        )
      )
        throw new Error(`${id} override requires contained files globs`);
      if (matchesAny(relative, item.files as string[])) selected = { ...selected, ...item };
    }
  }
  return selected.enabled === false ? undefined : selected;
}
