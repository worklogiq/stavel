import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import type { PolicyDiagnostic, RuleContext, RuleOptions } from './policy.types.js';
import { collectFiles, diagnostic, matchesAny, posix, stringList } from './shared.service.js';
import { inspectMechanicalSource } from './source-mechanical.rule.js';
import { optionsFor, scopedOptions, validateSourceOptions } from './source-options.service.js';

const sourceExtensions = /\.[cm]?[jt]sx?$/;
const mechanicalExtensions =
  /\.(?:[cm]?[jt]sx?|py|pyi|java|cs|go|rs|rb|php|c|h|cpp|hpp|swift|kt|kts|scala|sh|ps1)$/;
const codeRuleIds = [
  'source-naming',
  'file-length',
  'line-width',
  'api-client-usage',
  'api-error-codes',
  'frontend-i18n-copy',
  'frontend-error-surfaces',
];

const copyAttributes = new Set([
  'label',
  'title',
  'placeholder',
  'helperText',
  'aria-label',
  'aria-description',
  'alt',
  'tooltip',
  'description',
  'subtitle',
  'caption',
  'confirmText',
  'cancelText',
  'loadingText',
  'noOptionsText',
  'emptyText',
  'children',
]);

function hasLiteralCopy(value: string): boolean {
  const visible = value
    .replace(/&#(x[0-9a-f]+|[0-9]+);/gi, (entity, digits: string) => {
      const code = digits.toLowerCase().startsWith('x')
        ? Number.parseInt(digits.slice(1), 16)
        : Number.parseInt(digits, 10);
      return code <= 0x10ffff ? String.fromCodePoint(code) : entity;
    })
    .replace(/&(?:amp|lt|gt|quot|apos|nbsp|hellip|mdash|ndash|bull|middot|copy|reg|trade);/gi, '');
  return /\p{L}/u.test(visible);
}

function inspectSource(
  context: RuleContext,
  file: string,
  ruleId: string,
  options: RuleOptions,
): PolicyDiagnostic[] {
  const text = fs.readFileSync(file, 'utf8');
  const relative = posix(path.relative(context.root, file));
  const result: PolicyDiagnostic[] = [];
  const record = (message: string, node?: ts.Node): void => {
    const line = node
      ? source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1
      : undefined;
    result.push(diagnostic(ruleId, relative, message, options, line));
  };
  if (['file-length', 'line-width', 'source-naming'].includes(ruleId))
    return inspectMechanicalSource(context, file, ruleId, options, text);

  const source = ts.createSourceFile(
    relative,
    text,
    ts.ScriptTarget.Latest,
    true,
    /\.[jt]sx$/.test(file) ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );

  const apiNames = new Set<string>();
  const apiNamespaces = new Set<string>();
  const hookNames = new Set<string>();
  const hookNamespaces = new Set<string>();
  const apiModule = typeof options.apiClientModule === 'string' ? options.apiClientModule : '';
  const queryModules = stringList(options.queryModules);
  const callbackException = matchesAny(relative, stringList(options.callbackAllowlist));
  const transportException = matchesAny(relative, stringList(options.transportAllowlist));
  const safeExports = new Set(stringList(options.allowedExports));
  const callbackNodes = new Set<ts.Node>();
  const initializers = new Map<string, ts.Expression>();
  const namedFunctions = new Map<string, ts.Node>();
  const hookExports = new Set(
    stringList(options.queryHooks, [
      'useQuery',
      'useMutation',
      'useInfiniteQuery',
      'useQueries',
      'queryOptions',
      'infiniteQueryOptions',
    ]),
  );

  const facts = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const moduleName = node.moduleSpecifier.text;
      const bindings = node.importClause?.namedBindings;
      if (bindings && ts.isNamespaceImport(bindings)) {
        if (moduleName === apiModule) apiNamespaces.add(bindings.name.text);
        if (queryModules.includes(moduleName)) hookNamespaces.add(bindings.name.text);
      }
      if (bindings && ts.isNamedImports(bindings))
        for (const specifier of bindings.elements) {
          const importedName = specifier.propertyName?.text ?? specifier.name.text;
          if (
            !specifier.isTypeOnly &&
            !node.importClause?.isTypeOnly &&
            moduleName === apiModule &&
            !safeExports.has(importedName)
          )
            apiNames.add(specifier.name.text);
          if (queryModules.includes(moduleName) && hookExports.has(importedName))
            hookNames.add(specifier.name.text);
        }
    }
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer)
      initializers.set(node.name.text, node.initializer);
    if (ts.isFunctionDeclaration(node) && node.name) namedFunctions.set(node.name.text, node);
    ts.forEachChild(node, facts);
  };
  facts(source);

  const resolveCallbacks = (expression: ts.Expression, seen = new Set<string>()): void => {
    if (
      ts.isParenthesizedExpression(expression) ||
      ts.isAsExpression(expression) ||
      ts.isSatisfiesExpression(expression)
    ) {
      resolveCallbacks(expression.expression, seen);
      return;
    }
    if (ts.isIdentifier(expression) && !seen.has(expression.text)) {
      seen.add(expression.text);
      const target = initializers.get(expression.text);
      if (target) resolveCallbacks(target, seen);
      const functionNode = namedFunctions.get(expression.text);
      if (functionNode) callbackNodes.add(functionNode);
    }
    if (ts.isArrowFunction(expression) || ts.isFunctionExpression(expression))
      callbackNodes.add(expression);
    if (ts.isArrayLiteralExpression(expression))
      for (const item of expression.elements)
        if (ts.isExpression(item)) resolveCallbacks(item, new Set(seen));
    if (ts.isObjectLiteralExpression(expression))
      for (const property of expression.properties) {
        if (ts.isPropertyAssignment(property)) {
          const name = property.name.getText(source).replace(/^['"]|['"]$/g, '');
          if (['queryFn', 'mutationFn'].includes(name))
            resolveCallbacks(property.initializer, new Set(seen));
          if (name === 'queries') resolveCallbacks(property.initializer, new Set(seen));
        } else if (
          ts.isMethodDeclaration(property) &&
          ['queryFn', 'mutationFn'].includes(property.name.getText(source))
        )
          callbackNodes.add(property);
      }
  };
  const queryFacts = (node: ts.Node): void => {
    if (ts.isCallExpression(node)) {
      const expr = node.expression;
      const hook = ts.isIdentifier(expr)
        ? hookNames.has(expr.text)
        : ts.isPropertyAccessExpression(expr) &&
          ts.isIdentifier(expr.expression) &&
          hookNamespaces.has(expr.expression.text) &&
          hookExports.has(expr.name.text);
      if (hook) for (const argument of node.arguments) resolveCallbacks(argument);
    }
    ts.forEachChild(node, queryFacts);
  };
  queryFacts(source);
  const inCallback = (node: ts.Node): boolean => {
    for (let current: ts.Node | undefined = node.parent; current; current = current.parent)
      if (callbackNodes.has(current)) return true;
    return false;
  };

  const visit = (node: ts.Node): void => {
    if (ruleId === 'api-client-usage') {
      if (ts.isCallExpression(node)) {
        const expr = node.expression;
        if (
          !transportException &&
          options.forbidRawFetch !== false &&
          ((ts.isIdentifier(expr) && expr.text === 'fetch') ||
            (ts.isPropertyAccessExpression(expr) &&
              expr.name.text === 'fetch' &&
              ['window', 'globalThis', 'self'].includes(expr.expression.getText(source))))
        )
          record('Use the configured API transport instead of direct fetch.', node);
        const apiCall = ts.isIdentifier(expr)
          ? apiNames.has(expr.text)
          : ts.isPropertyAccessExpression(expr) &&
            ts.isIdentifier(expr.expression) &&
            apiNamespaces.has(expr.expression.text) &&
            !safeExports.has(expr.name.text);
        if (
          apiCall &&
          options.requireQueryCallbacks === true &&
          !callbackException &&
          !inCallback(node)
        )
          record('Configured API client calls belong in queryFn/mutationFn callbacks.', node);
        if (
          !transportException &&
          ts.isIdentifier(expr) &&
          expr.text === 'require' &&
          node.arguments[0] &&
          ts.isStringLiteral(node.arguments[0]) &&
          stringList(options.forbiddenTransports, [
            'axios',
            'node-fetch',
            'cross-fetch',
            'undici',
          ]).includes(node.arguments[0].text)
        )
          record('Import the configured API transport.', node);
      }
      if (
        !transportException &&
        ts.isImportDeclaration(node) &&
        ts.isStringLiteral(node.moduleSpecifier) &&
        stringList(options.forbiddenTransports, [
          'axios',
          'node-fetch',
          'cross-fetch',
          'undici',
        ]).includes(node.moduleSpecifier.text)
      )
        record('Import the configured API transport.', node);
    }
    if (
      ruleId === 'api-error-codes' &&
      ts.isPropertyAssignment(node) &&
      stringList(options.properties, [String(options.property ?? 'code')]).includes(
        node.name.getText(source).replace(/^['"]|['"]$/g, ''),
      ) &&
      (ts.isStringLiteral(node.initializer) || ts.isNoSubstitutionTemplateLiteral(node.initializer))
    )
      record('Use a shared error-code constant instead of a literal.', node.initializer);
    if (ruleId === 'frontend-i18n-copy') {
      if (ts.isJsxText(node) && hasLiteralCopy(node.getText(source)))
        record('Route user-facing JSX copy through the configured translation boundary.', node);
      if (
        ts.isJsxAttribute(node) &&
        stringList(options.copyAttributes, [...copyAttributes]).includes(
          node.name.getText(source),
        ) &&
        node.initializer
      ) {
        const value = ts.isStringLiteral(node.initializer)
          ? node.initializer.text
          : ts.isJsxExpression(node.initializer) &&
              node.initializer.expression &&
              (ts.isStringLiteral(node.initializer.expression) ||
                ts.isNoSubstitutionTemplateLiteral(node.initializer.expression))
            ? node.initializer.expression.text
            : '';
        if (hasLiteralCopy(value)) record('Translate the user-facing attribute value.', node);
      }
    }
    if (ruleId === 'frontend-error-surfaces') {
      if (
        ts.isPropertyAccessExpression(node) &&
        stringList(options.errorProperties, ['message']).includes(node.name.text) &&
        ts.isIdentifier(node.expression) &&
        stringList(options.errorIdentifiers, ['err', 'error']).includes(node.expression.text)
      )
        record(
          'Use the configured user-facing error mapper instead of the raw error property.',
          node,
        );
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        stringList(options.forbiddenHelpers, ['toErrorMessage', 'getErrorMessage']).includes(
          node.expression.text,
        )
      )
        record('Use the shared user-facing error mapper.', node);
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        options.forbidStringCoercion !== false &&
        node.expression.text === 'String' &&
        node.arguments[0] &&
        stringList(options.errorIdentifiers, ['err', 'error']).includes(
          node.arguments[0].getText(source),
        )
      )
        record('Use the shared user-facing error mapper instead of String(error).', node);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return result;
}

export function checkTypeScriptRules(context: RuleContext): PolicyDiagnostic[] {
  const result: PolicyDiagnostic[] = [];
  for (const id of codeRuleIds) {
    const options = optionsFor(context, id);
    if (!options) continue;
    try {
      validateSourceOptions(context, id, options);
      const roots =
        context.inputs ??
        (Array.isArray(options.roots)
          ? stringList(options.roots)
          : [
              ...new Set([
                ...(context.config.source?.roots ?? ['src']),
                ...Object.keys(context.config.source?.scopes ?? {}),
              ]),
            ]);
      const excluded = stringList(options.exclude, [
        '**/*.test.*',
        '**/*.spec.*',
        '**/*.messages.*',
      ]);
      const allowed = stringList(options.allowlist);
      for (const file of collectFiles(context.root, roots, context.config.ignore)) {
        const relative = posix(path.relative(context.root, file));
        const extensions = stringList(options.extensions, context.config.source?.extensions ?? []);
        const applicable = ['file-length', 'line-width', 'source-naming'].includes(id)
          ? extensions.length
            ? extensions.some((extension) =>
                file.endsWith(extension.startsWith('.') ? extension : `.${extension}`),
              )
            : mechanicalExtensions.test(file)
          : sourceExtensions.test(file);
        if (
          !applicable ||
          matchesAny(relative, excluded) ||
          (id !== 'api-client-usage' && matchesAny(relative, allowed))
        )
          continue;
        if (id === 'frontend-i18n-copy' && !/\.[jt]sx$/.test(file)) continue;
        const scoped = scopedOptions(context, relative, id, options);
        if (
          !scoped ||
          matchesAny(relative, stringList(scoped.exclude)) ||
          (id !== 'api-client-usage' && matchesAny(relative, stringList(scoped.allowlist)))
        )
          continue;
        validateSourceOptions(context, id, scoped);
        try {
          if (
            id === 'api-error-codes' &&
            !Array.isArray(scoped.roots) &&
            !stringList(scoped.include).length
          )
            throw new Error(
              'api-error-codes requires explicit roots or include globs for API error contexts.',
            );
          if (
            stringList(scoped.include).length &&
            !matchesAny(relative, stringList(scoped.include))
          )
            continue;
          const selected =
            id === 'api-client-usage'
              ? {
                  ...scoped,
                  callbackAllowlist: [
                    ...stringList(scoped.callbackAllowlist),
                    ...stringList(scoped.allowlist),
                  ],
                }
              : scoped;
          for (const finding of inspectSource(context, file, id, selected)) result.push(finding);
        } catch (error) {
          result.push(
            diagnostic(id, relative, error instanceof Error ? error.message : String(error), {
              severity: 'error',
            }),
          );
        }
      }
    } catch (error) {
      result.push(
        diagnostic(id, '.', error instanceof Error ? error.message : String(error), {
          severity: 'error',
        }),
      );
    }
  }
  return result;
}
