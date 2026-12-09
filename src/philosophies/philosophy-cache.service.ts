import { jsonText, Refused } from '../filesystem/filesystem.service.js';
import { validatePhilosophyPackManifest } from './manifest-validation.service.js';
import { requiredPhilosophyBytes } from './philosophy-lock.service.js';
import type { LockedPhilosophyPack } from './philosophy-planning.types.js';

export class PhilosophyCacheError extends Refused {
  constructor(
    readonly path: string,
    message: string,
  ) {
    super(message);
  }
}

function cacheBytes(root: string, name: string, expected: string): Buffer {
  try {
    return requiredPhilosophyBytes(root, name, expected);
  } catch (error) {
    throw new PhilosophyCacheError(name, error instanceof Error ? error.message : String(error));
  }
}

export function readAcceptedPhilosophyCache(root: string, pack: LockedPhilosophyPack) {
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
