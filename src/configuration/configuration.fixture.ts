import fs from 'node:fs';
import path from 'node:path';

/** A complete isolated distribution for accepted-baseline upgrade scenarios. */
export function copiedSource(directory: string, sourceRoot = process.cwd()): string {
  const source = path.join(directory, 'policy-source');
  const catalog = JSON.parse(
    fs.readFileSync(path.join(sourceRoot, 'config/assets.catalog.json'), 'utf8'),
  );
  const names = new Set<string>([
    'config/assets.catalog.json',
    'config/decisions.catalog.json',
    'config/default.profile.json',
    'LICENSE',
    ...catalog.assets.map((asset: { source: string }) => asset.source),
  ]);
  for (const name of names) {
    const destination = path.join(source, name);
    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(path.join(sourceRoot, name), destination);
  }
  fs.writeFileSync(path.join(source, 'VERSION'), '0.2.0');
  return source;
}
