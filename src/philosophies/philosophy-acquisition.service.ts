import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  assertNoLinks,
  contained,
  digest,
  Refused,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import {
  validatePhilosophyPackManifest,
  validatePackDirectory,
  validateProvider,
} from './manifest-validation.service.js';
import { inspectPhilosophyPack } from './philosophy-packs.service.js';
import { capturePhilosophySource } from './philosophy-source.service.js';
import type {
  PhilosophyAcquisitionOptions,
  PhilosophyAcquisitionResult,
} from './philosophy-planning.types.js';

function git(root: string, args: string[], limit = 1024 * 1024): Buffer {
  const result = spawnSync(
    'git',
    ['-c', `core.hooksPath=${path.join(root, '.stavel-empty-hooks')}`, '-C', root, ...args],
    {
      timeout: 30000,
      maxBuffer: limit,
      windowsHide: true,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' },
    },
  );
  if (result.error || result.status !== 0)
    throw new Refused(
      'philosophy Git acquisition failed; verify the selected remote/ref and existing Git authentication',
    );
  return result.stdout;
}

function selectedRemote(options: PhilosophyAcquisitionOptions): string {
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(options.repository))
    throw new Refused('philosophy acquisition requires an owner/repository identity');
  if (
    !/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(options.ref) ||
    options.ref.includes('..') ||
    options.ref.includes('//') ||
    /[/.]$/.test(options.ref) ||
    options.ref.split('/').some((piece) => piece.endsWith('.lock')) ||
    options.ref.length > 256
  )
    throw new Refused('unsafe philosophy acquisition ref');
  const provider = validateProvider(options.provider ?? 'github.com');
  const remote = options.remote ?? 'https://' + provider + '/' + options.repository + '.git';
  if (!remote || /[\u0000-\u0020\u007f]/.test(remote) || remote.startsWith('-'))
    throw new Refused('unsafe philosophy acquisition remote');
  if (/^https?:/i.test(remote)) {
    let url: URL;
    try {
      url = new URL(remote);
    } catch {
      throw new Refused('invalid philosophy acquisition URL');
    }
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash)
      throw new Refused('philosophy acquisition requires credential-free HTTPS URLs');
    if (url.host !== provider || url.pathname.replace(/\.git$/, '') !== '/' + options.repository)
      throw new Refused('Acquisition transport conflicts with selected publisher');
  } else if (!/^git@[A-Za-z0-9.-]+:[A-Za-z0-9_./-]+$/.test(remote)) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(remote) && !path.isAbsolute(remote))
      throw new Refused('unsupported philosophy acquisition transport');
    assertNoLinks(path.resolve(remote));
    if (!fs.existsSync(remote)) throw new Refused('local philosophy Git remote is unavailable');
  } else if (remote.replace(/\.git$/, '') !== 'git@' + provider + ':' + options.repository) {
    throw new Refused('Acquisition transport conflicts with selected publisher');
  }
  return remote;
}

/** Explicit acquisition contacts Git and writes only a selected external cache, never the consumer. */
export function acquirePhilosophySource(
  options: PhilosophyAcquisitionOptions,
): PhilosophyAcquisitionResult {
  const remote = selectedRemote(options);
  const prefix =
    options.directory === undefined ? '' : validatePackDirectory(options.directory) + '/';
  const cacheRoot = targetRoot(options.cacheRoot);
  if (options.target) {
    const target = targetRoot(options.target);
    const relative = path.relative(target, cacheRoot);
    if (!(relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)))
      throw new Refused('philosophy acquisition cache must be outside the consumer target');
  }
  fs.mkdirSync(cacheRoot, { recursive: true });
  const staging = fs.mkdtempSync(path.join(cacheRoot, '.acquire-'));
  try {
    git(staging, ['init', '--quiet']);
    git(staging, ['remote', 'add', 'origin', remote]);
    git(staging, ['config', 'remote.origin.promisor', 'true']);
    git(staging, ['config', 'remote.origin.partialclonefilter', 'blob:none']);
    git(
      staging,
      ['fetch', '--quiet', '--no-tags', '--depth=1', '--filter=blob:none', 'origin', options.ref],
      4 * 1024 * 1024,
    );
    const revision = git(staging, ['rev-parse', '--verify', 'FETCH_HEAD^{commit}'])
      .toString('utf8')
      .trim();
    if (!/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(revision))
      throw new Refused('acquired source has no full immutable revision');
    if (!/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(options.ref)) {
      const ref = options.ref.startsWith('refs/') ? options.ref : `refs/heads/${options.ref}`;
      git(staging, ['check-ref-format', ref]);
      git(staging, ['update-ref', ref, revision]);
    }
    const blob = (name: string) => {
      const entry = git(staging, [
        '--literal-pathspecs',
        'ls-tree',
        revision,
        '--',
        prefix + name,
      ]).toString('utf8');
      if (!/^100(?:644|755) blob [a-f0-9]+\t/.test(entry))
        throw new Refused('philosophy acquisition refuses symlink, submodule or non-file inputs');
      return git(staging, ['show', revision + ':' + prefix + name]);
    };
    const manifestBytes = blob('philosophy-pack.json');
    let manifest;
    try {
      manifest = validatePhilosophyPackManifest(
        JSON.parse(manifestBytes.toString('utf8').replace(/^\uFEFF/, '')),
      );
    } catch (error) {
      throw new Refused(
        `invalid acquired philosophy manifest: ${error instanceof Error ? error.message : 'invalid JSON'}`,
      );
    }
    const names = [
      ...new Set(
        manifest.documents.flatMap((document) => [document.path, ...document.supportingDocuments]),
      ),
    ].sort();
    let size = manifestBytes.length;
    const home = prefix ? contained(staging, options.directory!) : staging;
    fs.mkdirSync(home, { recursive: true });
    fs.writeFileSync(path.join(home, 'philosophy-pack.json'), manifestBytes, { flag: 'wx' });
    for (const name of names) {
      if (['.git', '.stavel-empty-hooks'].includes(name.split('/')[0].toLowerCase()))
        throw new Refused('philosophy source cannot own acquisition Git/hook internals');
      const bytes = blob(name);
      size += bytes.length;
      if (size > 10 * 1024 * 1024)
        throw new Refused('acquired philosophy closure exceeds byte limit');
      const destination = contained(home, name);
      fs.mkdirSync(path.dirname(destination), { recursive: true });
      fs.writeFileSync(destination, bytes, { flag: 'wx' });
    }
    const source = {
      repository: options.repository,
      ref: options.ref,
      revision,
      ...(options.provider ? { provider: options.provider } : {}),
      ...(prefix ? { directory: options.directory } : {}),
    };
    const inspection = inspectPhilosophyPack({
      root: staging,
      directory: options.directory,
      kindMappings: options.kindMappings,
    });
    capturePhilosophySource(
      staging,
      source,
      inspection.selectedIds,
      manifest.profiles?.map((item) => item.id),
      options.kindMappings,
    );
    const parent = path.join(
      cacheRoot,
      digest(
        options.repository + '\n' + options.ref + '\n' + remote + (prefix ? '\n' + prefix : ''),
      ),
    );
    assertNoLinks(parent);
    fs.mkdirSync(parent, { recursive: true });
    const destination = path.join(parent, revision);
    assertNoLinks(destination);
    if (fs.existsSync(destination)) {
      const accepted = capturePhilosophySource(
        destination,
        source,
        inspection.selectedIds,
        manifest.profiles?.map((item) => item.id),
        options.kindMappings,
      );
      if (accepted.inspection.manifestSha256 !== inspection.manifestSha256)
        throw new Refused('existing immutable acquisition cache differs from fetched source');
    } else fs.renameSync(staging, destination);
    return { packRoot: destination, source };
  } finally {
    if (fs.existsSync(staging)) {
      assertNoLinks(staging);
      if (
        path.dirname(path.resolve(staging)) !== cacheRoot ||
        !path.basename(staging).startsWith('.acquire-')
      )
        throw new Refused('refusing cleanup outside the selected acquisition cache');
      fs.rmSync(staging, { recursive: true, force: true });
    }
  }
}
