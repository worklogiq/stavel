import path from 'node:path';
import { repositoryFrameworkLicense } from '../distribution/license-provenance.service.js';
import type { MutationChange } from '../effects/effects.types.js';
import {
  digest,
  fileBytes,
  fileHash,
  relativeName,
  Refused,
} from '../filesystem/filesystem.service.js';
import { loadManifest } from '../inspection/manifest.service.js';
import { recordManifestPayload } from '../planning/adoption-manifest.service.js';
import { assertPhilosophyPathCase } from './philosophy-lock.service.js';

export interface PhilosophyInstallation {
  manifest: Record<string, unknown> | null;
  bytes: Buffer | null;
  inputs: Record<string, string | null>;
  license?: { path: string; before: Buffer | null; after: Buffer | null; sourceHash: string };
}

const identity = (name: string) => relativeName(name).normalize('NFC').toLowerCase();

function assertPreservedNumericValues(value: unknown): void {
  if (
    typeof value === 'number' &&
    (!Number.isFinite(value) ||
      (Number.isInteger(value) && !Number.isSafeInteger(value)) ||
      Object.is(value, -0))
  )
    throw new Refused(
      'installed manifest numeric metadata cannot be preserved by canonical serialization',
    );
  if (value && typeof value === 'object')
    for (const item of Object.values(value)) assertPreservedNumericValues(item);
}

function assertMetadataIdentities(files: Record<string, string>, reserved: string[]): void {
  const seen = new Set<string>();
  const canonical = new Map(reserved.map((name) => [identity(name), name]));
  for (const name of Object.keys(files)) {
    const key = identity(name);
    if (seen.has(key) || (canonical.has(key) && canonical.get(key) !== name))
      throw new Refused(`ambiguous installed ownership metadata: ${name}`);
    seen.add(key);
  }
}

function frameworkLicenseName(manifest: Record<string, unknown>): string {
  const entrypoints = manifest.entrypoints;
  if (
    entrypoints !== undefined &&
    (!entrypoints || typeof entrypoints !== 'object' || Array.isArray(entrypoints))
  )
    throw new Refused('installed setup has invalid entrypoints');
  const index = (entrypoints as Record<string, unknown> | undefined)?.index;
  if (index !== undefined && typeof index !== 'string')
    throw new Refused('installed setup has invalid index entrypoint');
  return path.posix.join(
    index === undefined
      ? relativeName(manifest.framework_path as string)
      : path.posix.dirname(relativeName(index)),
    'LICENSE',
  );
}

/** Capture actual preimages only; this does not initialize or upgrade an installation. */
export function capturePhilosophyInstallation(
  root: string,
  sourceRoot: string,
): PhilosophyInstallation {
  assertPhilosophyPathCase(root, '.stavel.json');
  const bytes = fileBytes(root, '.stavel.json');
  const inputs: Record<string, string | null> = { '.stavel.json': bytes ? digest(bytes) : null };
  if (!bytes) return { manifest: null, bytes, inputs };
  if (!Buffer.from(bytes.toString('utf8')).equals(bytes))
    throw new Refused('installed manifest is not valid UTF-8');
  const manifest = loadManifest(root)!;
  assertPreservedNumericValues(manifest);
  if (fileHash(root, '.stavel.json') !== inputs['.stavel.json'])
    throw new Refused('installed manifest changed while preparing philosophy adoption');
  const name = frameworkLicenseName(manifest);
  const files = manifest.files as Record<string, string>;
  assertMetadataIdentities(files, [name]);
  assertPhilosophyPathCase(root, name);
  const before = fileBytes(root, name);
  inputs[name] = before ? digest(before) : null;
  if (!before && files[name])
    throw new Refused(
      `framework license provenance review required: tracked notice is missing: ${name}`,
    );
  const source = fileBytes(sourceRoot, 'LICENSE');
  if (!source) throw new Refused('upstream license is missing');
  const raw = before?.equals(source) === true;
  if (raw && files[name] !== digest(before!))
    throw new Refused(
      `framework license provenance review required: raw notice is untracked or stale: ${name}`,
    );
  return {
    manifest,
    bytes,
    inputs,
    license: {
      path: name,
      before,
      after: raw ? repositoryFrameworkLicense(source) : before,
      sourceHash: digest(source),
    },
  };
}

/** Relinquish only exact verified pack paths, retaining every unrelated installation value. */
export function projectPhilosophyInstallation(
  installation: PhilosophyInstallation,
  paths: string[],
) {
  const releasedPaths = [...new Set(paths)].sort((a, b) => a.localeCompare(b, 'en'));
  const desired = new Map<string, Buffer>();
  const reasons = new Map<string, string>();
  let after = installation.bytes;
  if (installation.manifest) {
    const manifest = structuredClone(installation.manifest);
    const files = manifest.files as Record<string, string>;
    assertMetadataIdentities(files, releasedPaths);
    let changed = false;
    for (const name of releasedPaths)
      if (Object.hasOwn(files, name)) {
        delete files[name];
        changed = true;
      }
    const license = installation.license!;
    if (license.after && !license.after.equals(license.before!)) {
      desired.set(license.path, license.after);
      reasons.set(
        license.path,
        'qualify known framework-only license provenance during philosophy adoption',
      );
      changed = true;
    }
    if (changed) {
      recordManifestPayload(desired, reasons, manifest, new Map(desired));
      after = desired.get('.stavel.json')!;
    }
  }
  const changes: MutationChange[] = [...desired].map(([name, content]) => ({
    path: name,
    content,
    reason: reasons.get(name)!,
  }));
  const license = installation.license;
  return {
    changes,
    proof: {
      manifestBeforeHash: installation.inputs['.stavel.json'],
      manifestAfterHash: after ? digest(after) : null,
      releasedPaths,
      license: license
        ? {
            path: license.path,
            beforeHash: installation.inputs[license.path],
            afterHash: license.after ? digest(license.after) : null,
            sourceHash: license.sourceHash,
          }
        : null,
    },
  };
}
