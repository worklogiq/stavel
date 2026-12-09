import { comparePhilosophyVersions } from './philosophy-lock.service.js';
import type {
  LockedPhilosophyPack,
  PhilosophyPackPlanningOptions,
} from './philosophy-planning.types.js';
import { spawnSync } from 'node:child_process';
import { digest, Refused, targetRoot } from '../filesystem/filesystem.service.js';
import { readSourceReference } from '../lifecycle/source-reference.service.js';
import { inspectPhilosophyPack } from './philosophy-packs.service.js';
import { requiredPhilosophyBytes, validatePhilosophySource } from './philosophy-lock.service.js';
import type { PhilosophyPackSource } from './philosophy-planning.types.js';
import { validatePhilosophyPackManifest } from './manifest-validation.service.js';

export function readPhilosophySourceManifest(root: string) {
  const sourceRoot = targetRoot(root);
  const bytes = requiredPhilosophyBytes(sourceRoot, 'philosophy-pack.json');
  let value: unknown;
  try {
    value = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
  } catch {
    throw new Refused('cannot read philosophy source manifest JSON');
  }
  return { manifest: validatePhilosophyPackManifest(value), sha256: digest(bytes) };
}

function gitIdentity(root: string, expression: string): string {
  const result = spawnSync(
    'git',
    ['-C', root, 'rev-parse', '--verify', '--end-of-options', expression],
    {
      encoding: 'utf8',
      timeout: 10000,
      windowsHide: true,
    },
  );
  if (
    result.error ||
    result.status !== 0 ||
    !/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(result.stdout.trim())
  )
    throw new Refused('immutable philosophy Git source is unavailable');
  return result.stdout.trim();
}

export function capturePhilosophySource(
  root: string,
  identity: PhilosophyPackSource,
  selectedIds: string[],
  selectedProfiles?: string[],
) {
  const source = validatePhilosophySource(identity);
  const inspection = inspectPhilosophyPack({ root, selectedIds, selectedProfiles });
  const repositoryRoot = spawnSync('git', ['-C', inspection.root, 'rev-parse', '--show-toplevel'], {
    encoding: 'utf8',
    timeout: 10000,
    windowsHide: true,
  });
  if (repositoryRoot.status !== 0 || targetRoot(repositoryRoot.stdout.trim()) !== inspection.root)
    throw new Refused('philosophy packRoot must be the explicit Git repository root');
  if (gitIdentity(inspection.root, `${source.ref}^{commit}`) !== source.revision)
    throw new Refused('selected philosophy ref does not match its immutable revision');
  const hashes = { 'philosophy-pack.json': inspection.manifestSha256, ...inspection.contentHashes };
  const files = new Map<string, Buffer>();
  for (const [name, sha256] of Object.entries(hashes)) {
    requiredPhilosophyBytes(inspection.root, name, sha256);
    const blob = gitIdentity(inspection.root, `${source.revision}:${name}`);
    files.set(
      name,
      readSourceReference(inspection.root, {
        schemaVersion: 1,
        kind: 'git',
        path: name,
        sha256,
        commit: source.revision,
        blob,
      }).bytes,
    );
  }
  return { inspection, files, source };
}

export function assertPhilosophyVersionTransition(
  options: PhilosophyPackPlanningOptions,
  previous: LockedPhilosophyPack | undefined,
  version: string,
  manifestHash: string,
  contentHashes: Record<string, string>,
  selectionChanged: boolean,
): void {
  if (options.mode === 'update' && !previous)
    throw new Refused('philosophy update requires an adopted pack');
  if (!previous) return;
  if (previous.source.repository !== options.source.repository)
    throw new Refused('changing philosophy repository requires an explicit source migration');
  const comparison = comparePhilosophyVersions(version, previous.version);
  const changed =
    previous.manifestSha256 !== manifestHash ||
    Object.entries(previous.contentHashes).some(
      ([name, hash]) => name in contentHashes && contentHashes[name] !== hash,
    );
  if (version === previous.version && changed)
    throw new Refused('immutable philosophy version changed content; select a new version');
  if (
    version === previous.version &&
    selectionChanged &&
    options.source.revision !== previous.source.revision
  )
    throw new Refused('same-version selection changes require the prior immutable revision');
  if (
    options.mode === 'adopt' &&
    (version !== previous.version || previous.source.revision !== options.source.revision)
  )
    throw new Refused('pack is already adopted; use an explicit update');
  if (comparison < 0 && options.allowDowngrade !== true)
    throw new Refused('philosophy downgrade requires explicit allowDowngrade selection');
}
