import path from 'node:path';
import { assembleManagedSkillExport } from '../export/managed-export.service.js';
import type { AssembledSkillExport } from '../export/export.types.js';
import {
  Refused,
  digest,
  fileBytes,
  fileHash,
  jsonText,
} from '../filesystem/filesystem.service.js';

/** Compare a relocated skill on its shipped bytes. The outer manifest is part
 * of this identity. Neither this digest nor a version authenticates a release. */
export function exportIdentity(source: AssembledSkillExport) {
  const sha = (name: string) => {
    const bytes = source.files.get(name);
    if (!bytes?.length) throw new Refused('missing distribution identity resource: ' + name);
    return digest(bytes);
  };
  const standalone = Object.hasOwn(source.inputs, 'assets/manifest.json');
  let declaredPackageVersion: string | null = null;
  if (!standalone && source.inputs['package.json']) {
    const data = fileBytes(source.root, 'package.json');
    if (!data || digest(data) !== source.inputs['package.json'])
      throw new Refused('distribution package changed during inspection');
    const info = JSON.parse(data.toString('utf8'));
    if (
      info.name !== '@worklogiq/stavel' ||
      typeof info.version !== 'string' ||
      !info.version.trim()
    )
      throw new Refused('unsupported distribution package identity');
    declaredPackageVersion = info.version;
  }
  const kind = standalone
    ? ('standalone' as const)
    : declaredPackageVersion && !fileHash(source.root, 'scripts/build.tool.mjs')
      ? ('package' as const)
      : ('checkout' as const);
  return {
    kind,
    version: source.version,
    declaredPackageVersion,
    packageSha256: source.inputs['package.json'] ?? null,
    sourceCatalogSha256:
      source.inputs[
        standalone ? 'assets/framework/config/assets.catalog.json' : 'config/assets.catalog.json'
      ],
    sourceInputsSha256: digest(jsonText(source.inputs)),
    versionSource:
      standalone || source.inputs.VERSION
        ? ('VERSION' as const)
        : declaredPackageVersion
          ? ('package.json' as const)
          : ('legacy-fallback' as const),
    fingerprint: source.fingerprint,
    serialization: 'stavel-export-v1' as const,
    provenance: 'unknown' as const,
    cliSha256: sha('scripts/stavel.cli.cjs'),
    runtimeSha256: sha('scripts/stavel.runtime.cjs'),
    entrypointSha256: sha('SKILL.md'),
    catalogSha256: sha('assets/framework/config/assets.catalog.json'),
    profileSha256: sha('assets/framework/config/default.profile.json'),
    profileVersion: source.profileVersion,
    decisionsSha256: sha('assets/framework/config/decisions.catalog.json'),
    manifestSha256: sha('assets/manifest.json'),
  };
}

export function distributionIdentity(sourceRoot?: string) {
  return exportIdentity(assembleManagedSkillExport({ sourceRoot }));
}

/** Use the executing module's own directory, never the selected source or cwd. */
export function executingRuntime() {
  const runtime =
    typeof __filename === 'string' && path.basename(__filename) === 'stavel.runtime.cjs'
      ? __filename
      : null;
  const directory = runtime && path.dirname(runtime);
  return {
    node: process.versions.node,
    cliSha256: directory ? fileHash(directory, 'stavel.cli.cjs') : null,
    runtimeSha256: directory ? fileHash(directory, 'stavel.runtime.cjs') : null,
    provenance: 'unknown' as const,
  };
}
