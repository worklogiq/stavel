import type { Diagnostic, MigrationPlan } from '../framework.types.js';
import type { ResolvedRepositoryConfiguration } from '../configuration/configuration.types.js';
import type { PhilosophyPackInspection } from './philosophy-packs.types.js';

export interface PhilosophyProfilePreflightOptions {
  root: string;
  configuration: ResolvedRepositoryConfiguration;
  lock: PhilosophyConsumerLock;
  previous?: LockedPhilosophyPack;
  inspection: PhilosophyPackInspection;
  profiles: LockedPhilosophyProfile[];
  profileIds?: string[];
  cachePath: string;
  allowDowngrade?: boolean;
}

/** Internal init projection; actual consumer preimages remain the mutation-plan inputs. */
export interface PhilosophyPlanningContext {
  configuration: ResolvedRepositoryConfiguration;
  projectedFiles?: ReadonlyMap<string, Buffer>;
  /** Pending canonical policy bytes; never accepted as authored Markdown link context. */
  projectedConfigurationFiles?: ReadonlyMap<string, Buffer>;
}

export interface PhilosophyPackSource {
  provider?: string;
  directory?: string;
  repository: string;
  ref: string;
  revision: string;
}

export interface PhilosophyAcquisitionOptions {
  provider?: string;
  directory?: string;
  kindMappings?: Record<string, string>;
  repository: string;
  ref: string;
  cacheRoot: string;
  /** Explicit transport override, principally for private hosts and local Git remotes. */
  remote?: string;
  target?: string;
}

export interface PhilosophyAcquisitionResult {
  packRoot: string;
  source: PhilosophyPackSource;
}

export interface LockedPhilosophyPack {
  retained?: Array<
    Pick<
      LockedPhilosophyPack,
      'source' | 'version' | 'manifestSha256' | 'cachePath' | 'contentHashes'
    > & { ids: string[] }
  >;
  omissions?: Array<{ scope: string; id: string; reason: string }>;
  selectionProfile?: LockedPhilosophyProfile;
  kindMappings?: Record<string, string>;
  id: string;
  version: string;
  source: PhilosophyPackSource;
  manifestSha256: string;
  cachePath: string;
  contentHashes: Record<string, string>;
  selections: Array<{ id: string; target: string; managedSha256: string; authoredSha256?: string }>;
  profiles?: LockedPhilosophyProfile[];
}

/** Profiles retain their own accepted source when only written documents are updated. */
export interface LockedPhilosophyProfile {
  id: string;
  version: string;
  source: PhilosophyPackSource;
  manifestSha256: string;
  cachePath: string;
}

export interface PhilosophyConsumerLock {
  pinModel?: 'subjects';
  schemaVersion: 1 | 2;
  packs: LockedPhilosophyPack[];
}

export interface PhilosophyPackPlanningOptions {
  only?: string;
  selectionProfile?: string;
  omissions?: LockedPhilosophyPack['omissions'];
  renames?: Record<string, string>;
  kindMappings?: Record<string, string>;
  root: string;
  packRoot: string;
  mode: 'adopt' | 'update';
  source: PhilosophyPackSource;
  selections: Array<{ id: string; target: string; template?: string }>;
  profiles?: string[];
  profilesOnly?: boolean;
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
  upstream?: {
    state: 'unknown' | 'unavailable' | 'compared';
    reason?: string;
    comparison?: unknown;
  };
  provenance?: Array<{ path: string; target: string; state: 'stale' | 'current' }>;
  root: string;
  state: 'not-adopted' | 'intact' | 'modified' | 'invalid';
  packs: Array<{
    id: string;
    version: string;
    source: PhilosophyPackSource;
    targets: Array<{
      id: string;
      target: string;
      intact: boolean;
      source?: PhilosophyPackSource;
      version?: string;
      authoredChanged?: boolean;
    }>;
    omissions?: LockedPhilosophyPack['omissions'];
    selectionProfile?: LockedPhilosophyProfile;
    profiles?: Array<{ id: string; version: string; intact: boolean }>;
  }>;
  diagnostics: Diagnostic[];
}
