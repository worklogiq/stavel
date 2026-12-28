import type { ExecutionPacketOptions } from './lifecycle.types.js';

export interface SuccessorInput {
  capabilityId: string;
  itemId: string;
  predecessor: string;
  source: string;
  dispositions: Array<{
    id: string;
    replacement: string;
    outcome?: 'retained' | 'superseded' | 'pending' | 'requalification-required';
    rationale?: string;
  }>;
  impact?: {
    reviewSource?: string;
    reviewSha256?: string;
    reviewer: string;
    rationale: string;
    revisions: Array<{
      path: string;
      before: string | null;
      after: string | null;
      classification:
        | 'representation'
        | 'editorial'
        | 'changed-contract'
        | 'changed-mechanism'
        | 'changed-trust-boundary';
      affected: string[];
      rationale: string;
    }>;
    recoveries?: Array<{ source: string; original: string; sha256: string; provenance: string }>;
  };
  candidate: Omit<ExecutionPacketOptions, 'root' | 'config' | 'sourceRoot' | 'resolution'>;
}

export interface SuccessorSelection {
  recoveredProof?: Array<{ source: string; sha256: string; length: number; encoding: 'bytes-v1' }>;
  pointerContext?: string;
  scopeDigest?: string;
  trackerPath: string;
  successor: string;
  request: string;
  input: SuccessorInput;
  at: string;
}
