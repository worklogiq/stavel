import fs from 'node:fs';
import path from 'node:path';
import { locateDistribution } from '../distribution/distribution.service.js';
import {
  Refused,
  contained,
  digest,
  fileBytes,
  fileHash,
  jsonText,
  targetRoot,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import { assembleSkillExport, assertRuntimePair } from './assembly.service.js';
import type { SkillExportOptions } from './export.types.js';

/** Reuse a complete verified standalone bundle when its own matching runtime is executing. */
export function assembleManagedSkillExport(
  options: SkillExportOptions = {},
): ReturnType<typeof assembleSkillExport> {
  try {
    return assembleSkillExport(options);
  } catch (original) {
    let candidate: string;
    if (options.sourceRoot) {
      const root = targetRoot(options.sourceRoot);
      if (fs.existsSync(contained(root, 'assets/manifest.json'))) candidate = root;
      else if (
        path.basename(root) === 'framework' &&
        path.basename(path.dirname(root)) === 'assets'
      )
        candidate = path.resolve(root, '..', '..');
      else throw original;
    } else {
      const root = locateDistribution().root;
      if (path.basename(root) !== 'framework' || path.basename(path.dirname(root)) !== 'assets')
        throw original;
      candidate = path.resolve(root, '..', '..');
    }
    if (
      !fs.existsSync(contained(candidate, 'assets/manifest.json')) ||
      !fs.existsSync(contained(candidate, 'SKILL.md'))
    )
      throw original;
    const manifestBytes = fileBytes(candidate, 'assets/manifest.json')!;
    let manifest: {
      product: string;
      framework_version: string;
      profile_version: string;
      files: Record<string, string>;
    };
    try {
      manifest = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(manifestBytes));
    } catch {
      throw new Refused('invalid standalone export manifest JSON');
    }
    if (
      !manifest ||
      Object.keys(manifest).sort().join('|') !==
        'files|framework_version|product|profile_version' ||
      manifest.product !== 'stavel' ||
      typeof manifest.framework_version !== 'string' ||
      !manifest.framework_version ||
      typeof manifest.profile_version !== 'string' ||
      !manifest.profile_version ||
      !manifest.files ||
      typeof manifest.files !== 'object' ||
      Array.isArray(manifest.files)
    )
      throw new Refused('unsupported standalone export manifest schema');
    const names = Object.keys(manifest.files);
    // After schema validation each property is a top-level field or a file.
    // Count delimiters outside JSON strings so escaped duplicate keys cannot
    // disappear behind JSON.parse's last-value behavior.
    const fields =
      manifestBytes
        .toString('utf8')
        .replace(/"(?:[^"\\]|\\.)*"/g, '')
        .split(':').length - 1;
    if (fields !== names.length + 4 || names.some((name) => name.includes('\\')))
      throw new Refused('duplicate or noncanonical standalone export manifest field');
    validateDestinations(names);
    if (names.includes('assets/manifest.json'))
      throw new Refused('standalone export manifest cannot own itself');
    const inputs: Record<string, string | null> = { 'assets/manifest.json': digest(manifestBytes) };
    const files = new Map<string, Buffer>();
    for (const name of names) {
      const bytes = fileBytes(candidate, name);
      if (
        !/^[0-9a-f]{64}$/.test(manifest.files[name]) ||
        !bytes ||
        digest(bytes) !== manifest.files[name]
      )
        throw new Refused(`standalone export integrity mismatch: ${name}`);
      inputs[name] = digest(bytes);
      files.set(name, bytes);
    }
    const distribution = locateDistribution(contained(candidate, 'assets/framework'));
    const required = [
      'SKILL.md',
      'scripts/stavel.cli.cjs',
      'scripts/stavel.runtime.cjs',
      'scripts/mdcomposer.cli.cjs',
      'scripts/THIRD-PARTY-NOTICES.txt',
      'LICENSE',
      'assets/framework/LICENSE',
      'assets/VERSION',
      'assets/framework/VERSION',
      'assets/framework/config/assets.catalog.json',
      'assets/framework/config/default.profile.json',
      'assets/framework/config/decisions.catalog.json',
      ...distribution.catalog.assets.map((asset) => `assets/framework/${asset.source}`),
    ];
    if (distribution.catalog.assets.some((asset) => asset.role === 'git-hook-runtime'))
      required.push('scripts/stavel.git-hook.cjs');
    for (const name of required)
      if (!files.has(name) || (name.startsWith('scripts/') && !files.get(name)!.length))
        throw new Refused(`complete standalone export is missing: ${name}`);
    assertRuntimePair(
      files.get('scripts/stavel.cli.cjs')!,
      files.get('scripts/stavel.runtime.cjs')!,
      files.get('scripts/mdcomposer.cli.cjs')!,
    );
    if (!files.get('scripts/THIRD-PARTY-NOTICES.txt')!.toString('utf8').trim())
      throw new Refused('standalone export bundled THIRD-PARTY-NOTICES.txt is empty');
    if (
      !files.get('SKILL.md')!.toString('utf8').trim() ||
      distribution.version !== manifest.framework_version ||
      files.get('assets/VERSION')!.toString('utf8').trim() !== manifest.framework_version ||
      `${distribution.config.id ?? 'default'}@${distribution.config.version ?? 1}` !==
        manifest.profile_version
    )
      throw new Refused('standalone export version/profile/entrypoint identity mismatch');
    files.set('assets/manifest.json', manifestBytes);
    for (const [name, hash] of Object.entries(inputs))
      if (fileHash(candidate, name) !== hash)
        throw new Refused(`standalone export changed during assembly: ${name}`);
    return {
      root: targetRoot(candidate),
      version: distribution.version,
      profileVersion: manifest.profile_version,
      files,
      inputs,
      fingerprint: digest(
        jsonText({
          files: Object.fromEntries([...files].map(([name, bytes]) => [name, digest(bytes)])),
        }),
      ),
    };
  }
}
