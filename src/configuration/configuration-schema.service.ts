import type { ConfigurationValue } from './configuration.types.js';
import { Refused, contained, relativeName } from '../filesystem/filesystem.service.js';
import type { FrameworkConfig } from '../framework.types.js';
import { resolveTestingConfig } from '../testing/testing.service.js';
import { validateDocumentNaming } from '../naming/document-kinds.service.js';
import { validateContextPolicy } from './context-policy.service.js';
import { validateIssuePolicy } from './issue-policy.service.js';
import { validatePhilosophyConfiguration } from './philosophy-configuration.service.js';

import { validateCapabilityOwners } from '../artifact/capability-declaration.service.js';
import type { ConfigurationCollection, ConfigurationOwner } from './configuration.types.js';

export const CONFIGURATION_ENTRYPOINT = '.stavel-config/stavel.config.json';

export const collections: ConfigurationCollection[] = [
  'artifacts',
  'sections',
  'questions',
  'checks',
];

const profileFields = [
  'schemaVersion',
  'id',
  'version',
  'documentation',
  'source',
  'rules',
  'testing',
  'philosophies',
  'workflow',
  'configuration',
  'tooling',
  'ignore',
];

export const topicFields: Record<string, string[]> = {
  taxonomy: ['documentation'],
  tooling: ['id', 'version', 'source', 'rules', 'testing', 'tooling', 'ignore', 'configuration'],
  workflow: ['workflow'],
  philosophies: ['philosophies'],
  decisions: ['decisions'],
};

export const object = (value: unknown, source: string): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Refused(`expected configuration object: ${source}`);
  return value as Record<string, unknown>;
};

export const text = (value: unknown, source: string): string => {
  if (typeof value !== 'string' || !value.trim())
    throw new Refused(`expected nonempty configuration text: ${source}`);
  return value;
};

export function keys(record: Record<string, unknown>, allowed: string[], source: string): void {
  const unknown = Object.keys(record).filter(
    (key) => !allowed.includes(key) || ['__proto__', 'constructor', 'prototype'].includes(key),
  );
  if (unknown.length)
    throw new Refused(
      `unsupported configuration fields at ${source}: ${unknown.join(', ')}; explicit mapping is required`,
    );
}

export function parsed(bytes: Buffer, source: string): Record<string, unknown> {
  try {
    return object(JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, '')), source);
  } catch (error) {
    if (error instanceof Refused) throw error;
    throw new Refused(`cannot read JSON ${source}: ${(error as Error).message}`);
  }
}

export function ownConfigurationValue(value: unknown, path: string): ConfigurationValue {
  const pieces = path.split('.');
  if (pieces.some((piece) => !piece || ['__proto__', 'prototype', 'constructor'].includes(piece)))
    throw new Refused(`unsafe configuration property path: ${path}`);
  let selected = value;
  for (const piece of pieces) {
    if (
      !selected ||
      typeof selected !== 'object' ||
      Array.isArray(selected) ||
      !Object.hasOwn(selected, piece)
    )
      return { present: false };
    selected = (selected as Record<string, unknown>)[piece];
  }
  return { present: true, value: selected };
}

function validateMetadata(value: unknown, source: string) {
  const fields = object(value, source);
  for (const key of ['acceptedRequires', 'activeRequires']) {
    if (fields[key] !== undefined) ownConfigurationValue({}, text(fields[key], source + '.' + key));
  }
  function mapping(input: unknown, name: string) {
    const map = object(input, source + '.' + name);
    keys(map, Object.keys(map), source + '.' + name);
    for (const [key, entry] of Object.entries(map)) {
      text(key, source + '.' + name);
      ownConfigurationValue({}, text(entry, source + '.' + name + '.' + key));
    }
  }
  if (fields.historicalPlanning !== undefined) {
    for (const [name, binding] of Object.entries(
      object(fields.historicalPlanning, source + '.historicalPlanning'),
    )) {
      relativeName(name);
      const record = object(binding, name);
      keys(record, ['sha256', 'source'], name);
      text(record.source, name + '.source');
      if (!/^[a-f0-9]{64}$/.test(text(record.sha256, name + '.sha256')))
        throw new Refused('Invalid historical planning digest: ' + name);
    }
  }
  if (fields.kindAliases !== undefined) mapping(fields.kindAliases, 'kindAliases');
  if (fields.statusMappings !== undefined) {
    const legacy = object(fields.statusMappings, source + '.statusMappings');
    keys(legacy, ['version', 'fields', 'states'], source + '.statusMappings');
    if (legacy.version !== 1) throw new Refused('unsupported statusMappings version');
    mapping(legacy.fields, 'statusMappings.fields');
    if (legacy.states !== undefined) mapping(legacy.states, 'statusMappings.states');
  }
}

export function validateProfile(
  value: FrameworkConfig,
  source: string,
  strict: boolean,
): FrameworkConfig {
  const record = object(value, source);
  if (record.schemaVersion !== 1)
    throw new Refused(`unsupported configuration schemaVersion at ${source}; expected 1`);
  if (record.id !== undefined) text(record.id, `${source}.id`);
  if (
    record.version !== undefined &&
    (!Number.isInteger(record.version) || Number(record.version) < 1)
  )
    throw new Refused(`profile version must be a positive integer at ${source}`);
  if (strict) keys(record, profileFields, source);
  for (const field of ['documentation', 'source', 'rules', 'workflow', 'configuration', 'tooling'])
    if (record[field] !== undefined) object(record[field], `${source}.${field}`);
  const docs = value.documentation;
  if (value.philosophies !== undefined) validatePhilosophyConfiguration(value.philosophies);
  validateDocumentNaming(docs?.naming as unknown as Record<string, unknown>, docs?.kinds, source);
  if (strict && docs)
    keys(
      docs,
      [
        'roots',
        'naming',
        'kinds',
        'states',
        'audiences',
        'defaultAudience',
        'metadata',
        'archive',
        'exceptions',
        'templateRoots',
        'ownershipRoots',
        'owners',
        'publication',
        'delivery',
        'selectedTemplates',
      ],
      `${source}.documentation`,
    );
  if (docs?.delivery !== undefined && !['lean', 'legacy'].includes(String(docs.delivery)))
    throw new Refused(`documentation.delivery must be lean or legacy at ${source}`);
  if (docs?.metadata !== undefined)
    validateMetadata(docs.metadata, source + '.documentation.metadata');
  if (
    docs?.selectedTemplates !== undefined &&
    (!Array.isArray(docs.selectedTemplates) ||
      docs.selectedTemplates.some((item) => typeof item !== 'string' || !item.trim()))
  )
    throw new Refused(`documentation.selectedTemplates must be an explicit array at ${source}`);
  if (strict && value.source)
    keys(
      value.source,
      [
        'roots',
        'naming',
        'languages',
        'roles',
        'scopes',
        'exceptions',
        'maxLines',
        'extensions',
        'decisions',
      ],
      `${source}.source`,
    );
  for (const [id, raw] of Object.entries(value.rules ?? {})) {
    if (typeof raw === 'boolean') continue;
    const rule = object(raw, `${source}.rules.${id}`);
    if (rule.enabled !== undefined && typeof rule.enabled !== 'boolean')
      throw new Refused(`rule ${id}.enabled must be boolean at ${source}`);
    if (rule.severity !== undefined && !['error', 'warning'].includes(String(rule.severity)))
      throw new Refused(`rule ${id}.severity must be error or warning at ${source}`);
    for (const field of ['roots', 'exclude', 'allowlist', 'extensions'])
      if (
        rule[field] !== undefined &&
        (!Array.isArray(rule[field]) ||
          (rule[field] as unknown[]).some((item) => typeof item !== 'string' || !item.trim()))
      )
        throw new Refused(`rule ${id}.${field} must be nonempty strings at ${source}`);
  }
  if (value.tooling !== undefined) {
    const tooling = object(value.tooling, `${source}.tooling`);
    if (tooling.lint !== undefined) {
      const lint = object(tooling.lint, `${source}.tooling.lint`);
      keys(lint, ['baseline', 'ratchet'], `${source}.tooling.lint`);
      if (lint.baseline !== undefined) relativeName(text(lint.baseline, 'tooling.lint.baseline'));
      if (
        lint.ratchet !== undefined &&
        !['no-new-or-worse', false].includes(lint.ratchet as string | false)
      )
        throw new Refused('tooling.lint.ratchet must be no-new-or-worse or false');
      if (lint.ratchet === 'no-new-or-worse' && !lint.baseline)
        throw new Refused('lint ratchet requires an explicit baseline path');
    }
  }
  if (strict && value.workflow)
    keys(
      value.workflow,
      [
        'stories',
        'releaseHints',
        'commits',
        'review',
        'definitions',
        'amendments',
        'scopes',
        'workRegistry',
        'work',
        'status',
        'packets',
        'modes',
        'phases',
        'ideas',
        'tasks',
        'defects',
        'context',
        'issueTracking',
        'associations',
        'gitProtection',
      ],
      `${source}.workflow`,
    );
  for (const field of ['ideas', 'tasks', 'defects', 'issueTracking', 'gitProtection'])
    if (value.workflow?.[field] !== undefined)
      object(value.workflow[field], `${source}.workflow.${field}`);
  if (
    value.workflow?.releaseHints !== undefined &&
    typeof value.workflow.releaseHints !== 'boolean'
  )
    throw new Refused('releaseHints requires a boolean');
  if (value.workflow?.context !== undefined) validateContextPolicy(value.workflow.context);
  if (value.workflow?.issueTracking !== undefined)
    validateIssuePolicy(value.workflow.issueTracking);
  if (value.workflow?.associations !== undefined) {
    const name = source + '.workflow.associations';
    const policy = object(value.workflow.associations, name);
    keys(policy, ['enabled', 'legacyFields'], name);
    if (policy.enabled !== undefined && typeof policy.enabled !== 'boolean')
      throw new Refused(name + '.enabled requires a boolean');
    if (policy.legacyFields !== undefined) {
      if (!Array.isArray(policy.legacyFields))
        throw new Refused(name + '.legacyFields requires a list');
      const used = new Set([
        'title',
        'kind',
        'state',
        'audience',
        'owner',
        'updated',
        'acceptance',
        'tracker',
        'status',
        'phase',
        'mode',
        'associations',
        'associationreview',
        'tombstones',
        'history',
        'capture',
        'record',
        'proof',
        'criteria',
        'implementationstatus',
        'verification',
        'prototype',
        'constructor',
        'externalissues',
      ]);
      for (const required of [docs?.metadata?.activeRequires, docs?.metadata?.acceptedRequires])
        if (typeof required === 'string') used.add(required.split('.')[0].toLowerCase());
      for (const field of policy.legacyFields) {
        if (
          typeof field !== 'string' ||
          !/^[A-Za-z][A-Za-z0-9_]*$/.test(field) ||
          used.has(field.toLowerCase())
        )
          throw new Refused(name + ' requires distinct custom metadata fields');
        used.add(field.toLowerCase());
      }
    }
  }
  if (value.workflow?.packets !== undefined) {
    const packets = object(value.workflow.packets, `${source}.workflow.packets`);
    if (
      packets.referenceMode !== undefined &&
      !['legacy', 'versioned'].includes(String(packets.referenceMode))
    )
      throw new Refused(`unsupported packet source-reference mode at ${source}`);
  }
  if (
    docs?.roots !== undefined &&
    (!Array.isArray(docs.roots) ||
      !docs.roots.length ||
      docs.roots.some((root) => typeof root !== 'string'))
  )
    throw new Refused(`documentation roots must be a nonempty array at ${source}`);
  for (const root of docs?.roots ?? []) relativeName(root);
  if (docs?.archive?.root !== undefined)
    relativeName(text(docs.archive.root, `${source}.documentation.archive.root`));
  if (
    docs?.naming &&
    (!['plain', 'typed'].includes(docs.naming.shape) ||
      !['camel', 'snake', 'kebab', 'pascal', 'any'].includes(docs.naming.identifierCase))
  )
    throw new Refused(`unsupported documentation naming at ${source}`);
  if (value.testing !== undefined) resolveTestingConfig(value.testing);
  const sourceConfig = value.source;
  if (
    sourceConfig?.extensions !== undefined &&
    (!Array.isArray(sourceConfig.extensions) ||
      !sourceConfig.extensions.length ||
      sourceConfig.extensions.some(
        (extension) => typeof extension !== 'string' || !/^\.?[a-zA-Z0-9]+$/.test(extension),
      ))
  )
    throw new Refused(`source.extensions must be a nonempty array of file suffixes at ${source}`);
  if (sourceConfig?.roots !== undefined) {
    if (!Array.isArray(sourceConfig.roots))
      throw new Refused(`source roots must be an array at ${source}`);
    for (const root of sourceConfig.roots) relativeName(root);
  }
  if (sourceConfig?.scopes !== undefined)
    for (const [scope, record] of Object.entries(
      object(sourceConfig.scopes, `${source}.source.scopes`),
    )) {
      relativeName(scope);
      const convention = object(record, `${source}.source.scopes.${scope}`);
      keys(convention, ['language', 'naming', 'roles', 'rules'], `source scope ${scope}`);
      if (
        convention.language !== undefined &&
        (typeof convention.language !== 'string' ||
          !/^[a-z][a-z0-9+#-]*$/i.test(convention.language))
      )
        throw new Refused(`invalid source scope language: ${scope}`);
    }
  const stories = value.workflow?.stories;
  if (stories !== undefined) {
    keys(object(stories, `${source}.workflow.stories`), ['generation', 'template'], source);
    if (
      !['ask-when-relevant', 'ask', 'always', 'never'].includes(stories.generation) ||
      typeof stories.template !== 'string' ||
      !stories.template.endsWith('.md')
    )
      throw new Refused(`invalid story policy at ${source}`);
    relativeName(stories.template);
  }
  const commits = value.workflow?.commits;
  if (commits !== undefined) {
    const record = object(commits, `${source}.workflow.commits`);
    if (!['conventional', 'repository', 'custom', 'none'].includes(String(record.convention)))
      throw new Refused(`unsupported commit convention at ${source}`);
    if (
      record.types !== undefined &&
      (!Array.isArray(record.types) ||
        !record.types.length ||
        record.types.some((type) => typeof type !== 'string' || !type.trim()))
    )
      throw new Refused(`commit types must be nonempty strings at ${source}`);
    if (record.requireScope !== undefined && typeof record.requireScope !== 'boolean')
      throw new Refused(`commit requireScope must be boolean at ${source}`);
    if (record.format !== undefined && (typeof record.format !== 'string' || !record.format.trim()))
      throw new Refused(`custom commit format must be text at ${source}`);
  }
  if (value.workflow?.review !== undefined) {
    const review = object(value.workflow.review, `${source}.workflow.review`);
    keys(review, ['design', 'allowTaskException'], `${source}.workflow.review`);
    if (
      review.design !== undefined &&
      (typeof review.design !== 'string' ||
        !['recommended-for-substantial', 'required-for-substantial', 'none'].includes(
          review.design,
        ))
    )
      throw new Refused(`unsupported design review policy at ${source}`);
    if (review.allowTaskException !== undefined && typeof review.allowTaskException !== 'boolean')
      throw new Refused(`review allowTaskException must be boolean at ${source}`);
  }
  return structuredClone(value);
}

export function ownersFor(
  config: FrameworkConfig,
  root: string,
  inputs?: Record<string, string | null>,
): ConfigurationOwner[] {
  const candidate = config.documentation?.owners ?? [];
  if (!Array.isArray(candidate)) throw new Refused('documentation.owners must be an array');
  const owners = candidate.map((item, index) => {
    const owner = object(item, `documentation.owners[${index}]`);
    keys(
      owner,
      ['id', 'role', 'path', 'parent', 'canonical', 'declaration', 'manifest', 'alternateRoots'],
      'documentation.owners',
    );
    text(owner.id, 'owner.id');
    text(owner.path, 'owner.path');
    contained(root, owner.path as string);
    if (
      !['product', 'capability', 'feature', 'contract-topic', 'grouping'].includes(
        String(owner.role),
      )
    )
      throw new Refused(`unsupported owner role: ${owner.id}`);
    if (owner.parent !== undefined) text(owner.parent, 'owner.parent');
    if (owner.canonical !== undefined)
      for (const [role, reference] of Object.entries(object(owner.canonical, 'owner.canonical'))) {
        text(role, 'canonical role');
        contained(root, text(reference, `owner.canonical.${role}`));
      }
    return structuredClone(owner) as unknown as ConfigurationOwner;
  });
  const byId = new Map(owners.map((owner) => [owner.id, owner]));
  if (byId.size !== owners.length) throw new Refused('duplicate configuration owner ID');
  for (const owner of owners) {
    const seen = new Set([owner.id]);
    let parent = owner.parent;
    while (parent) {
      if (seen.has(parent) || !byId.has(parent))
        throw new Refused(`missing or cyclic owner parent: ${owner.id} -> ${parent}`);
      seen.add(parent);
      parent = byId.get(parent)!.parent;
    }
  }
  validateCapabilityOwners(root, owners, config, inputs);
  return owners;
}
