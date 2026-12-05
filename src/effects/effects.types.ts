import type { Alignment } from '../framework.types.js';

export interface MutationChange {
  path: string;
  content: string | Buffer | null;
  reason: string;
}

export interface MutationPlanOptions {
  root: string;
  alignment: Alignment;
  changes: MutationChange[];
  inputs?: Record<string, string | null>;
  kind?: 'deterministic' | 'agent-assisted';
  source?: string;
  version?: string;
}
