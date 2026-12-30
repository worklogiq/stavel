import type { StoryConfig } from '../framework.types.js';
import { Refused, relativeName } from '../filesystem/filesystem.service.js';
import { fields, insist, list, stringValue } from '../philosophies/concept-policy.service.js';
import { passage } from '../philosophies/concept-sources.service.js';

export function storyRetirement(selection?: StoryConfig) {
  return selection
    ? { state: 'retired' as const, selection, requiresAmendment: selection.generation === 'always' }
    : undefined;
}

export const stages = [
  'explore',
  'experiment',
  'design',
  'plan',
  'execute',
  'review',
  'close',
] as const;
export type ContextStage = (typeof stages)[number] | 'inventory';
export type GateMode = 'off' | 'warn' | 'enforce';
export interface PendingPolicy {
  profile: 'worklogiq.full-lifecycle';
  pack: string;
  selection: string;
  revision: string;
  manifestSha256: string;
  policyDigest: string;
}
export interface ContextPolicy {
  pending?: PendingPolicy;
  schemaVersion: 1;
  use?: 'engineering' | 'checks-only';
  mode?: GateMode;
  legacyStages?: Array<{
    source: string;
    version: number;
    phase: number;
    label: string;
    stage: Exclude<ContextStage, 'inventory'>;
    decision: { ref: string; sha256: string };
  }>;
}

export function validateContextPolicy(input: unknown): ContextPolicy {
  fields(input, ['schemaVersion', 'use', 'mode', 'legacyStages', 'pending'], 'context policy');
  const value = input as ContextPolicy;
  insist(
    value.schemaVersion === 1 &&
      [undefined, 'engineering', 'checks-only'].includes(value.use) &&
      [undefined, 'off', 'warn', 'enforce'].includes(value.mode),
    'Unsupported context policy',
  );
  if (value.pending !== undefined) {
    const p = value.pending;
    fields(
      p,
      ['profile', 'selection', 'pack', 'revision', 'manifestSha256', 'policyDigest'],
      'pending policy',
    );
    insist(
      p.profile === 'worklogiq.full-lifecycle' &&
        [p.selection, p.pack].every((s) => stringValue(s) && /^[a-z][\w.-]*$/i.test(s)) &&
        stringValue(p.revision) &&
        /^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(p.revision) &&
        [p.manifestSha256, p.policyDigest].every((s) => stringValue(s) && /^[a-f0-9]{64}$/.test(s)),
      'Invalid pending preset',
    );
  }
  const phases = new Set<string>();
  for (const entry of list(value.legacyStages, 'legacy stages')) {
    fields(entry, ['source', 'version', 'phase', 'label', 'stage', 'decision'], 'legacy stage');
    const key = entry.source + '-v' + entry.version + ':' + entry.phase;
    insist(
      [entry.source, entry.label].every((v) => stringValue(v) && /^[a-z][a-z0-9.-]*$/.test(v)) &&
        [entry.version, entry.phase].every((n) => Number.isSafeInteger(n) && n > 0) &&
        stages.includes(entry.stage) &&
        !phases.has(key),
      'Ambiguous or invalid legacy stage',
    );
    phases.add(key);
    fields(entry.decision, ['ref', 'sha256'], 'legacy mapping decision');
    const { ref, sha256 } = entry.decision;
    insist(
      stringValue(ref) &&
        /^[^#?]+\.md(?:#[^#?]+)?$/i.test(ref) &&
        relativeName(ref.split('#')[0]) === ref.split('#')[0] &&
        typeof sha256 === 'string' &&
        /^[a-f0-9]{64}$/.test(sha256),
      'Invalid legacy stage decision',
    );
  }
  return value;
}

export class ContextSelectionError extends Refused {}

export function contextStage(
  root: string,
  policy: ContextPolicy | undefined,
  requested?: string,
  mode?: string,
) {
  const selected = mode?.toLowerCase();
  const normalized =
    selected === 'execute-strict' || selected === 'execute strict' ? 'execute' : selected;
  if (normalized !== undefined && normalized !== 'vibe' && !stages.some((s) => s === normalized))
    throw new ContextSelectionError('Select a named lifecycle mode or VIBE with its current stage');
  if (normalized === 'vibe' && !requested)
    throw new ContextSelectionError('VIBE requires its current stage');
  const input = requested ?? normalized ?? 'inventory';
  const mapping = policy?.legacyStages?.find(
    (m) => input === m.source + '-v' + m.version + ':' + m.phase + ':' + m.label,
  );
  const stage = mapping?.stage ?? input;
  if (
    (stage !== 'inventory' && !stages.some((s) => s === stage)) ||
    (normalized && normalized !== 'vibe' && normalized !== stage) ||
    (normalized === 'vibe' && stage === 'inventory')
  )
    throw new ContextSelectionError(
      'Use a named stage or an exact reviewed source-vVERSION:phase:label mapping',
    );
  if (mapping) {
    const decision = passage(root, mapping.decision.ref, mapping.decision.sha256);
    insist(
      decision.text.includes(input) && new RegExp('\\b' + stage + '\\b', 'i').test(decision.text),
      'Mapping decision does not identify the legacy alias and target stage',
    );
  }
  return {
    stage: stage as ContextStage,
    mode: normalized ?? stage,
    legacy: mapping ? { input, ...mapping } : undefined,
  };
}
