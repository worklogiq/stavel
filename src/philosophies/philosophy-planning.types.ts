import type { Diagnostic, MigrationPlan } from '../framework.types.js';
import type { ResolvedRepositoryConfiguration } from '../configuration/configuration.types.js';

/** Internal init projection; actual consumer preimages remain the mutation-plan inputs. */
export interface PhilosophyPlanningContext {
  configuration: ResolvedRepositoryConfiguration;
  projectedFiles?: ReadonlyMap<string, Buffer>;
}

export interface PhilosophyPackSource {
  repository: string;
  ref: string;
  revision: string;
}

export interface LockedPhilosophyPack {
  id: string;
  version: string;
  source: PhilosophyPackSource;
  manifestSha256: string;
  cachePath: string;
  contentHashes: Record<string, string>;
  selections: Array<{ id: string; target: string; managedSha256: string }>;
}

export interface PhilosophyConsumerLock {
  schemaVersion: 1;
  packs: LockedPhilosophyPack[];
}

export interface PhilosophyPackPlanningOptions {
  root: string;
  packRoot: string;
  mode: 'adopt' | 'update';
  source: PhilosophyPackSource;
  selections: Array<{ id: string; target: string; template?: string }>;
  alignment: { confirmed: boolean; instruction: string };
  allowDowngrade?: boolean;
  semanticReviews?: Array<{ id: string; target: string; sha256: string; source: string }>;
  selectionMigration?: {
    source: string;
    retainedRemovals: Array<{ id: string; target: string }>;
  };
}

export type PhilosophyAdoptionRequest = Omit<
  PhilosophyPackPlanningOptions,
  'root' | 'mode' | 'allowDowngrade'
>;

export interface PhilosophyReviewProposal {
  id: string;
  target: string;
  beforeHash: string | null;
  afterHash: string;
  reviewSha256: string;
  content: string;
  reason: string;
}

export type PhilosophyPackPlanningResult =
  | { state: 'preview'; plan: MigrationPlan }
  | { state: 'review-required'; proposals: PhilosophyReviewProposal[] };

export interface PhilosophyStatusReport {
  root: string;
  state: 'not-adopted' | 'intact' | 'modified' | 'invalid';
  packs: Array<{
    id: string;
    version: string;
    source: PhilosophyPackSource;
    targets: Array<{ id: string; target: string; intact: boolean }>;
  }>;
  diagnostics: Diagnostic[];
}
