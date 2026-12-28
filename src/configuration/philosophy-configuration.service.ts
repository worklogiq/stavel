import { validateConceptPolicy } from '../philosophies/concept-policy.service.js';
import { Refused, validateDestinations } from '../filesystem/filesystem.service.js';
import {
  philosophyMarkdownPath,
  validateProvider,
  validatePackDirectory,
  validatePhilosophyIdentity,
} from '../philosophies/manifest-validation.service.js';
import type { PhilosophyConfiguration } from '../philosophies/philosophy-packs.types.js';

function record(value: unknown, allowed: string[], label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Refused(`${label} must be an object`);
  const result = value as Record<string, unknown>;
  if (Object.keys(result).some((key) => !allowed.includes(key)))
    throw new Refused(`${label} contains unsupported fields`);
  return result;
}

function boundedList(value: unknown, label: string, empty = false): unknown[] {
  if (!Array.isArray(value) || (!empty && !value.length) || value.length > 256)
    throw new Refused(`${label} must be a bounded explicit array`);
  return value;
}

/** Validate declarative intent without acquisition or acceptance-state fields. */
export function validatePhilosophyConfiguration(value: unknown): PhilosophyConfiguration {
  const policy = record(value, ['packs', 'concepts'], 'philosophies');
  if (policy.concepts !== undefined) validateConceptPolicy(policy.concepts);
  const packs = boundedList(policy.packs, 'philosophies.packs', true);
  const ids = new Set<string>();
  const targets: string[] = [];
  for (const candidate of packs) {
    const pack = record(
      candidate,
      ['id', 'source', 'selections', 'profiles'],
      'philosophy pack policy',
    );
    const id = validatePhilosophyIdentity(pack.id, 'configured pack id');
    if (ids.has(id)) throw new Refused(`duplicate configured philosophy pack: ${id}`);
    ids.add(id);
    const source = record(
      pack.source,
      ['repository', 'ref', 'provider', 'directory'],
      'philosophy source policy',
    );
    if (source.provider !== undefined) validateProvider(source.provider as string);
    if (source.directory !== undefined) validatePackDirectory(source.directory as string);
    if (
      typeof source.repository !== 'string' ||
      !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(source.repository) ||
      typeof source.ref !== 'string' ||
      !source.ref.trim() ||
      source.ref.length > 1024 ||
      /[\x00-\x20\x7f]/.test(source.ref) ||
      source.ref.startsWith('-')
    )
      throw new Refused(`invalid configured philosophy source: ${id}`);
    const selected = new Set<string>();
    const selections = boundedList(pack.selections, 'philosophy selections', true);
    const profiles =
      pack.profiles === undefined
        ? []
        : boundedList(pack.profiles, 'philosophy profiles', true).map((id) =>
            validatePhilosophyIdentity(id, 'configured profile id'),
          );
    if (new Set(profiles).size !== profiles.length)
      throw new Refused('duplicate configured profile');
    if (!selections.length && !profiles.length)
      throw new Refused('philosophy policy requires documents or profiles');
    for (const entry of selections) {
      const selection = record(entry, ['id', 'target', 'templatePath'], 'philosophy selection');
      const document = validatePhilosophyIdentity(selection.id, 'configured document id');
      if (selected.has(document)) throw new Refused(`duplicate configured document: ${document}`);
      selected.add(document);
      targets.push(philosophyMarkdownPath(selection.target, 'configured canonical target'));
      if (selection.templatePath !== undefined)
        philosophyMarkdownPath(selection.templatePath, 'configured authored template');
    }
  }
  validateDestinations(targets);
  return structuredClone(value) as PhilosophyConfiguration;
}
