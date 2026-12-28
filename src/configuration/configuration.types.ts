import type { FrameworkConfig } from '../framework.types.js';
import type { LockedPhilosophyProfile } from '../philosophies/philosophy-planning.types.js';

export interface AcceptedProfileConfiguration {
  packId: string;
  profile: LockedPhilosophyProfile;
  configuration: FrameworkConfig;
}

export interface ConfigurationOwner {
  declaration?: import('../artifact/capability.types.js').CapabilityDeclaration;
  manifest?: string;
  alternateRoots?: string[];
  id: string;
  role: 'product' | 'capability' | 'feature' | 'contract-topic' | 'grouping';
  path: string;
  parent?: string;
  canonical?: Record<string, string>;
}

export interface ConfigurationDefinition {
  id: string;
  version?: number;
  required?: boolean;
  dependencies?: string[];
  [key: string]: unknown;
}

export type ConfigurationCollection = 'artifacts' | 'sections' | 'questions' | 'checks';

export type ConfigurationDefinitions = Partial<
  Record<ConfigurationCollection, Record<string, ConfigurationDefinition>>
>;

export interface ConfigurationAmendment {
  id: string;
  collection: ConfigurationCollection;
  target: string;
  action: 'add' | 'omit' | 'replace';
  value?: ConfigurationDefinition;
  reason: string;
  source: string;
  scope?: string;
  baseVersion?: number;
}

export interface ConfigurationDecision {
  id: string;
  value: unknown;
  scope: string;
  source: string;
  status: 'accepted' | 'proposed' | 'deferred';
  [key: string]: unknown;
}

export interface ConfigurationScope {
  id: string;
  path?: string;
  configuration: FrameworkConfig;
  amendments?: ConfigurationAmendment[];
}

export interface ConfigurationOrigin {
  source: string;
  layer: 'baseline' | 'philosophy' | 'repository' | 'scope' | 'task' | 'explicit';
}

export interface ResolvedRepositoryConfiguration {
  root: string;
  kind: 'absent' | 'legacy-root' | 'configured-directory' | 'explicit';
  config: FrameworkConfig;
  baseline: { id: string; version: number; sha256: string; path?: string; origin?: 'legacy-root' };
  baselineProfile: FrameworkConfig;
  /** Accepted baseline plus selected pinned profiles, before repository overrides. */
  profileBase?: FrameworkConfig;
  provenance: Record<string, ConfigurationOrigin>;
  inputs: Record<string, string | null>;
  decisions: ConfigurationDecision[];
  decisionSchema?: 1 | 2;
  reviewRef?: string;
  owners: ConfigurationOwner[];
  definitions: ConfigurationDefinitions;
  layout?: { baseline: string; topics: Record<string, string> };
  baselineUpgrade?: {
    from: ResolvedRepositoryConfiguration['baseline'];
    to: ResolvedRepositoryConfiguration['baseline'];
    changes: Array<{
      path: string;
      kind: 'add' | 'remove' | 'update';
      before?: unknown;
      after?: unknown;
    }>;
  };
}

export interface ResolveRepositoryConfigurationOptions {
  /** Proposed configuration bytes for non-mutating evaluation only. */
  preview?: ReadonlyMap<string, Buffer>;
  root: string;
  packagedBaseline: FrameworkConfig;
  packagedDefinitions?: ConfigurationDefinitions;
  explicitConfig?: FrameworkConfig;
  scope?: string;
  taskAmendments?: ConfigurationAmendment[];
  upgradeBaseline?: boolean;
}

export type DirectoryConfigurationFilesOptions = {
  config: FrameworkConfig;
  baseline: FrameworkConfig;
  decisions?: ConfigurationDecision[];
  previous?: ResolvedRepositoryConfiguration;
  explicit?: FrameworkConfig;
  inherited?: FrameworkConfig;
};

export type ConfigurationValue = { present: boolean; value?: unknown };
