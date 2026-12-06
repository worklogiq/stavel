import type { MutationChange } from '../effects/effects.types.js';
import type { SourceReference } from './lifecycle.types.js';

export interface SourceReadResult {
  bytes: Buffer;
  inputs: Record<string, string | null>;
}

export interface SourcePreparation {
  reference: SourceReference;
  inputs: Record<string, string | null>;
  changes: MutationChange[];
}
