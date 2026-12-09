import fs from 'node:fs';
import path from 'node:path';
import { locateDistribution } from '../distribution/distribution.service.js';
import { assetDelivery } from '../distribution/asset-delivery.service.js';
import {
  Refused,
  contained,
  digest,
  fileBytes,
  fileHash,
  jsonText,
  validateDestinations,
  walkFiles,
} from '../filesystem/filesystem.service.js';
import type { AssetCatalog } from '../framework.types.js';
import { rewriteMarkdownLinks } from '../markdown/markdown.service.js';
import type { AssembledSkillExport, SkillExportOptions } from './export.types.js';

/** Pure, complete portable export assembly, shared by export and managed installation. */
export function assembleSkillExport(options: SkillExportOptions = {}): AssembledSkillExport {
  let distribution = locateDistribution(options.sourceRoot);
  const source = distribution.root;
  const inputs: Record<string, string | null> = {};
  const read = (name: string): Buffer | null => {
    const bytes = fileBytes(source, name);
    const hash = bytes === null ? null : digest(bytes);
    if (name in inputs && inputs[name] !== hash)
      throw new Refused(`export source changed during assembly: ${name}`);
    inputs[name] = hash;
    return bytes;
  };
  for (const name of [
    'config/assets.catalog.json',
    'config/default.profile.json',
    'config/decisions.catalog.json',
    'VERSION',
    'package.json',
  ])
    read(name);
  distribution = locateDistribution(source);
  const skillDirectory = distribution.catalog.skill?.source ?? 'skills/stavel';
  if (!fs.existsSync(contained(source, skillDirectory)))
    throw new Refused(
      'export from the source package so skill metadata and provenance have one owner',
    );
  const skillEntrypoint = read(`${skillDirectory}/SKILL.md`);
  if (!skillEntrypoint?.toString('utf8').trim())
    throw new Refused(`required skill entrypoint is missing or empty: ${skillDirectory}/SKILL.md`);
  const files = new Map<string, Buffer>();
  const catalog: AssetCatalog = structuredClone(distribution.catalog);
  const mapping: Record<string, string> = {};
  for (const asset of catalog.assets) {
    const delivery = assetDelivery(catalog, asset, 'skill');
    if (!delivery) continue;
    const bytes = read(asset.source);
    if (!bytes) throw new Refused(`missing portable source asset: ${asset.source}`);
    const name = `assets/framework/${delivery.path}`;
    files.set(name, bytes);
    mapping[asset.source] = name;
  }
  for (const filename of ['config/default.profile.json', 'config/decisions.catalog.json']) {
    const bytes = read(filename);
    if (bytes) files.set(`assets/framework/${filename}`, bytes);
  }
  files.set('assets/framework/config/assets.catalog.json', Buffer.from(jsonText(catalog)));
  files.set('assets/framework/VERSION', Buffer.from(`${distribution.version}\n`));
  files.set('assets/VERSION', Buffer.from(`${distribution.version}\n`));
  const license = read('LICENSE');
  if (!license) throw new Refused('upstream license is missing');
  files.set('LICENSE', license);
  files.set('assets/framework/LICENSE', license);
  for (const filename of walkFiles(source, skillDirectory, { includeHidden: true }))
    files.set(filename.slice(skillDirectory.length + 1), read(filename)!);
  const cli = read('dist/stavel.cli.cjs');
  if (!cli)
    throw new Refused(
      'built CLI is missing; run npm run build before exporting the standalone skill',
    );
  files.set('scripts/stavel.cli.cjs', cli);
  if (catalog.assets.some((asset) => asset.role === 'git-hook-runtime')) {
    const guard = read('dist/stavel.git-hook.cjs');
    if (!guard)
      throw new Refused('packaged Git hook runtime is missing; rebuild the complete package');
    files.set('scripts/stavel.git-hook.cjs', guard);
  }
  const markdownCli = read('dist/mdcomposer.cli.cjs');
  if (!markdownCli)
    throw new Refused('packaged mdcomposer CLI is missing; run npm run build before exporting');
  files.set('scripts/mdcomposer.cli.cjs', markdownCli);
  const notices = read('dist/THIRD-PARTY-NOTICES.txt');
  if (!notices?.toString('utf8').trim())
    throw new Refused(
      'required bundled THIRD-PARTY-NOTICES.txt is missing or empty; ' +
        'rebuild the complete package',
    );
  for (const name of walkFiles(source, 'dist')) {
    if (name.endsWith('.LEGAL.txt') || path.posix.basename(name) === 'THIRD-PARTY-NOTICES.txt')
      files.set(`scripts/${path.posix.basename(name)}`, read(name)!);
  }
  // Export declared portable attribution, never the checkout's local work history.
  const originsPath = 'docs/internal/dev/philosophy-extraction.overview.md';
  const origins = mapping[originsPath] ? read(originsPath) : null;
  if (origins)
    files.set(
      'ORIGINS.md',
      Buffer.from(
        rewriteMarkdownLinks(origins.toString('utf8'), originsPath, 'ORIGINS.md', mapping),
      ),
    );
  files.set(
    'assets/manifest.json',
    Buffer.from(
      jsonText({
        product: 'stavel',
        framework_version: distribution.version,
        profile_version: `${distribution.config.id ?? 'default'}@${distribution.config.version ?? 1}`,
        files: Object.fromEntries([...files].map(([name, data]) => [name, digest(data)])),
      }),
    ),
  );
  validateDestinations([...files.keys()]);
  for (const [name, hash] of Object.entries(inputs))
    if (fileHash(source, name) !== hash)
      throw new Refused(`export source changed during assembly: ${name}`);
  const profileVersion = `${distribution.config.id ?? 'default'}@${distribution.config.version ?? 1}`;
  return {
    root: source,
    version: distribution.version,
    profileVersion,
    files,
    inputs,
    fingerprint: digest(
      jsonText({
        files: Object.fromEntries([...files].map(([name, bytes]) => [name, digest(bytes)])),
      }),
    ),
  };
}
