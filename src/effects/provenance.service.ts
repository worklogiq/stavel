import { Refused } from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';

import { AI_EFFECT_WARNING } from './provenance.defaults.js';
export { AI_EFFECT_WARNING } from './provenance.defaults.js';

export function effectProvenance(
  kind: 'deterministic' | 'agent-assisted' = 'deterministic',
  source?: string,
): NonNullable<MigrationPlan['execution']> {
  if (!['deterministic', 'agent-assisted'].includes(kind))
    throw new Refused('unsupported execution provenance');
  if (kind === 'agent-assisted' && !source?.trim())
    throw new Refused('AI-assisted changes require their actual instruction or review source');
  return {
    kind,
    ...(source ? { source } : {}),
    warnings: kind === 'agent-assisted' ? [AI_EFFECT_WARNING] : [],
  };
}
