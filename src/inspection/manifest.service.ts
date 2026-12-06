import fs from 'node:fs';

import { Refused, contained, readJson } from '../filesystem/filesystem.service.js';

export function loadManifest(root: string): Record<string, unknown> | null {
  const previousNames = [
    '.constitutional-dev.json',
    'constitutional-dev.config.json',
    '.constitutional-dev',
    'constitutional-dev-agents.policy.md',
    'AGENTS.constitutional-dev.md',
  ];
  for (const name of previousNames)
    if (fs.existsSync(contained(root, name)))
      throw new Refused(
        `Constitutional Dev installation detected: ${name}. ` +
          'Stavel is a clean restart; use a separate target or explicitly retire the old installation ' +
          'after preserving its files. Automatic legacy migration is not supported.',
      );
  if (!fs.existsSync(contained(root, '.stavel.json'))) return null;
  const value = readJson<Record<string, unknown>>(contained(root, '.stavel.json'));
  if (
    !value ||
    Array.isArray(value) ||
    ![2, 3].includes(Number(value.format)) ||
    value.product !== 'stavel'
  )
    throw new Refused(
      'unsupported Stavel manifest; expected product "stavel" and format 2 or 3. ' +
        'Legacy installations are not supported.',
    );
  if (
    typeof value.framework_path !== 'string' ||
    !['greenfield', 'existing', 'research'].includes(String(value.track))
  )
    throw new Refused('manifest needs a relative framework_path and a valid track');
  contained(root, value.framework_path);
  if (
    typeof value.entrypoint !== 'string' ||
    !['AGENTS.md', 'stavel-agents.policy.md'].includes(value.entrypoint)
  )
    throw new Refused('manifest has an unsupported entrypoint');
  if (!value.files || typeof value.files !== 'object' || Array.isArray(value.files))
    throw new Refused('manifest files must map relative filenames to SHA-256 digests');
  for (const [name, hash] of Object.entries(value.files)) {
    contained(root, name);
    if (typeof hash !== 'string' || !/^[0-9a-f]{64}$/.test(hash))
      throw new Refused(`manifest has an invalid digest: ${name}`);
  }
  if (value.format === 3) {
    if (
      value.delivery_profile !== 'lean' ||
      !value.repository_templates ||
      typeof value.repository_templates !== 'object' ||
      Array.isArray(value.repository_templates)
    )
      throw new Refused('unsupported lean manifest delivery/template ownership');
    for (const [name, entry] of Object.entries(
      value.repository_templates as Record<string, unknown>,
    )) {
      contained(root, name);
      const record = entry as Record<string, unknown>;
      if (
        !record ||
        typeof record.source !== 'string' ||
        typeof record.seed_sha256 !== 'string' ||
        !/^[a-f0-9]{64}$/.test(record.seed_sha256)
      )
        throw new Refused('invalid repository template seed provenance');
      contained(root, record.source);
    }
  }
  return value;
}
