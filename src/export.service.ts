import fs from 'node:fs';
import path from 'node:path';
import type { AssetCatalog } from './framework.types.js';
import { locateDistribution } from './distribution.service.js';
import { contained, digest, fileBytes, fileHash, jsonText, Refused, targetRoot, validateDestinations, walkFiles, writeExclusive } from './filesystem.service.js';
import { rewriteMarkdownLinks } from './markdown.service.js';

/** Pure, complete portable export assembly, shared by export and managed installation. */
export function assembleSkillExport(options: { sourceRoot?: string } = {}): { root: string; version: string; profileVersion: string; files: Map<string, Buffer>; inputs: Record<string, string | null>; fingerprint: string } {
  let distribution = locateDistribution(options.sourceRoot);
  const source = distribution.root;
  const inputs: Record<string, string | null> = {};
  const read = (name: string): Buffer | null => { const bytes = fileBytes(source, name); const hash = bytes === null ? null : digest(bytes); if (name in inputs && inputs[name] !== hash) throw new Refused(`export source changed during assembly: ${name}`); inputs[name] = hash; return bytes; };
  for (const name of ['config/assets.catalog.json', 'config/default.profile.json', 'config/decisions.catalog.json', 'VERSION', 'package.json']) read(name);
  distribution = locateDistribution(source);
  const skillDirectory = distribution.catalog.skill?.source ?? 'skills/stavel';
  if (!fs.existsSync(contained(source, skillDirectory))) throw new Refused('export from the source package so skill metadata and provenance have one owner');
  const skillEntrypoint = read(`${skillDirectory}/SKILL.md`);
  if (!skillEntrypoint?.toString('utf8').trim()) throw new Refused(`required skill entrypoint is missing or empty: ${skillDirectory}/SKILL.md`);
  const files = new Map<string, Buffer>();
  const catalog: AssetCatalog = structuredClone(distribution.catalog);
  const mapping: Record<string, string> = {};
  for (const asset of catalog.assets) {
    const bytes = read(asset.source);
    if (!bytes) throw new Refused(`missing portable source asset: ${asset.source}`);
    const name = `assets/framework/${asset.source}`;
    files.set(name, bytes); mapping[asset.source] = name;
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
  files.set('LICENSE', license); files.set('assets/framework/LICENSE', license);
  for (const filename of walkFiles(source, skillDirectory, { includeHidden: true })) files.set(filename.slice(skillDirectory.length + 1), read(filename)!);
  const cli = read('dist/stavel.cli.cjs');
  if (!cli) throw new Refused('built CLI is missing; run npm run build before exporting the standalone skill');
  files.set('scripts/stavel.cli.cjs', cli);
  if (catalog.assets.some(asset => asset.role === 'git-hook-runtime')) {
    const guard = read('dist/stavel.git-hook.cjs');
    if (!guard) throw new Refused('packaged Git hook runtime is missing; rebuild the complete package');
    files.set('scripts/stavel.git-hook.cjs', guard);
  }
  const markdownCli = read('dist/mdcomposer.cli.cjs');
  if (!markdownCli) throw new Refused('packaged mdcomposer CLI is missing; run npm run build before exporting');
  files.set('scripts/mdcomposer.cli.cjs', markdownCli);
  const notices = read('dist/THIRD-PARTY-NOTICES.txt');
  if (!notices?.toString('utf8').trim()) throw new Refused('required bundled THIRD-PARTY-NOTICES.txt is missing or empty; rebuild the complete package');
  for (const name of walkFiles(source, 'dist')) {
    if (name.endsWith('.LEGAL.txt') || path.posix.basename(name) === 'THIRD-PARTY-NOTICES.txt') files.set(`scripts/${path.posix.basename(name)}`, read(name)!);
  }
  const originsPath = 'docs/internal/dev/framework-origins.overview.md';
  const origins = read(originsPath);
  if (origins) files.set('ORIGINS.md', Buffer.from(rewriteMarkdownLinks(origins.toString('utf8'), originsPath, 'ORIGINS.md', mapping)));
  files.set('assets/manifest.json', Buffer.from(jsonText({ product: 'stavel', framework_version: distribution.version, profile_version: `${distribution.config.id ?? 'default'}@${distribution.config.version ?? 1}`, files: Object.fromEntries([...files].map(([name, data]) => [name, digest(data)])) })));
  validateDestinations([...files.keys()]);
  for (const [name, hash] of Object.entries(inputs)) if (fileHash(source, name) !== hash) throw new Refused(`export source changed during assembly: ${name}`);
  const profileVersion = `${distribution.config.id ?? 'default'}@${distribution.config.version ?? 1}`;
  return { root: source, version: distribution.version, profileVersion, files, inputs, fingerprint: digest(jsonText({ files: Object.fromEntries([...files].map(([name, bytes]) => [name, digest(bytes)])) })) };
}

/** Reuse a complete verified standalone bundle when its own matching runtime is executing. */
export function assembleManagedSkillExport(options: { sourceRoot?: string } = {}): ReturnType<typeof assembleSkillExport> {
  try { return assembleSkillExport(options); }
  catch (original) {
    let candidate: string;
    if (options.sourceRoot) {
      const root = targetRoot(options.sourceRoot);
      if (fs.existsSync(contained(root, 'assets/manifest.json'))) candidate = root;
      else if (path.basename(root) === 'framework' && path.basename(path.dirname(root)) === 'assets') candidate = path.resolve(root, '..', '..');
      else throw original;
    } else candidate = path.resolve(locateDistribution().root, '..', '..');
    if (!fs.existsSync(contained(candidate, 'assets/manifest.json')) || !fs.existsSync(contained(candidate, 'SKILL.md'))) throw original;
    const manifestBytes = fileBytes(candidate, 'assets/manifest.json')!;
    let manifest: { product: string; framework_version: string; profile_version: string; files: Record<string, string> };
    try { manifest = JSON.parse(manifestBytes.toString('utf8')); } catch { throw new Refused('invalid standalone export manifest JSON'); }
    if (!manifest || Object.keys(manifest).sort().join('|') !== 'files|framework_version|product|profile_version' || manifest.product !== 'stavel' || typeof manifest.framework_version !== 'string' || !manifest.framework_version || typeof manifest.profile_version !== 'string' || !manifest.profile_version || !manifest.files || typeof manifest.files !== 'object' || Array.isArray(manifest.files)) throw new Refused('unsupported standalone export manifest schema');
    const names = Object.keys(manifest.files); validateDestinations(names);
    if (names.includes('assets/manifest.json')) throw new Refused('standalone export manifest cannot own itself');
    const inputs: Record<string, string | null> = { 'assets/manifest.json': digest(manifestBytes) };
    const files = new Map<string, Buffer>();
    for (const name of names) {
      const bytes = fileBytes(candidate, name);
      if (!/^[0-9a-f]{64}$/.test(manifest.files[name]) || !bytes || digest(bytes) !== manifest.files[name]) throw new Refused(`standalone export integrity mismatch: ${name}`);
      inputs[name] = digest(bytes); files.set(name, bytes);
    }
    const distribution = locateDistribution(contained(candidate, 'assets/framework'));
    const required = ['SKILL.md', 'scripts/stavel.cli.cjs', 'scripts/mdcomposer.cli.cjs', 'scripts/THIRD-PARTY-NOTICES.txt', 'LICENSE', 'assets/framework/LICENSE', 'assets/VERSION', 'assets/framework/VERSION', 'assets/framework/config/assets.catalog.json', 'assets/framework/config/default.profile.json', 'assets/framework/config/decisions.catalog.json', ...distribution.catalog.assets.map(asset => `assets/framework/${asset.source}`)];
    if (distribution.catalog.assets.some(asset => asset.role === 'git-hook-runtime')) required.push('scripts/stavel.git-hook.cjs');
    for (const name of required) if (!files.has(name)) throw new Refused(`complete standalone export is missing: ${name}`);
    if (!files.get('scripts/THIRD-PARTY-NOTICES.txt')!.toString('utf8').trim()) throw new Refused('standalone export bundled THIRD-PARTY-NOTICES.txt is empty');
    if (!files.get('SKILL.md')!.toString('utf8').trim() || distribution.version !== manifest.framework_version || `${distribution.config.id ?? 'default'}@${distribution.config.version ?? 1}` !== manifest.profile_version) throw new Refused('standalone export version/profile/entrypoint identity mismatch');
    files.set('assets/manifest.json', manifestBytes);
    for (const [name, hash] of Object.entries(inputs)) if (fileHash(candidate, name) !== hash) throw new Refused(`standalone export changed during assembly: ${name}`);
    return { root: targetRoot(candidate), version: distribution.version, profileVersion: manifest.profile_version, files, inputs, fingerprint: digest(jsonText({ files: Object.fromEntries([...files].map(([name, bytes]) => [name, digest(bytes)])) })) };
  }
}

export function exportSkill(options: { output: string; sourceRoot?: string; dryRun?: boolean }): { ok: true; output: string; created: string[]; reused: string[] } {
  const { files } = assembleSkillExport(options);
  const output = targetRoot(options.output);
  const created: string[] = [];
  const reused: string[] = [];
  for (const [name, content] of files) {
    const existing = fileBytes(output, name);
    if (existing) {
      if (!existing.equals(content)) throw new Refused(`no files written; differing export destination requires review: ${name}`);
      reused.push(name);
    } else created.push(name);
  }
  if (!options.dryRun) {
    for (const name of created) {
      try { writeExclusive(output, name, files.get(name)!); }
      catch (error) { throw new Refused(`export stopped at ${name}; earlier writes may remain, inspect before retrying: ${(error as Error).message}`); }
    }
  }
  return { ok: true, output, created, reused };
}
