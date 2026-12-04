import { digest, jsonText } from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';

export function planDigest(plan: MigrationPlan): string {
  const copy = { ...plan, id: '' };
  return digest(jsonText(copy));
}
