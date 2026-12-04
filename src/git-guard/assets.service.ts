import fs from 'node:fs';
import path from 'node:path';
import { locateDistribution } from '../distribution/distribution.service.js';
import { Refused, assertNoLinks, digest, fileBytes } from '../filesystem/filesystem.service.js';
import { isHash, names, plain } from './git-guard.schema.js';
import type { OwnedManifest } from './git-guard.types.js';

export function launcher(hook: 'pre-commit' | 'pre-push'): string {
  return (
    '#!/bin/sh\n# Stavel-owned guard adapter; do not bypass a ' +
    "refusal.\ncommand -v node >/dev/null 2>&1 || { printf '%s\\n' " +
    "'Stavel refused: Node runtime is missing; restore Node before Git " +
    'actions.\' >&2; exit 1; }\nhook_dir=$(CDPATH= cd -- "$(dirname -- ' +
    '"$0")" && pwd) || exit 1\nexec node ' +
    '"$hook_dir/stavel.git-hook.cjs" ' +
    hook +
    ' "$@"\n'
  );
}

export function owned(root: string, hooksPath: string): OwnedManifest | undefined {
  const bytes = fileBytes(root, `${hooksPath}/ownership.json`);
  if (!bytes) return undefined;
  let value: OwnedManifest;
  try {
    value = JSON.parse(bytes.toString('utf8'));
  } catch {
    throw new Refused('guard ownership record is invalid JSON; preserve it and review integration');
  }
  if (
    !plain(value) ||
    value.schemaVersion !== 1 ||
    value.product !== 'stavel-git-guard' ||
    value.hooksPath !== hooksPath ||
    !plain(value.files) ||
    Object.keys(value.files).sort().join('|') !== [...names].sort().join('|') ||
    Object.values(value.files).some((hash) => !isHash(hash))
  )
    throw new Refused('unsupported guard ownership record');
  for (const hook of ['pre-commit', 'pre-push'] as const)
    if (value.files[hook] !== digest(launcher(hook)))
      throw new Refused(
        'owned guard adapter format is unsupported; no automatic replacement is permitted',
      );
  return value;
}

export function bundle(options: { root: string; sourceRoot?: string; bundlePath?: string }): {
  path?: string;
  bytes?: Buffer;
} {
  let candidate = options.bundlePath;
  if (!candidate) {
    try {
      candidate = path.join(
        locateDistribution(options.sourceRoot).root,
        'dist/stavel.git-hook.cjs',
      );
    } catch {
      return {};
    }
  }
  const absolute = path.resolve(candidate);
  assertNoLinks(absolute);
  return fs.existsSync(absolute) && fs.statSync(absolute).isFile()
    ? { path: absolute, bytes: fs.readFileSync(absolute) }
    : {};
}
