import fs from 'node:fs';
import path from 'node:path';
import { assertNoLinks, Refused } from '../filesystem/filesystem.service.js';
import type { PhilosophyAdoptionRequest } from './philosophy-planning.types.js';

/** One bounded request reader for standalone adoption and compound initialization. */
export function readPhilosophyRequest(filename: string): PhilosophyAdoptionRequest {
  const file = path.resolve(filename);
  assertNoLinks(file);
  if (!fs.statSync(file).isFile() || fs.statSync(file).size > 1024 * 1024)
    throw new Refused('philosophy request must be a file at most 1 MiB');
  const bytes = fs.readFileSync(file);
  const text = bytes.toString('utf8');
  if (bytes.length > 1024 * 1024 || !Buffer.from(text).equals(bytes))
    throw new Refused('philosophy request exceeds 1 MiB or is not valid UTF-8');
  let input: PhilosophyAdoptionRequest;
  try {
    input = JSON.parse(text.replace(/^\uFEFF/, '')) as PhilosophyAdoptionRequest;
  } catch {
    throw new Refused('philosophy request must contain valid JSON');
  }
  if (!input || typeof input !== 'object' || Array.isArray(input))
    throw new Refused('philosophy input must be a request object');
  for (const key of Object.keys(input))
    if (
      ![
        'packRoot',
        'source',
        'selections',
        'profiles',
        'profilesOnly',
        'alignment',
        'semanticReviews',
        'selectionMigration',
      ].includes(key)
    )
      throw new Refused(`unsupported philosophy input field: ${key}`);
  return input;
}
