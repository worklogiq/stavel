import { jsonText, Refused, contained, digest } from '../filesystem/filesystem.service.js';
import { validatePhilosophyPackManifest } from './manifest-validation.service.js';
import { requiredPhilosophyBytes, pinFor } from './philosophy-lock.service.js';
import { checkPublisher } from './philosophy-source.service.js';
import type { LockedPhilosophyPack, LockedPhilosophyProfile } from './philosophy-planning.types.js';

export class PhilosophyCacheError extends Refused {
  constructor(
    readonly path: string,
    message: string,
  ) {
    super(message);
  }
}

function cacheBytes(
  root: string,
  name: string,
  expected: string,
  reader?: (name: string) => Buffer | null,
): Buffer {
  try {
    if (reader) {
      contained(root, name);
      const bytes = reader(name);
      if (
        !bytes ||
        bytes.length > 1024 * 1024 ||
        !Buffer.from(bytes.toString('utf8')).equals(bytes) ||
        digest(bytes) !== expected
      )
        throw new Refused(`philosophy source/cache integrity mismatch: ${name}`);
      return bytes;
    }
    return requiredPhilosophyBytes(root, name, expected);
  } catch (error) {
    throw new PhilosophyCacheError(name, error instanceof Error ? error.message : String(error));
  }
}

export function readAcceptedPhilosophyCache(root: string, pack: LockedPhilosophyPack) {
  const groups = [pack, ...(pack.retained ?? [])].map((pin) =>
    readGroup(root, {
      ...pin,
      id: pack.id,
      selections: pack.selections.filter((s) => pinFor(pack, s.id) === pin),
    }),
  );
  const documents = pack.selections.map((s) => {
    const index = [pack, ...(pack.retained ?? [])].indexOf(pinFor(pack, s.id));
    return groups[index].manifest.documents.find((d) => d.id === s.id)!;
  });
  const inputs: Record<string, string | null> = {};
  for (const g of groups) Object.assign(inputs, g.inputs);
  if (pack.selectionProfile) {
    const pin = pack.selectionProfile,
      name = pin.cachePath + '/philosophy-pack.json';
    const selection = validatePhilosophyPackManifest(
      JSON.parse(
        cacheBytes(root, name, pin.manifestSha256)
          .toString()
          .replace(/^\uFEFF/, ''),
      ),
    );
    checkPublisher(selection.guidance?.publisher, pin.source);
    if (
      selection.id !== pack.id ||
      selection.version !== pin.version ||
      !selection.selectionProfiles?.some((p) => p.id === pin.id)
    )
      throw new Refused('Invalid locked selection profile');
    inputs[name] = pin.manifestSha256;
  }
  return { manifest: { ...groups[0].manifest, documents }, inputs };
}

function readGroup(root: string, pack: LockedPhilosophyPack) {
  const manifestName = `${pack.cachePath}/philosophy-pack.json`;
  const manifestBytes = cacheBytes(root, manifestName, pack.manifestSha256);
  let value: unknown;
  try {
    value = JSON.parse(manifestBytes.toString('utf8').replace(/^\uFEFF/, ''));
  } catch {
    throw new PhilosophyCacheError(manifestName, 'invalid cached philosophy manifest JSON');
  }
  const manifest = (() => {
    try {
      return validatePhilosophyPackManifest(value);
    } catch (error) {
      throw new PhilosophyCacheError(
        manifestName,
        error instanceof Error ? error.message : 'invalid cached philosophy manifest JSON',
      );
    }
  })();
  checkPublisher(manifest.guidance?.publisher, pack.source);
  if (manifest.id !== pack.id || manifest.version !== pack.version)
    throw new PhilosophyCacheError(
      manifestName,
      'locked philosophy identity does not match cached manifest',
    );
  const names = new Set<string>();
  for (const selection of pack.selections) {
    const document = manifest.documents.find((item) => item.id === selection.id);
    if (!document)
      throw new PhilosophyCacheError(
        manifestName,
        'locked philosophy selection is absent from cached manifest',
      );
    for (const name of [document.path, ...document.supportingDocuments]) names.add(name);
  }
  if (jsonText([...names].sort()) !== jsonText(Object.keys(pack.contentHashes).sort()))
    throw new PhilosophyCacheError(
      manifestName,
      'locked philosophy content closure does not match selected documents',
    );
  const inputs: Record<string, string | null> = { [manifestName]: pack.manifestSha256 };
  let contentBytes = 0;
  for (const [name, expected] of Object.entries(pack.contentHashes)) {
    const fullName = `${pack.cachePath}/${name}`;
    contentBytes += cacheBytes(root, fullName, expected).length;
    if (contentBytes > 10 * 1024 * 1024)
      throw new PhilosophyCacheError(fullName, 'locked philosophy closure exceeds byte limit');
    inputs[fullName] = expected;
  }
  return { manifest, inputs };
}

/** A profile pin may intentionally reference an older manifest than its written documents. */
export function readAcceptedPhilosophyProfile(
  root: string,
  packId: string,
  profile: LockedPhilosophyProfile,
  reader?: (name: string) => Buffer | null,
) {
  const name = `${profile.cachePath}/philosophy-pack.json`;
  const bytes = cacheBytes(root, name, profile.manifestSha256, reader);
  let manifest;
  try {
    manifest = validatePhilosophyPackManifest(
      JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, '')),
    );
  } catch (error) {
    throw new PhilosophyCacheError(
      name,
      error instanceof Error ? error.message : 'invalid profile manifest',
    );
  }
  if (manifest.id !== packId || manifest.version !== profile.version)
    throw new PhilosophyCacheError(name, 'profile pin does not match cached manifest identity');
  const selected = manifest.profiles?.find((item) => item.id === profile.id);
  if (!selected)
    throw new PhilosophyCacheError(name, 'locked profile is absent from cached manifest');
  checkPublisher(manifest.guidance?.publisher, profile.source);
  return {
    configuration: selected.configuration,
    requires: selected.requires,
    inputs: { [name]: profile.manifestSha256 },
  };
}
