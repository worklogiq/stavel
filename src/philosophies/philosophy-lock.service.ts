import {
  contained,
  digest,
  fileBytes,
  Refused,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import fs from 'node:fs';
import { checkScope, insist, list, fields, stringValue } from './concept-policy.service.js';
import path from 'node:path';
import {
  philosophyMarkdownPath,
  validatePhilosophyIdentity,
  validatePhilosophyVersion,
  validatePackDirectory,
  validateProvider,
} from './manifest-validation.service.js';
import type {
  LockedPhilosophyPack,
  PhilosophyConsumerLock,
  PhilosophyPackSource,
  LockedPhilosophyProfile,
} from './philosophy-planning.types.js';

export const philosophyLockPath = '.stavel-config/philosophies.lock.json';
export const philosophyCacheRoot = 'tools/vendor/philosophies';
const hashPattern = /^[a-f0-9]{64}$/;

function record(value: unknown, fields: string[], source: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Refused(`expected philosophy lock object: ${source}`);
  const result = value as Record<string, unknown>;
  if (Object.keys(result).some((key) => !fields.includes(key)))
    throw new Refused(`unsupported philosophy lock fields: ${source}`);
  return result;
}

function text(value: unknown, source: string): string {
  if (typeof value !== 'string' || !value.trim() || /[\u0000-\u001f]/.test(value))
    throw new Refused(`expected philosophy lock text: ${source}`);
  return value;
}

export function philosophyHash(value: unknown, source: string): string {
  const hash = text(value, source);
  if (!hashPattern.test(hash)) throw new Refused(`invalid philosophy SHA-256: ${source}`);
  return hash;
}

export function validatePhilosophySource(value: unknown): PhilosophyPackSource {
  const source = record(
    value,
    ['repository', 'ref', 'revision', 'directory', 'provider'],
    'source',
  );
  const repository = text(source.repository, 'source.repository');
  const ref = text(source.ref, 'source.ref');
  const revision = text(source.revision, 'source.revision');
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository))
    throw new Refused('philosophy source repository must be an owner/repository identity');
  if (ref.length > 256 || ref.startsWith('-')) throw new Refused('unsafe philosophy source ref');
  if (!/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(revision))
    throw new Refused('philosophy source needs a full immutable Git revision');
  return {
    repository,
    ref,
    revision,
    ...(source.directory === undefined
      ? {}
      : { directory: validatePackDirectory(source.directory as string) }),
    ...(source.provider === undefined
      ? {}
      : { provider: validateProvider(source.provider as string) }),
  };
}

function profilePin(item: unknown, id: string): LockedPhilosophyProfile {
  const profile = record(
    item,
    ['id', 'version', 'source', 'manifestSha256', 'cachePath'],
    'profile pin',
  );
  const manifestSha256 = philosophyHash(profile.manifestSha256, 'profile manifestSha256');
  const cachePath = `${philosophyCacheRoot}/${id}/${manifestSha256}`;
  if (profile.cachePath !== cachePath)
    throw new Refused('profile cache path does not match its identity');
  return {
    id: validatePhilosophyIdentity(profile.id, 'locked profile id'),
    version: validatePhilosophyVersion(profile.version),
    source: validatePhilosophySource(profile.source),
    manifestSha256,
    cachePath,
  };
}

function packRecord(value: unknown, v2 = false): LockedPhilosophyPack {
  const pack = record(
    value,
    [
      'id',
      'version',
      'source',
      'manifestSha256',
      'cachePath',
      'contentHashes',
      'selections',
      'profiles',
      ...(v2 ? ['retained', 'omissions', 'selectionProfile', 'kindMappings'] : []),
    ],
    'pack',
  );
  const id = validatePhilosophyIdentity(pack.id, 'locked pack id');
  const manifestSha256 = philosophyHash(pack.manifestSha256, 'manifestSha256');
  const cachePath = `${philosophyCacheRoot}/${id}/${manifestSha256}`;
  if (pack.cachePath !== cachePath)
    throw new Refused('philosophy cache path does not match its identity');
  if (
    !pack.contentHashes ||
    typeof pack.contentHashes !== 'object' ||
    Array.isArray(pack.contentHashes)
  )
    throw new Refused('philosophy contentHashes must be a file/hash map');
  const contentHashes = Object.fromEntries(
    Object.entries(pack.contentHashes).map(([name, hash]) => [
      philosophyMarkdownPath(name, 'locked content path'),
      philosophyHash(hash, name),
    ]),
  );
  if (Object.keys(contentHashes).length > 2048)
    throw new Refused('invalid philosophy closure file count');
  validateDestinations(Object.keys(contentHashes));
  if (!Array.isArray(pack.selections) || pack.selections.length > 256)
    throw new Refused('philosophy lock requires bounded selections');
  const selections = pack.selections.map((value) => {
    const selection = record(
      value,
      ['id', 'target', 'managedSha256', ...(v2 ? ['authoredSha256'] : [])],
      'selection',
    );
    return {
      id: validatePhilosophyIdentity(selection.id, 'locked selection id'),
      target: philosophyMarkdownPath(selection.target, 'locked target'),
      managedSha256: philosophyHash(selection.managedSha256, 'managedSha256'),
      ...(selection.authoredSha256 === undefined
        ? {}
        : { authoredSha256: philosophyHash(selection.authoredSha256, 'authoredSha256') }),
    };
  });
  if (new Set(selections.map((selection) => selection.id)).size !== selections.length)
    throw new Refused('duplicate philosophy lock selection');
  let profiles: LockedPhilosophyProfile[] | undefined;
  if (pack.profiles !== undefined) {
    if (!Array.isArray(pack.profiles) || pack.profiles.length > 256)
      throw new Refused('locked profiles must be a bounded array');
    profiles = pack.profiles.map((item) => {
      return profilePin(item, id);
    });
    if (new Set(profiles.map((item) => item.id)).size !== profiles.length)
      throw new Refused('duplicate locked profile');
  }
  if (!selections.length && !profiles?.length)
    throw new Refused('philosophy lock requires documents or profiles');
  if (selections.length && !Object.keys(contentHashes).length)
    throw new Refused('document philosophy closure cannot be empty');
  const extras: Partial<LockedPhilosophyPack> = {};
  const consumed = new Set<string>();
  if (pack.retained !== undefined) {
    const groups = list(pack.retained as LockedPhilosophyPack['retained'], 'retained subjects');
    extras.retained = groups.map((group) => {
      fields(
        group,
        ['ids', 'version', 'source', 'manifestSha256', 'cachePath', 'contentHashes'],
        'subject pin',
      );
      const { ids, ...pin } = group;
      insist(
        list(ids, 'pin IDs').length &&
          ids.every((key) => !consumed.has(key) && selections.some((s) => s.id === key)) &&
          new Set(ids).size === ids.length,
        'Invalid or overlapping retained selection',
      );
      ids.forEach((key) => consumed.add(key));
      const checked = packRecord({
        ...pin,
        id,
        selections: selections
          .filter((s) => ids.includes(s.id))
          .map(({ id, target, managedSha256 }) => ({ id, target, managedSha256 })),
      });
      return {
        ids,
        version: checked.version,
        source: checked.source,
        manifestSha256: checked.manifestSha256,
        cachePath: checked.cachePath,
        contentHashes: checked.contentHashes,
      };
    });
    insist(consumed.size < selections.length, 'No selection under primary pin');
  }
  if (pack.selectionProfile !== undefined) {
    extras.selectionProfile = profilePin(pack.selectionProfile, id);
  }
  if (pack.omissions !== undefined)
    extras.omissions = validatedOmissions(pack.omissions as LockedPhilosophyPack['omissions']);
  if (pack.kindMappings !== undefined)
    extras.kindMappings = validatedMappings(pack.kindMappings as Record<string, string>);
  const publisher = validatePhilosophySource(pack.source);
  for (const pin of [
    ...(extras.retained ?? []),
    ...(profiles ?? []),
    ...(extras.selectionProfile ? [extras.selectionProfile] : []),
  ]) {
    if (
      pin.source.repository !== publisher.repository ||
      pin.source.directory !== publisher.directory ||
      (pin.source.provider ?? 'github.com') !== (publisher.provider ?? 'github.com')
    )
      throw new Refused('Conflicting locked publisher lineage');
  }
  return {
    ...extras,
    id,
    version: validatePhilosophyVersion(pack.version),
    source: validatePhilosophySource(pack.source),
    manifestSha256,
    cachePath,
    contentHashes,
    selections,
    ...(profiles === undefined ? {} : { profiles }),
  };
}

export function validatedMappings(mappings: Record<string, string>) {
  insist(
    mappings && typeof mappings === 'object' && !Array.isArray(mappings),
    'Invalid kind mappings',
  );
  for (const [kind, result] of Object.entries(mappings)) {
    validatePhilosophyIdentity(kind, 'filename kind');
    insist(result === 'philosophy', 'Unsupported philosophy kind mapping');
  }
  return mappings;
}
export function validatedOmissions(values: LockedPhilosophyPack['omissions']) {
  return list(values, 'omissions').map((o) => {
    fields(o, ['scope', 'reason', 'id'], 'pack omission');
    checkScope(o.scope);
    validatePhilosophyIdentity(o.id, 'omitted subject');
    insist(stringValue(o.reason), 'Require explicit omission reason');
    return o;
  });
}
export function pinFor(pack: LockedPhilosophyPack, id: string) {
  return pack.retained?.find((group) => group.ids.includes(id)) ?? pack;
}

export function readPhilosophyLock(root: string): PhilosophyConsumerLock {
  assertPhilosophyPathCase(root, philosophyLockPath);
  return parsePhilosophyLock(fileBytes(root, philosophyLockPath));
}

/** The same strict parser validates actual and sealed pending lock bytes. */
export function parsePhilosophyLock(bytes: Buffer | null): PhilosophyConsumerLock {
  if (!bytes) return { schemaVersion: 1, packs: [] };
  if (bytes.length > 1024 * 1024) throw new Refused('philosophy lock exceeds byte limit');
  if (!Buffer.from(bytes.toString('utf8')).equals(bytes))
    throw new Refused('philosophy lock is not valid UTF-8');
  let value: unknown;
  try {
    value = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
  } catch {
    throw new Refused('cannot read philosophy lock JSON');
  }
  const lock = record(value, ['schemaVersion', 'packs', 'pinModel'], 'lock');
  const v2 = lock.schemaVersion === 2 && lock.pinModel === 'subjects';
  if (
    (!v2 && (lock.schemaVersion !== 1 || lock.pinModel !== undefined)) ||
    !Array.isArray(lock.packs) ||
    lock.packs.length > 256
  )
    throw new Refused('unsupported philosophy consumer lock');
  const packs = lock.packs.map((p) => packRecord(p, v2));
  if (new Set(packs.map((pack) => pack.id)).size !== packs.length)
    throw new Refused('duplicate philosophy lock pack');
  validateDestinations(
    packs.flatMap((pack) => pack.selections.map((selection) => selection.target)),
  );
  return v2 ? { schemaVersion: 2, pinModel: 'subjects', packs } : { schemaVersion: 1, packs };
}

export function comparePhilosophyVersions(left: string, right: string): number {
  const parts = (value: string) => validatePhilosophyVersion(value).split('+')[0].split('-');
  const [leftCore, ...leftSuffix] = parts(left);
  const [rightCore, ...rightSuffix] = parts(right);
  const leftNumbers = leftCore.split('.').map(BigInt);
  const rightNumbers = rightCore.split('.').map(BigInt);
  for (let index = 0; index < 3; index++)
    if (leftNumbers[index] !== rightNumbers[index])
      return leftNumbers[index] < rightNumbers[index] ? -1 : 1;
  const a = leftSuffix.join('-');
  const b = rightSuffix.join('-');
  if (a === b) return 0;
  if (!a || !b) return a ? -1 : 1;
  const leftIdentifiers = a.split('.');
  const rightIdentifiers = b.split('.');
  for (let index = 0; index < Math.max(leftIdentifiers.length, rightIdentifiers.length); index++) {
    const first = leftIdentifiers[index];
    const second = rightIdentifiers[index];
    if (first === second) continue;
    if (first === undefined || second === undefined) return first === undefined ? -1 : 1;
    const firstNumeric = /^\d+$/.test(first);
    const secondNumeric = /^\d+$/.test(second);
    if (firstNumeric && secondNumeric) return BigInt(first) < BigInt(second) ? -1 : 1;
    if (firstNumeric !== secondNumeric) return firstNumeric ? -1 : 1;
    return first < second ? -1 : 1;
  }
  return 0;
}

export function requiredPhilosophyBytes(root: string, name: string, expected?: string): Buffer {
  assertPhilosophyPathCase(root, name);
  const absolute = contained(root, name);
  if (fs.existsSync(absolute) && fs.statSync(absolute).size > 1024 * 1024)
    throw new Refused(`philosophy file exceeds byte limit: ${name}`);
  const bytes = fileBytes(root, name);
  if (!bytes || (expected !== undefined && digest(bytes) !== expected))
    throw new Refused(`philosophy source/cache integrity mismatch: ${name}`);
  if (bytes.length > 1024 * 1024 || !Buffer.from(bytes.toString('utf8')).equals(bytes))
    throw new Refused(`philosophy file exceeds byte limit or is not valid UTF-8: ${name}`);
  return bytes;
}

export function assertPhilosophyPathCase(root: string, name: string): void {
  contained(root, name);
  let directory = root;
  for (const piece of name.split('/')) {
    if (!fs.existsSync(directory)) return;
    const entries = fs.readdirSync(directory);
    if (!entries.includes(piece)) {
      if (
        entries.some(
          (entry) => entry.normalize('NFC').toLowerCase() === piece.normalize('NFC').toLowerCase(),
        )
      )
        throw new Refused(`case-insensitive philosophy path collision: ${name}`);
      return;
    }
    directory = path.join(directory, piece);
  }
}
