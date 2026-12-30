import { isDeepStrictEqual as same } from 'node:util';
import { Refused, fileBytes, jsonText } from '../filesystem/filesystem.service.js';
import { configurationForAnswers } from '../planning/configuration.mapper.js';
import { answerValue, expandAnswers } from '../inspection/question-answers.service.js';
import type { AnswersDocument, FrameworkConfig } from '../framework.types.js';
import {
  CONFIGURATION_ENTRYPOINT as entry,
  parsed,
  topicFields,
  validateProfile,
} from './configuration-schema.service.js';
import { merge } from './configuration-values.service.js';
import type {
  ConfigurationScope,
  ConfigurationDecision,
  ResolvedRepositoryConfiguration,
} from './configuration.types.js';
import type { PendingPolicy } from './context-policy.service.js';

const combine = (a: Record<string, unknown>, b: Record<string, unknown>) =>
  merge(a, b, { source: 'reviewed configuration edit', layer: 'explicit' }, {});
const directory = '.stavel-config/';

export function policyChanges(
  answers: AnswersDocument,
  before: ResolvedRepositoryConfiguration,
  scope: string,
  pending?: PendingPolicy,
) {
  const explicit = expandAnswers(answers).configuration ?? { schemaVersion: 1 };
  const named = Object.fromEntries(
    Object.entries(answers.answers)
      .filter(
        ([id]) =>
          id.startsWith('documentation.naming.') ||
          [
            'source.naming.identifierCase',
            'source.languages',
            'source.scopes',
            'verification.testPlacement',
            'verification.testLayout',
          ].includes(id),
      )
      .map(([id, answer]) => [id, answerValue(answer)]),
  );
  if (Object.keys(named).length) {
    const mapped = configurationForAnswers(
      before.config,
      { answers: {}, alignment: answers.alignment },
      named,
    );
    if (Object.keys(named).some((id) => id.startsWith('documentation.naming.'))) {
      if (
        explicit.documentation?.naming &&
        !same(explicit.documentation.naming, mapped.documentation?.naming)
      )
        throw new Refused('Choose one consistent documentation naming policy');
      explicit.documentation = { ...explicit.documentation, naming: mapped.documentation?.naming };
    }
    for (const [id, key] of [
      ['source.languages', 'languages'],
      ['source.scopes', 'scopes'],
      ['source.naming.identifierCase', 'naming'],
    ] as const)
      if (Object.hasOwn(named, id)) {
        if (
          explicit.source?.[key] !== undefined &&
          !same(explicit.source[key], mapped.source?.[key])
        )
          throw new Refused('Conflicting source selection');
        explicit.source = { ...explicit.source, [key]: mapped.source?.[key] };
      }
    if (
      named['verification.testLayout'] !== undefined ||
      (named['verification.testPlacement'] !== undefined &&
        named['verification.testPlacement'] !== 'profile-default')
    ) {
      if (explicit.testing && !same(explicit.testing, mapped.testing))
        throw new Refused('Conflicting testing placement');
      explicit.testing = mapped.testing;
    }
  }
  const retirement = explicit.workflow?.stories;
  if (retirement !== undefined) {
    const previous = before.config.workflow?.stories;
    if (
      !previous ||
      !['always', 'never'].includes(previous.generation) ||
      retirement?.generation !== 'never' ||
      Object.keys(retirement).some((k) => !['generation', 'template'].includes(k)) ||
      (retirement.template !== undefined && retirement.template !== previous.template) ||
      Object.keys(explicit).some((k) => !['schemaVersion', 'workflow'].includes(k)) ||
      Object.keys(explicit.workflow!).length !== 1 ||
      Object.keys(answers.answers).length ||
      pending
    )
      throw new Refused(
        'Only an isolated decline of an existing always story preference is supported',
      );
    if (previous.generation === 'never') return {};
    explicit.workflow!.stories = { ...previous, generation: 'never' };
  }
  const { schemaVersion: _version, ...fields } = validateProfile(
    { schemaVersion: 1, ...(explicit as Partial<FrameworkConfig>) },
    'config edit',
    true,
  );
  const workflow = fields.workflow ?? {};
  if (
    Object.keys(fields).some((k) => ['id', 'version', 'configuration'].includes(k)) ||
    Object.keys(workflow).some((k) =>
      [
        'work',
        'workRegistry',
        'scopes',
        'gitProtection',
        'definitions',
        'amendments',
        'status',
        'packets',
        'phases',
        'modes',
      ].includes(k),
    ) ||
    workflow.context?.pending !== undefined ||
    fields.philosophies?.packs.length
  )
    throw new Refused(
      'Use the owning operation for storage, scope declarations, controls, packs or baseline changes',
    );
  const prior = before.config;
  const review = workflow.review as Record<string, unknown> | undefined;
  const priorReview = prior.workflow?.review as Record<string, unknown> | undefined;
  if (
    (review?.allowTaskException === true && priorReview?.allowTaskException !== true) ||
    (review?.design !== undefined &&
      review.design !== priorReview?.design &&
      review.design !== 'required-for-substantial')
  )
    throw new Refused('Require a protected policy amendment for review relaxation');
  if (fields.documentation?.roots && !same(fields.documentation.roots, prior.documentation?.roots))
    throw new Refused('Review inbound links and use a checked documentation relocation separately');
  if (fields.philosophies) {
    const current = prior.philosophies;
    if (current?.packs.length) fields.philosophies.packs = structuredClone(current.packs);
    const proposed = fields.philosophies.concepts?.bindings;
    if (proposed) {
      const previous = current?.concepts?.bindings ?? [];
      const additions = new Set(proposed.map((b) => b.id));
      if (proposed.some((b) => b.scope !== scope && !previous.some((p) => same(p, b))))
        throw new Refused('Binding outside reviewed scope');
      fields.philosophies.concepts!.bindings = [
        ...previous.filter((b) => !additions.has(b.id)),
        ...proposed,
      ];
    }
  }
  if (pending)
    fields.workflow = { ...workflow, context: { schemaVersion: 1, ...workflow.context, pending } };
  if (scope === 'repository') return fields;
  const { philosophies, ...local } = fields;
  if (
    philosophies &&
    Object.keys(philosophies.concepts ?? {}).some((k) => !['schemaVersion', 'bindings'].includes(k))
  )
    throw new Refused('Use repository authority for concept policy');
  if (!Object.keys(local).length) return fields;
  const scopes = structuredClone((prior.workflow?.scopes ?? []) as ConfigurationScope[]);
  const matches = scopes.filter((s) => s.id === scope || s.path === scope);
  if (matches.length !== 1)
    throw new Refused('Choose an exact existing configuration scope for policy changes');
  const selected = matches[0];
  selected.configuration = combine({ ...selected.configuration }, local) as FrameworkConfig;
  return { ...(philosophies ? { philosophies } : {}), workflow: { scopes } };
}

/** Modify only the selected authority. Unselected files and the baseline remain byte-identical. */
export function configurationFiles(
  before: ResolvedRepositoryConfiguration,
  fields: Partial<FrameworkConfig>,
  decisions: ConfigurationDecision[],
  optIn?: boolean,
) {
  const changed = !same(before.decisions, decisions);
  if (changed && before.decisionSchema !== 2 && !optIn)
    throw new Refused(
      'Review schema 2 compatibility and explicitly select --decisions-v2 before writing question metadata',
    );
  const files = new Map<string, Buffer>();
  const read = (name: string) => {
    const bytes = fileBytes(before.root, name);
    if (!bytes) throw new Refused('Missing selected topic ' + name);
    return parsed(bytes, name);
  };
  const write = (name: string, record: unknown, original?: unknown) => {
    if (!same(record, original)) files.set(name, Buffer.from(jsonText(record)));
  };
  if (before.kind === 'legacy-root') {
    if (changed)
      throw new Refused(
        'Migrate legacy root configuration to directory topics before recording question decisions',
      );
    const name = 'stavel.config.json',
      prior = read(name);
    write(name, combine(prior, { ...fields }), prior);
    return files;
  }
  const existing = before.kind === 'configured-directory' ? read(entry) : undefined;
  const topics = { ...before.layout?.topics };
  for (const [topic, keys] of Object.entries(topicFields)) {
    const update = Object.fromEntries(Object.entries(fields).filter(([k]) => keys.includes(k)));
    if (!Object.keys(update).length && !(topic === 'decisions' && changed)) continue;
    const path = directory + (topics[topic] ?? topic + '.config.json');
    if (!topics[topic] && fileBytes(before.root, path))
      throw new Refused('Refuse to adopt an unreferenced topic ' + path);
    const prior = topics[topic] ? read(path) : undefined;
    const next =
      topic === 'decisions'
        ? { ...prior, schemaVersion: 2, decisions }
        : combine(prior ?? { schemaVersion: 1 }, update);
    write(path, next, prior);
    topics[topic] ??= topic + '.config.json';
  }
  if (files.size) write(entry, { schemaVersion: 1, ...existing, topics }, existing);
  return files;
}
