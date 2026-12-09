import {
  contained,
  digest,
  fileBytes,
  Refused,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import fs from 'node:fs';
import path from 'node:path';
import {
  philosophyMarkdownPath,
  validatePhilosophyIdentity,
  validatePhilosophyVersion,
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
  const source = record(value, ['repository', 'ref', 'revision'], 'source');
  const repository = text(source.repository, 'source.repository');
  const ref = text(source.ref, 'source.ref');
  const revision = text(source.revision, 'source.revision');
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository))
    throw new Refused('philosophy source repository must be an owner/repository identity');
  if (ref.length > 256 || ref.startsWith('-')) throw new Refused('unsafe philosophy source ref');
  if (!/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(revision))
    throw new Refused('philosophy source needs a full immutable Git revision');
  return { repository, ref, revision };
}

function packRecord(value: unknown): LockedPhilosophyPack {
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
    const selection = record(value, ['id', 'target', 'managedSha256'], 'selection');
    return {
      id: validatePhilosophyIdentity(selection.id, 'locked selection id'),
      target: philosophyMarkdownPath(selection.target, 'locked target'),
      managedSha256: philosophyHash(selection.managedSha256, 'managedSha256'),
    };
  });
  if (new Set(selections.map((selection) => selection.id)).size !== selections.length)
    throw new Refused('duplicate philosophy lock selection');
  let profiles: LockedPhilosophyProfile[] | undefined;
  if (pack.profiles !== undefined) {
    if (!Array.isArray(pack.profiles) || pack.profiles.length > 256)
      throw new Refused('locked profiles must be a bounded array');
    profiles = pack.profiles.map((item) => {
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
    });
    if (new Set(profiles.map((item) => item.id)).size !== profiles.length)
      throw new Refused('duplicate locked profile');
  }
  if (!selections.length && !profiles?.length)
    throw new Refused('philosophy lock requires documents or profiles');
  if (selections.length && !Object.keys(contentHashes).length)
    throw new Refused('document philosophy closure cannot be empty');
  return {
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
  const lock = record(value, ['schemaVersion', 'packs'], 'lock');
  if (lock.schemaVersion !== 1 || !Array.isArray(lock.packs) || lock.packs.length > 256)
    throw new Refused('unsupported philosophy consumer lock');
  const packs = lock.packs.map(packRecord);
  if (new Set(packs.map((pack) => pack.id)).size !== packs.length)
    throw new Refused('duplicate philosophy lock pack');
  validateDestinations(
    packs.flatMap((pack) => pack.selections.map((selection) => selection.target)),
  );
  return { schemaVersion: 1, packs };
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
