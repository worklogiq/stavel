import path from 'node:path';
import type { PolicyDiagnostic, RuleContext, RuleOptions } from './policy.types.js';
import { diagnostic, stringList } from './shared.service.js';

const defaultRoles = [
  'adapter',
  'app',
  'assert',
  'cli',
  'client',
  'component',
  'config',
  'constants',
  'container',
  'context',
  'contract',
  'controller',
  'd',
  'dto',
  'error-codes',
  'factory',
  'feature',
  'guard',
  'hook',
  'index',
  'mapper',
  'messages',
  'middleware',
  'model',
  'module',
  'page',
  'policy',
  'provider',
  'query',
  'registry',
  'repository',
  'route',
  'routes',
  'rule',
  'runner',
  'schema',
  'service',
  'setup',
  'spec',
  'store',
  'test',
  'tool',
  'types',
  'util',
  'view',
  'worker',
];

export function inspectMechanicalSource(
  context: RuleContext,
  file: string,
  ruleId: string,
  options: RuleOptions,
  text: string,
): PolicyDiagnostic[] {
  const relative = path.relative(context.root, file);
  const result: PolicyDiagnostic[] = [];
  const record = (message: string): void => {
    result.push(diagnostic(ruleId, relative, message, options));
  };
  if (ruleId === 'line-width') {
    const maximum = options.maxColumns ?? 120;
    if (!Number.isInteger(maximum) || (Number(maximum) < 1 && maximum !== -1))
      throw new Error('line-width.maxColumns must be a positive integer or -1 (excluded)');
    const tabWidth = options.tabWidth ?? 2;
    if (!Number.isInteger(tabWidth) || Number(tabWidth) < 1)
      throw new Error('line-width.tabWidth must be a positive integer');
    if (maximum === -1) return result;
    let widest = 0;
    let widestLine = 1;
    for (const [index, line] of text.split(/\r\n|\n|\r/).entries()) {
      let columns = 0;
      for (const character of line)
        columns += character === '\t' ? Number(tabWidth) - (columns % Number(tabWidth)) : 1;
      if (columns > widest) {
        widest = columns;
        widestLine = index + 1;
      }
    }
    if (widest > Number(maximum))
      result.push({
        ...diagnostic(
          ruleId,
          relative,
          `Longest line has ${widest} columns; configured threshold is ${maximum}.`,
          { ...options, severity: options.severity ?? 'warning' },
          widestLine,
        ),
        metric: widest,
      });
    return result;
  }
  if (ruleId === 'file-length') {
    const maximum = options.maxLines ?? context.config.source?.maxLines ?? 500;
    if (!Number.isInteger(maximum) || (Number(maximum) < 1 && maximum !== -1))
      throw new Error('file-length.maxLines must be a positive integer or -1 (excluded)');
    if (maximum === -1) return result;
    const count =
      text === '' ? 0 : text.split(/\r\n|\n|\r/).length - (/\r\n$|[\r\n]$/.test(text) ? 1 : 0);
    if (count > Number(maximum))
      result.push({
        ...diagnostic(
          ruleId,
          relative,
          `File has ${count} lines; configured threshold is ${maximum}.`,
          { ...options, severity: options.severity ?? 'warning' },
        ),
        metric: count,
      });
    return result;
  }

  if (ruleId === 'source-naming') {
    const name = path.basename(file, path.extname(file));
    if (stringList(options.allowedNames, ['index', 'main', 'vite-env.d']).includes(name))
      return result;
    const role = name.split('.').at(-1) ?? '';
    const roles = stringList(options.roles, context.config.source?.roles ?? defaultRoles);
    const shape = options.shape ?? context.config.source?.naming?.shape ?? 'typed';
    if (shape === 'typed' && (!name.includes('.') || !roles.includes(role)))
      record(`Source filename must declare a configured role (${roles.join(', ')}).`);
    if (
      shape === 'typed' &&
      (options.typeSegmentsCase ?? context.config.source?.naming?.typeSegmentsCase) === 'kebab' &&
      name.includes('.') &&
      !/^[a-z0-9-]+(?:\.[a-z0-9-]+)*$/.test(name.split('.').slice(1).join('.'))
    )
      record('Source suffix segments must use lowercase kebab case.');
    const identifier = shape === 'plain' ? name : name.split('.')[0];
    const style = String(
      options.identifierCase ?? context.config.source?.naming?.identifierCase ?? 'any',
    );
    const patterns: Record<string, RegExp> = {
      camel: /^[a-z][A-Za-z0-9]*$/,
      snake: /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/,
      kebab: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      pascal: /^[A-Z][A-Za-z0-9]*$/,
      any: /^[A-Za-z0-9][A-Za-z0-9_-]*$/,
    };
    if (!(patterns[style] ?? patterns.any).test(identifier))
      record(`Source identifier must use ${style} case.`);
    return result;
  }

  return result;
}
