import type {
  ConfigurationAmendment,
  ConfigurationDecision,
  ResolvedRepositoryConfiguration,
} from '../configuration/configuration.types.js';
import type {
  AnswersDocument,
  CreatePlanOptions,
  Distribution,
  FrameworkConfig,
  Inspection,
  NamingConvention,
  Track,
} from '../framework.types.js';

export interface PlanningOptions extends CreatePlanOptions {
  configurationHome?: 'root' | 'directory';
  scope?: string;
  taskAmendments?: ConfigurationAmendment[];
}

export interface PlanningContext {
  options: PlanningOptions;
  root: string;
  track: Track;
  mode: NonNullable<CreatePlanOptions['mode']>;
  normalizedAnswers: AnswersDocument;
  distribution: Distribution;
  resolved: ResolvedRepositoryConfiguration;
  configurationHome: 'root' | 'directory';
  decisions: Record<string, unknown>;
  bootstrap?: ReturnType<typeof import('./bootstrap-coverage.service.js').bootstrapCoverage>;
  projectOwner: string;
  persistedDecisions: Map<string, ConfigurationDecision>;
  config: FrameworkConfig;
  frameworkRoot: string | undefined;
  naming: NamingConvention;
  inspection: Inspection;
  inputs: Record<string, string | null>;
  desired: Map<string, Buffer>;
  philosophyProfileBase?: FrameworkConfig;
  reasons: Map<string, string>;
  origins: Record<string, string>;
  mapping: Record<string, string>;
  retiredAssets?: Record<string, { source: string; sha256: string; retained: boolean }>;
  protectedDeliverySources?: Set<string>;
  /** Pack-managed envelopes/cache/lock are not framework full-file installation assets. */
  philosophyOwnedPaths?: Set<string>;
  existingPhilosophyOwnedPaths?: Set<string>;
  packPhilosophyAuthority?: boolean;
  philosophySourceInventories?: import('../framework.types.js').SourceInventory[];
  philosophyExecution?: import('../framework.types.js').MigrationPlan['execution'];
  philosophyOperations?: import('../framework.types.js').MigrationPlan['operations'];
}

export interface PlannedCatalogAssets {
  catalogMapping: Record<string, string>;
  repositoryTemplates: Set<string>;
}

export interface PlanningEntrypoints {
  index: string;
  constitution: string;
  profile: string;
}

export interface PlannedRepositoryDocuments {
  entrypoints: PlanningEntrypoints;
  values: Record<string, string>;
}

export interface PlannedInstructionRouting {
  agentsExisting: Buffer | null;
  priorManifest: Record<string, unknown> | null;
  entrypoint: 'AGENTS.md' | 'stavel-agents.policy.md';
}
