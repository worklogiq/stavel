import type { ResolvedRepositoryConfiguration } from '../configuration/configuration.types.js';
import type { Alignment, FrameworkConfig, MigrationPlan } from '../framework.types.js';

export interface ExecutionCheck {
  id: string;
  state: 'passed' | 'failed' | 'skipped' | 'unavailable';
  required: boolean;
  evidence: string;
  description?: string;
}

export type ArchiveOrigin =
  | { packetId: string; workId?: never; workOwnerId?: never }
  | { workId: string; workOwnerId: string; packetId?: never };

export type ArchiveReferenceEvent = ArchiveOrigin & {
  kind: 'archive-reference-rebase';
  changes: Array<{ from: { path: string; sha256: string }; to: { path: string; sha256: string } }>;
};

export interface SliceExecution {
  schemaVersion: 1 | 2;
  packetId: string;
  sliceId: string;
  status: 'planned' | 'in-progress' | 'complete' | 'cancelled';
  evidence: string[];
  checks: ExecutionCheck[];
  review?: { state: 'passed' | 'required'; source: string };
  result?: string;
  sourceHashes?: Record<string, string>;
  sourceReferences?: Record<string, SourceReference>;
  referenceHistory?: ArchiveReferenceEvent[];
}

export interface PacketManifest {
  proposalRef?: string;
  selection?: { registryFile: string; itemId: string; capabilityId: string; statusFile: string };
  predecessor?: string;
  schemaVersion: 1 | 2;
  id: string;
  ownerPath: string;
  plan?: string;
  designs: Array<{ path: string; sha256: string; reference?: SourceReference }>;
  review: {
    kind: 'accepted-design' | 'task-exception' | 'design-selection';
    receipt?: { grant: string; subject: string; sha256: string };
    source: string;
    sha256?: string;
    reference?: SourceReference;
  };
  slices: Array<{ id: string; path: string; dependencies: string[] }>;
  prerequisiteEvidence: Record<string, { path: string; sha256: string; scope?: 'execution-state' }>;
  macro: string;
  stories: string[];
  archive?: { sourceHome: string; sourceHashes: Record<string, string | null> };
  migration?: {
    schemaVersion: 1;
    from: 'provisional-execution-fields';
    sources: Record<string, string>;
    source: string;
  };
  referenceHistory?: ArchiveReferenceEvent[];
}

export interface DeliverySlice {
  id: string;
  title: string;
  objective: string;
  endpoint: string;
  dependencies?: string[];
  checks: string[];
}

export interface ProvisionalSliceMapping {
  id: string;
  path: string;
  dependencies: string[];
  status: SliceExecution['status'];
  result?: string;
  evidence: string[];
  checks: ExecutionCheck[];
  review?: SliceExecution['review'];
}

export interface ProvisionalPacketMapping {
  manifestFile: string;
  packetId: string;
  ownerPath: string;
  macro: string;
  plan?: string;
  designs: string[];
  review: PacketManifest['review'];
  slices: ProvisionalSliceMapping[];
}

export type ExecutionPacketOptions = {
  scope?: string;
  proposalRef?: string;
  root: string;
  sourceRoot?: string;
  resolution?: ResolvedRepositoryConfiguration;
  packetId: string;
  ownerPath: string;
  owner: string;
  title: string;
  designs: string[];
  review?: PacketManifest['review'];
  substantial?: boolean;
  slices: DeliverySlice[];
  alignment: Alignment;
  config: FrameworkConfig;
  branch?: string;
  facts?: Record<string, string>;
  /** @deprecated Only false is accepted. Existing stories remain inputs. */
  stories?: boolean;
  /** @deprecated Refused for new packets. */
  storyContent?: string;
  referenceMode?: 'legacy' | 'versioned';
  retainSources?: boolean;
  prerequisiteEvidence?: Record<string, string>;
};

export type SourceReference = {
  schemaVersion: 1;
  path: string;
  sha256: string;
} & (
  | { kind: 'file' }
  | { kind: 'section'; section: string }
  | { kind: 'git'; commit: string; blob: string; fallback?: string }
  | { kind: 'object'; object: string }
);

export type ExecutionPacketResult = {
  state: 'input-required' | 'preview';
  questions: string[];
  plan?: MigrationPlan;
  manifest?: PacketManifest;
};

export type ExecutionPacketReadResult = {
  designReview: ReturnType<typeof import('./review-policy.service.js').evaluateDesignReview>;
  root: string;
  manifest: PacketManifest;
  states: SliceExecution[];
  inputs: Record<string, string | null>;
  sourceReferences: SourceReference[];
  ready: string[];
  closed: boolean;
};

export type PacketMigrationOptions = {
  documentation?: FrameworkConfig['documentation'];
  root: string;
  alignment: Alignment;
  packets: ProvisionalPacketMapping[];
};

export type PacketArchiveOptions = {
  root: string;
  manifestFile: string;
  config: FrameworkConfig;
  alignment: Alignment;
  sourceRoot?: string;
};

export type SliceTransitionOptions = {
  sourceRoot?: string;
  root: string;
  manifestFile: string;
  sliceId: string;
  status: SliceExecution['status'];
  alignment: Alignment;
  evidence?: string[];
  checks?: ExecutionCheck[];
  review?: SliceExecution['review'];
  result?: string;
  owner?: string;
};

export type VibeCheckpointOptions = {
  proposal?: import('./plan-confirmation.types.js').ProposalRevision;
  expectedDigest?: string;
  root: string;
  ownerPath: string;
  id: string;
  trigger: 'decision' | 'outcome' | 'phase' | 'handoff';
  summary: string;
  sources: string[];
  nextAction: string;
  alignment: Alignment;
};
