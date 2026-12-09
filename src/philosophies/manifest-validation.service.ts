import { Refused, relativeName, validateDestinations } from '../filesystem/filesystem.service.js';
import type { PhilosophyPackDocument, PhilosophyPackManifest } from './philosophy-packs.types.js';
import { validateProfile } from '../configuration/configuration-schema.service.js';
import type { FrameworkConfig } from '../framework.types.js';

const identityPattern = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/;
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

function document(value: unknown, index: number): PhilosophyPackDocument {
  const source = `documents[${index}]`;
  const result = record(
    value,
    ['id', 'path', 'subjects', 'applicability', 'supportingDocuments'],
    source,
  );
  const name = philosophyMarkdownPath(result.path, `${source}.path`);
  const supportingDocuments = stringList(
    result.supportingDocuments,
    `${source}.supportingDocuments`,
  ).map((item) => philosophyMarkdownPath(item, `${source}.supportingDocuments`));
  validateDestinations([name, ...supportingDocuments]);
  return {
    id: validatePhilosophyIdentity(result.id, `${source}.id`),
    path: name,
    subjects: stringList(result.subjects, `${source}.subjects`),
    applicability: stringList(result.applicability, `${source}.applicability`),
    supportingDocuments,
  };
}

export function validatePhilosophyPackManifest(value: unknown): PhilosophyPackManifest {
  const result = record(
    value,
    ['schemaVersion', 'id', 'version', 'ownership', 'documents', 'profiles'],
    'manifest',
  );
  if (result.schemaVersion !== 1) throw new Refused('unsupported philosophy pack schemaVersion');
  const version = validatePhilosophyVersion(result.version);
  const ownership = record(result.ownership, ['notice', 'license'], 'ownership');
  if (!Array.isArray(result.documents) || result.documents.length > 256)
    throw new Refused('philosophy pack requires a bounded documents array');
  const documents = result.documents.map(document);
  let profiles: PhilosophyPackManifest['profiles'];
  if (result.profiles !== undefined) {
    if (!Array.isArray(result.profiles) || result.profiles.length > 256)
      throw new Refused('philosophy profiles must be a bounded array');
    profiles = result.profiles.map((item, index) => {
      const profile = record(item, ['id', 'configuration'], `profiles[${index}]`);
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
      return { id: validatePhilosophyIdentity(profile.id, 'profile id'), configuration };
    });
    if (new Set(profiles.map((item) => item.id)).size !== profiles.length)
      throw new Refused('duplicate philosophy profile identity');
  }
  if (!documents.length && !profiles?.length)
    throw new Refused('philosophy pack requires documents or profiles');
  const ids = documents.map((item) => item.id);
  if (new Set(ids).size !== ids.length) throw new Refused('duplicate philosophy document identity');
  validateDestinations(documents.map((item) => item.path));
  const paths = [...new Set(documents.flatMap((item) => [item.path, ...item.supportingDocuments]))];
  validateDestinations(paths);
  if (paths.length > 2048) throw new Refused('philosophy pack closure exceeds 2048 files');
  return {
    schemaVersion: 1,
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
