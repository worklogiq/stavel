import type { Alignment, SourceInventory } from '../framework.types.js';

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
  sourceInventories?: SourceInventory[];
  sourceReferences?: import('../lifecycle/lifecycle.types.js').SourceReference[];
  kind?: 'deterministic' | 'agent-assisted';
  source?: string;
  version?: string;
  profileVersion?: string;
}
