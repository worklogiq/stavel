import { ownConfigurationValue } from '../configuration/configuration-schema.service.js';
import {
  augmentDocumentationTaxonomy,
  configurationDecisionOverrides,
  mergeConfigurationOverrides,
} from '../configuration/configuration-values.service.js';
import { Refused, relativeName } from '../filesystem/filesystem.service.js';
import type { AnswersDocument, FrameworkConfig, NamingConvention } from '../framework.types.js';
import { resolveTestingConfig } from '../testing/testing.service.js';
import { validatePhilosophyConfiguration } from '../configuration/philosophy-configuration.service.js';

export const styleCases: Record<string, 'camel' | 'snake' | 'kebab' | 'pascal'> = {
  camelCase: 'camel',
  snake_case: 'snake',
  'kebab-case': 'kebab',
  PascalCase: 'pascal',
};

export function configurationForAnswers(
  base: FrameworkConfig,
  answers: AnswersDocument,
  decisions: Record<string, unknown>,
): FrameworkConfig {
  const selectedConfiguration = configurationDecisionOverrides(decisions);
  const taxonomy =
    decisions['documentation.taxonomy'] === 'augmented'
      ? augmentDocumentationTaxonomy(base, decisions['documentation.taxonomy.customization'])
      : base;
  const config = mergeConfigurationOverrides(
    mergeConfigurationOverrides(taxonomy, selectedConfiguration),
    answers.configuration,
  );
  config.documentation ??= {};
  config.documentation.naming ??= {
    shape: 'typed',
    identifierCase: 'kebab',
    generatedIdentifierCase: 'kebab',
  };
  if (
    decisions['documentation.taxonomy'] === 'mapped' &&
    (!answers.configuration?.documentation?.roots?.length ||
      !Object.keys(answers.ownership ?? {}).length)
  )
    throw new Refused(
      'mapped taxonomy requires explicit ' +
        'configuration.documentation.roots and ownership mappings',
    );
  if (
    decisions['documentation.lifecycle'] === 'mapped-legacy' &&
    (!answers.configuration?.documentation?.states?.length ||
      !Object.keys(answers.lifecycleMappings ?? {}).length)
  )
    throw new Refused(
      'mapped-legacy lifecycle requires explicit allowed states and lifecycleMappings',
    );
  if (decisions['documentation.audiences'] === 'internal') {
    config.documentation.audiences = ['internal'];
    config.documentation.defaultAudience = 'internal';
    config.documentation.roots = [config.documentation.roots?.[0] ?? 'docs/internal'];
  }
  const style = String(
    decisions['documentation.naming.style'] ?? decisions['documentation.naming.shape'] ?? '',
  );
  if (styleCases[style])
    config.documentation.naming = {
      shape: 'plain',
      identifierCase: styleCases[style],
      generatedIdentifierCase: styleCases[style],
    };
  else if (style === 'typed') config.documentation.naming.shape = 'typed';
  const selectedCase = decisions['documentation.naming.identifierCase'];
  if (['camel', 'snake', 'kebab', 'pascal', 'any'].includes(String(selectedCase))) {
    config.documentation.naming.identifierCase = selectedCase as NamingConvention['identifierCase'];
    if (
      selectedCase !== base.documentation?.naming?.identifierCase &&
      answers.configuration?.documentation?.naming?.identifierPattern === undefined
    )
      delete config.documentation.naming.identifierPattern;
  }
  const generatedCase = decisions['documentation.naming.generatedIdentifierCase'];
  if (['camel', 'snake', 'kebab', 'pascal'].includes(String(generatedCase)))
    config.documentation.naming.generatedIdentifierCase = generatedCase as NonNullable<
      NamingConvention['generatedIdentifierCase']
    >;
  config.source = {
    ...config.source,
    decisions: Object.fromEntries(
      Object.entries(decisions).filter(([key]) => key.startsWith('source.')),
    ),
  };
  const sourceNaming =
    config.source.naming && typeof config.source.naming === 'object'
      ? (config.source.naming as Record<string, unknown>)
      : {};
  const sourceCase = decisions['source.naming.identifierCase'];
  if (['camel', 'snake', 'kebab', 'pascal', 'any'].includes(String(sourceCase)))
    config.source.naming = { ...sourceNaming, identifierCase: sourceCase };
  const selectedLanguages = decisions['source.languages'];
  if (selectedLanguages !== undefined) {
    const items = Array.isArray(selectedLanguages)
      ? selectedLanguages
      : typeof selectedLanguages === 'string'
        ? selectedLanguages.split(',').map((item) => item.trim())
        : [];
    if (
      !items.length ||
      items.some((item) => typeof item !== 'string' || !/^[a-z][a-z0-9+#-]*$/i.test(item))
    )
      throw new Refused(
        'source.languages must be explicit language IDs as a nonempty ' +
          'array or comma-separated list, not free prose',
      );
    const aliases: Record<string, string> = {
      js: 'javascript',
      ts: 'typescript',
      py: 'python',
      'c#': 'csharp',
      'c++': 'cpp',
    };
    config.source.languages = [
      ...new Set(
        items.map((item) => aliases[String(item).toLowerCase()] ?? String(item).toLowerCase()),
      ),
    ];
  }
  const scopes = decisions['source.scopes'] ?? config.source.scopes;
  if (scopes !== undefined) {
    if (!scopes || typeof scopes !== 'object' || Array.isArray(scopes))
      throw new Refused(
        'source.scopes must map repository-relative roots to explicit language/convention records',
      );
    for (const [scope, value] of Object.entries(scopes)) {
      relativeName(scope);
      if (!value || typeof value !== 'object' || Array.isArray(value))
        throw new Refused(`source scope must be a convention object: ${scope}`);
      const convention = value as Record<string, unknown>;
      const unsupported = Object.keys(convention).filter(
        (key) => !['language', 'naming', 'roles', 'rules'].includes(key),
      );
      if (unsupported.length)
        throw new Refused(`unsupported source scope fields at ${scope}: ${unsupported.join(', ')}`);
      if (
        convention.language !== undefined &&
        (typeof convention.language !== 'string' ||
          !/^[a-z][a-z0-9+#-]*$/i.test(convention.language))
      )
        throw new Refused(`source scope language must be an explicit ID: ${scope}`);
      if (
        convention.roles !== undefined &&
        (!Array.isArray(convention.roles) ||
          !convention.roles.length ||
          convention.roles.some((role) => typeof role !== 'string' || !role.trim()))
      )
        throw new Refused(`source scope roles must be a nonempty string array: ${scope}`);
      if (
        convention.rules !== undefined &&
        (!convention.rules ||
          typeof convention.rules !== 'object' ||
          Array.isArray(convention.rules) ||
          Object.values(convention.rules).some(
            (rule) =>
              typeof rule !== 'boolean' &&
              (!rule || typeof rule !== 'object' || Array.isArray(rule)),
          ))
      )
        throw new Refused(`source scope rules must be a rule-option mapping: ${scope}`);
      if (convention.naming !== undefined) {
        if (
          !convention.naming ||
          typeof convention.naming !== 'object' ||
          Array.isArray(convention.naming)
        )
          throw new Refused(`source scope naming must be an object: ${scope}`);
        const naming = convention.naming as Record<string, unknown>;
        if (
          naming.identifierCase !== undefined &&
          !['camel', 'snake', 'kebab', 'pascal', 'any'].includes(String(naming.identifierCase))
        )
          throw new Refused(`source scope has unsupported casing: ${scope}`);
        if (naming.shape !== undefined && !['plain', 'typed'].includes(String(naming.shape)))
          throw new Refused(`source scope has unsupported filename shape: ${scope}`);
        if (
          naming.allowedNames !== undefined &&
          (!Array.isArray(naming.allowedNames) ||
            naming.allowedNames.some((name) => typeof name !== 'string' || !name.trim()))
        )
          throw new Refused(`source scope allowedNames must be a string array: ${scope}`);
      }
    }
    config.source.scopes = scopes;
  }
  const selectedModules = decisions['tooling.modules'];
  if (selectedModules !== undefined) config.tooling = { modules: selectedModules };
  if (
    selectedModules === 'custom' &&
    !Object.keys({ ...selectedConfiguration.rules, ...answers.configuration?.rules }).length
  )
    throw new Refused('custom tooling requires explicit configuration.rules');
  if (selectedModules === 'markdown-and-javascript-typescript') {
    config.rules ??= {};
    config.rules['source-naming'] = {
      enabled: true,
      severity: 'error',
      ...((config.rules['source-naming'] as object) ?? {}),
    };
    (config.rules['source-naming'] as Record<string, unknown>).enabled = true;
    config.rules['file-length'] = {
      enabled: true,
      severity: 'warning',
      maxLines: config.source.maxLines ?? 500,
      ...((config.rules['file-length'] as object) ?? {}),
    };
    (config.rules['file-length'] as Record<string, unknown>).enabled = true;
    for (const id of [
      'api-client-usage',
      'api-error-codes',
      'frontend-i18n-copy',
      'frontend-error-surfaces',
    ]) {
      const supplied =
        ownConfigurationValue(answers.configuration, `rules.${id}`).present ||
        ownConfigurationValue(selectedConfiguration, `rules.${id}`).present;
      const rule = config.rules[id] as Record<string, unknown> | undefined;
      if (!supplied || !rule || typeof rule.enabled !== 'boolean')
        throw new Refused(
          'selected JavaScript/TypeScript tooling requires an explicit ' +
            `${id}` +
            ' configuration or disabled reason',
        );
      if (
        rule.enabled &&
        (!Array.isArray(rule.roots) ||
          !rule.roots.length ||
          (id === 'api-client-usage' &&
            (typeof rule.apiClientModule !== 'string' || !rule.apiClientModule.trim())))
      )
        throw new Refused(
          `${id}` +
            ' needs explicit applicable roots' +
            `${id === 'api-client-usage' ? ' and an accepted API client module' : ''}`,
        );
      if (!rule.enabled && (typeof rule.reason !== 'string' || !rule.reason.trim()))
        throw new Refused(`disabled ${id} needs an explicit applicability reason`);
      for (const scope of (rule.roots as string[]) ?? []) relativeName(scope);
      config.rules[id] = rule;
    }
  }
  config.testing = resolveTestingConfig(
    config.testing,
    decisions['verification.testPlacement'],
    decisions['verification.testLayout'],
  );
  const selectedStories = decisions['workflow.stories.generation'];
  const selectedTemplate = decisions['workflow.stories.template'];
  if (config.workflow?.stories || selectedStories !== undefined || selectedTemplate !== undefined) {
    const supplied = config.workflow?.stories;
    if (
      supplied !== undefined &&
      (!supplied || typeof supplied !== 'object' || Array.isArray(supplied))
    )
      throw new Refused('workflow.stories must be an object');
    const stories = {
      generation: 'ask',
      template: 'docs/internal/templates/design/story.template.md',
      ...base.workflow?.stories,
      ...supplied,
    };
    if (selectedStories !== undefined && selectedStories !== 'profile-default')
      stories.generation = String(selectedStories) as typeof stories.generation;
    if (selectedTemplate !== undefined) stories.template = String(selectedTemplate);
    const generation = stories.generation;
    if (
      Object.keys(stories).some((key) => !['generation', 'template'].includes(key)) ||
      (generation !== 'ask-when-relevant' &&
        generation !== 'ask' &&
        generation !== 'always' &&
        generation !== 'never')
    )
      throw new Refused(
        'workflow.stories requires generation ask-when-relevant, ask, always or never and a template path',
      );
    if (typeof stories.template !== 'string' || !stories.template.endsWith('.md'))
      throw new Refused(
        'workflow.stories.template must name a repository-relative Markdown template',
      );
    stories.template = relativeName(stories.template);
    config.workflow = { ...config.workflow, stories: { generation, template: stories.template } };
  }
  if (config.philosophies !== undefined)
    config.philosophies = validatePhilosophyConfiguration(config.philosophies);
  // Generic question defaults must not overwrite the concrete policy supplied
  // in the same aligned configuration document.
  if (answers.configuration?.documentation?.naming)
    config.documentation.naming = structuredClone(answers.configuration.documentation.naming);
  if (answers.configuration?.source?.naming)
    config.source.naming = structuredClone(answers.configuration.source.naming);
  return config;
}
