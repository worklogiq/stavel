import { Refused, relativeName, validateDestinations } from '../filesystem/filesystem.service.js';
import type { PhilosophyPackDocument, PhilosophyPackManifest } from './philosophy-packs.types.js';
import { validateProfile } from '../configuration/configuration-schema.service.js';
import type { FrameworkConfig } from '../framework.types.js';

const identityPattern = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/;
export function validatePackDirectory(value: string): string {
  if (
    typeof value !== 'string' ||
    relativeName(value) !== value ||
    value !== value.normalize('NFC') ||
    /[\\%?#<>"|*\x00-\x1f\x7f]/.test(value) ||
    value.length > 512 ||
    value.split('/').length > 24 ||
    value
      .split('/')
      .some(
        (p) =>
          /^(?:\.git|\.stavel-empty-hooks|con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(p) ||
          /[. ]$/.test(p),
      )
  )
    throw new Refused('Invalid pack directory');
  return value;
}
export function validateProvider(value: string) {
  if (
    typeof value !== 'string' ||
    value.length > 253 ||
    !value.split('.').every((p) => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(p))
  )
    throw new Refused('Invalid pack provider host');
  return value;
}
const versionNumber = '(?:0|[1-9][0-9]*)';
const prereleasePart = '(?:0|[1-9][0-9]*|[0-9]*[A-Za-z-][0-9A-Za-z-]*)';
const semanticVersionPattern = new RegExp(
  `^${versionNumber}\\.${versionNumber}\\.${versionNumber}` +
    `(?:-${prereleasePart}(?:\\.${prereleasePart})*)?(?:\\+[0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*)?$`,
);

function record(value: unknown, fields: string[], source: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Refused(`expected philosophy pack object: ${source}`);
  const result = value as Record<string, unknown>;
  const unknown = Object.keys(result).filter((key) => !fields.includes(key));
  if (unknown.length)
    throw new Refused(`unsupported philosophy pack fields at ${source}: ${unknown.join(', ')}`);
  return result;
}

function nonemptyText(value: unknown, source: string): string {
  if (typeof value !== 'string' || !value.trim() || /[\u0000-\u0008\u000b\u000c]/.test(value))
    throw new Refused(`expected nonempty philosophy pack text: ${source}`);
  return value;
}

export function validatePhilosophyIdentity(value: unknown, source: string): string {
  if (typeof value !== 'string' || !identityPattern.test(value))
    throw new Refused(`invalid stable identity at ${source}`);
  return value;
}

export function validatePhilosophyVersion(value: unknown): string {
  const version = nonemptyText(value, 'version');
  if (!semanticVersionPattern.test(version))
    throw new Refused('invalid philosophy pack semantic version');
  return version;
}

function stringList(value: unknown, source: string): string[] {
  if (!Array.isArray(value)) throw new Refused(`expected philosophy pack string array: ${source}`);
  const values = value.map((item, index) => nonemptyText(item, `${source}[${index}]`));
  if (new Set(values).size !== values.length) throw new Refused(`duplicate values at ${source}`);
  return values;
}

export function philosophyMarkdownPath(value: unknown, source: string): string {
  const name = relativeName(nonemptyText(value, source));
  if (
    name !== value ||
    name !== name.normalize('NFC') ||
    !/\.md$/i.test(name) ||
    /[%?#<>"|*\u0000-\u001f\u007f]/.test(name) ||
    name.length > 1024 ||
    name.split('/').length > 32 ||
    name
      .split('/')
      .some(
        (piece) =>
          /[. ]$/.test(piece) || /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(piece),
      )
  )
    throw new Refused(
      `expected portable root-relative Markdown path at ${source}: ${String(value)}`,
    );
  return name;
}

function majors(input: unknown, concepts = false) {
  if (input === undefined) return;
  if (
    !input ||
    typeof input !== 'object' ||
    Array.isArray(input) ||
    Object.keys(input).length > 256
  )
    throw new Refused('Invalid philosophy dependency or concept versions');
  return Object.fromEntries(
    Object.entries(input).map(([id, version]) => {
      validatePhilosophyIdentity(id, 'requirement');
      if (!Number.isSafeInteger(version) || version < 1 || (concepts && version !== 1))
        throw new Refused('Unsupported concept or subject major');
      return [id, version];
    }),
  );
}

function document(value: unknown, index: number, v2: boolean): PhilosophyPackDocument {
  const source = `documents[${index}]`;
  const result = record(
    value,
    [
      'id',
      'path',
      'subjects',
      'applicability',
      'supportingDocuments',
      ...(v2 ? ['governing', 'concepts', 'requires', 'major'] : []),
    ],
    source,
  );
  const name = philosophyMarkdownPath(result.path, `${source}.path`);
  const supportingDocuments = stringList(
    result.supportingDocuments,
    `${source}.supportingDocuments`,
  ).map((item) => philosophyMarkdownPath(item, `${source}.supportingDocuments`));
  validateDestinations([name, ...supportingDocuments]);
  if (result.governing !== undefined && typeof result.governing !== 'boolean')
    throw new Refused('Expected governing candidate boolean');
  if (
    result.major !== undefined &&
    (!Number.isSafeInteger(result.major) || (result.major as number) < 1)
  )
    throw new Refused('Invalid subject major');
  return {
    ...(result.major !== undefined ? { major: result.major as number } : {}),
    ...(result.governing !== undefined ? { governing: result.governing } : {}),
    ...(result.concepts !== undefined
      ? { concepts: majors(result.concepts, true) as Record<string, 1> }
      : {}),
    ...(result.requires !== undefined ? { requires: majors(result.requires) } : {}),
    id: validatePhilosophyIdentity(result.id, `${source}.id`),
    path: name,
    subjects: stringList(result.subjects, `${source}.subjects`),
    applicability: stringList(result.applicability, `${source}.applicability`),
    supportingDocuments,
  };
}

export function validatePhilosophyPackManifest(value: unknown): PhilosophyPackManifest {
  const v2 = (value as { schemaVersion?: unknown })?.schemaVersion === 2;
  const result = record(
    value,
    [
      'schemaVersion',
      'id',
      'version',
      'ownership',
      'documents',
      'profiles',
      ...(v2 ? ['selectionProfiles', 'guidance'] : []),
    ],
    'manifest',
  );
  if (!v2 && result.schemaVersion !== 1)
    throw new Refused('unsupported philosophy pack schemaVersion');
  const version = validatePhilosophyVersion(result.version);
  const ownership = record(result.ownership, ['notice', 'license'], 'ownership');
  if (!Array.isArray(result.documents) || result.documents.length > 256)
    throw new Refused('philosophy pack requires a bounded documents array');
  if (v2) nonemptyText(ownership.license, 'v2 ownership.license');
  const documents = result.documents.map((v, i) => document(v, i, v2));
  let profiles: PhilosophyPackManifest['profiles'];
  if (result.profiles !== undefined) {
    if (!Array.isArray(result.profiles) || result.profiles.length > 256)
      throw new Refused('philosophy profiles must be a bounded array');
    profiles = result.profiles.map((item, index) => {
      const profile = record(
        item,
        ['id', 'configuration', ...(v2 ? ['requires'] : [])],
        'profiles[' + index + ']',
      );
      const configuration = validateProfile(
        profile.configuration as FrameworkConfig,
        `philosophy profile ${index}`,
        true,
      );
      if (
        configuration.philosophies !== undefined ||
        configuration.id !== undefined ||
        configuration.version !== undefined
      )
        throw new Refused(
          'philosophy profile fragments cannot select sources or replace baseline identity',
        );
      return {
        id: validatePhilosophyIdentity(profile.id, 'profile id'),
        configuration,
        ...(profile.requires === undefined ? {} : { requires: majors(profile.requires) }),
      };
    });
    if (new Set(profiles.map((item) => item.id)).size !== profiles.length)
      throw new Refused('duplicate philosophy profile identity');
  }
  if (!documents.length && !profiles?.length)
    throw new Refused('philosophy pack requires documents or profiles');
  const ids = documents.map((item) => item.id);
  for (const item of [...documents, ...(profiles ?? [])])
    for (const requirement of Object.keys(item.requires ?? {}))
      if (!ids.includes(requirement))
        throw new Refused('Unknown subject dependency: ' + requirement);
  if (new Set(ids).size !== ids.length) throw new Refused('duplicate philosophy document identity');
  validateDestinations(documents.map((item) => item.path));
  const paths = [...new Set(documents.flatMap((item) => [item.path, ...item.supportingDocuments]))];
  validateDestinations(paths);
  if (paths.length > 2048) throw new Refused('philosophy pack closure exceeds 2048 files');
  return {
    schemaVersion: v2 ? 2 : 1,
    ...extensions(result, ids, profiles?.map((p) => p.id) ?? []),
    id: validatePhilosophyIdentity(result.id, 'id'),
    version,
    ownership: {
      notice: nonemptyText(ownership.notice, 'ownership.notice'),
      ...(ownership.license === undefined
        ? {}
        : { license: nonemptyText(ownership.license, 'ownership.license') }),
    },
    documents,
    ...(profiles === undefined ? {} : { profiles }),
  };
}

function extensions(result: Record<string, unknown>, ids: string[], controls: string[]) {
  const out: Pick<PhilosophyPackManifest, 'guidance' | 'selectionProfiles'> = {};
  if (result.selectionProfiles !== undefined) {
    if (!Array.isArray(result.selectionProfiles) || result.selectionProfiles.length > 256)
      throw new Refused('Invalid selection profiles');
    const seen = new Set<string>();
    out.selectionProfiles = result.selectionProfiles.map((value) => {
      const p = record(value, ['id', 'include', 'omit', 'inherits'], 'selection profile');
      const id = validatePhilosophyIdentity(p.id, 'selection profile');
      if (seen.has(id)) throw new Refused('Duplicate selection profile');
      seen.add(id);
      const include = stringList(p.include, 'include'),
        omit = stringList(p.omit, 'omit');
      if ([...include, ...omit].some((key) => !ids.includes(key)))
        throw new Refused('Unknown selection profile subject');
      return { id, include, omit, inherits: stringList(p.inherits, 'inherits') };
    });
    for (const profile of out.selectionProfiles) expandSelection(out.selectionProfiles, profile.id);
  }
  if (result.guidance !== undefined) {
    const g = record(result.guidance, ['schemaVersion', 'publisher', 'changes'], 'pack guidance');
    if (g.schemaVersion !== 1 || !Array.isArray(g.changes) || g.changes.length > 256)
      throw new Refused('Invalid pack guidance version or changes');
    const p = record(g.publisher, ['provider', 'repository', 'directory'], 'publisher');
    const provider = validateProvider(p.provider as string);
    const repository = nonemptyText(p.repository, 'publisher repository');
    if (!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repository))
      throw new Refused('Invalid publisher');
    const publisher = {
      provider,
      repository,
      ...(p.directory === undefined
        ? {}
        : { directory: validatePackDirectory(p.directory as string) }),
    };
    const seen = new Set<string>();
    out.guidance = {
      schemaVersion: 1,
      publisher,
      changes: g.changes.map((value) => {
        const c = record(
          value,
          ['route', 'id', 'subject', 'summary', 'renamedFrom'],
          'pack change',
        );
        const id = validatePhilosophyIdentity(c.id, 'change');
        const subject = validatePhilosophyIdentity(c.subject, 'subject');
        if (
          seen.has(id) ||
          !(
            (c.route === 'pack' && ids.includes(subject)) ||
            (c.route === 'configuration' && controls.includes(subject))
          )
        )
          throw new Refused('Duplicate or unbound pack guidance route');
        seen.add(id);
        return {
          id,
          subject,
          route: c.route,
          summary: nonemptyText(c.summary, 'summary'),
          ...(c.renamedFrom === undefined
            ? {}
            : { renamedFrom: validatePhilosophyIdentity(c.renamedFrom, 'prior identity') }),
        };
      }),
    };
  }
  return out;
}

export function expandSelection(profiles: PhilosophyPackManifest['selectionProfiles'], id: string) {
  const include = new Set<string>(),
    omit = new Set<string>(),
    seen = new Set<string>(),
    stack = new Set<string>();
  function visit(key: string) {
    if (stack.has(key)) throw new Refused('Cyclic selection profile');
    if (seen.has(key)) return;
    const profile = profiles?.find((p) => p.id === key);
    if (!profile) throw new Refused('Unknown selection profile ' + key);
    stack.add(key);
    profile.inherits.forEach(visit);
    stack.delete(key);
    seen.add(key);
    profile.include.forEach((s) => include.add(s));
    profile.omit.forEach((s) => omit.add(s));
  }
  visit(id);
  return { ids: [...include].filter((s) => !omit.has(s)).sort(), omit: [...omit].sort() };
}
