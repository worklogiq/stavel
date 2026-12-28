import { comparePhilosophyVersions } from './philosophy-lock.service.js';
import type {
  LockedPhilosophyPack,
  PhilosophyPackPlanningOptions,
} from './philosophy-planning.types.js';
import { spawnSync } from 'node:child_process';
import { digest, Refused, targetRoot } from '../filesystem/filesystem.service.js';
import { readSourceReference } from '../lifecycle/source-reference.service.js';
import { inspectPhilosophyPack, packDirectory } from './philosophy-packs.service.js';
import { requiredPhilosophyBytes, validatePhilosophySource } from './philosophy-lock.service.js';
import type { PhilosophyPackSource } from './philosophy-planning.types.js';
import { validatePhilosophyPackManifest } from './manifest-validation.service.js';

export function readPhilosophySourceManifest(root: string, directory?: string) {
  const sourceRoot = packDirectory(root, directory);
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
  kindMappings?: Record<string, string>,
) {
  const source = validatePhilosophySource(identity);
  const inspection = inspectPhilosophyPack({
    root,
    directory: source.directory,
    selectedIds,
    selectedProfiles,
    kindMappings,
  });
  checkPublisher(inspection.manifest.guidance?.publisher, source);
  const repository = targetRoot(root);
  const repositoryRoot = spawnSync('git', ['-C', repository, 'rev-parse', '--show-toplevel'], {
    encoding: 'utf8',
    timeout: 10000,
    windowsHide: true,
  });
  if (repositoryRoot.status !== 0 || targetRoot(repositoryRoot.stdout.trim()) !== repository)
    throw new Refused('philosophy packRoot must be the explicit Git repository root');
  if (gitIdentity(repository, source.ref + '^{commit}') !== source.revision)
    throw new Refused('selected philosophy ref does not match its immutable revision');
  const names = new Set([
    'philosophy-pack.json',
    ...inspection.manifest.documents.flatMap((d) => [d.path, ...d.supportingDocuments]),
  ]);
  const files = new Map<string, Buffer>();
  for (const name of names) {
    const selected =
      name === 'philosophy-pack.json' ? inspection.manifestSha256 : inspection.contentHashes[name];
    const sha256 = digest(requiredPhilosophyBytes(inspection.root, name, selected));
    const pathname = source.directory ? source.directory + '/' + name : name;
    const tree = spawnSync(
      'git',
      ['-C', repository, '--literal-pathspecs', 'ls-tree', '-z', source.revision, '--', pathname],
      { encoding: 'utf8', windowsHide: true, timeout: 10000 },
    );
    const row = /^100(?:644|755) blob ([a-f0-9]+)\t(.+)\0$/.exec(tree.stdout ?? '');
    if (tree.status !== 0 || !row || row[2] !== pathname)
      throw new Refused('Expected exact immutable philosophy blob: ' + name);
    const bytes = readSourceReference(repository, {
      schemaVersion: 1,
      kind: 'git',
      path: pathname,
      sha256,
      commit: source.revision,
      blob: row[1],
    }).bytes;
    if (selected) files.set(name, bytes);
  }
  return { inspection, files, source };
}

export function checkPublisher(
  publisher: Pick<PhilosophyPackSource, 'repository' | 'provider' | 'directory'> | undefined,
  source: PhilosophyPackSource,
) {
  if (
    publisher &&
    (publisher.repository !== source.repository ||
      publisher.directory !== source.directory ||
      (publisher.provider ?? 'github.com') !== (source.provider ?? 'github.com'))
  )
    throw new Refused(
      'Conflicting philosophy publisher lineage requires explicit source migration',
    );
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
  checkPublisher(previous.source, options.source);
  const additional = options.only || options.profilesOnly ? [] : (previous.retained ?? []);
  for (const pin of [previous, ...additional]) {
    const comparison = comparePhilosophyVersions(version, pin.version);
    const changed =
      pin.manifestSha256 !== manifestHash ||
      Object.entries(pin.contentHashes).some(
        ([name, hash]) => name in contentHashes && contentHashes[name] !== hash,
      );
    if (version === pin.version && changed)
      throw new Refused('immutable philosophy version changed content; select a new version');
    if (
      version === pin.version &&
      selectionChanged &&
      options.source.revision !== pin.source.revision
    )
      throw new Refused('same-version selection changes require the prior immutable revision');
    if (
      options.mode === 'adopt' &&
      (version !== pin.version || pin.source.revision !== options.source.revision)
    )
      throw new Refused('pack is already adopted; use an explicit update');
    if (comparison < 0 && options.allowDowngrade !== true)
      throw new Refused('philosophy downgrade requires explicit allowDowngrade selection');
  }
}
