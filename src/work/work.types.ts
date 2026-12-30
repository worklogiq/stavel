export interface WorkQuery {
  workType?: 'idea' | 'task' | 'defect' | 'legacy';
  itemId?: string;
  capabilityId?: string;
  status?: string;
  archive?: 'all' | 'current' | 'archived';
  limit?: number;
  cursor?: string;
  orientation?: {
    source: string;
    ids: string[];
    claims?: Array<{
      id: string;
      field: 'phase' | 'status' | 'implementationStatus';
      value: string;
      excerpt: string;
    }>;
  };
}

export interface LegacyLink {
  source: string;
  sha256: string;
  provider?: string;
  id?: string;
  url?: string;
  state: 'unverified' | 'unresolved';
}

export interface WorkOptions {
  associationFields?: string[];
  associationScope?: string;
  sourceRoot?: string;
  projectId?: string;
  authorityId?: string;
  archiveRoot?: string;
  disabled?: boolean;
  target: string;
  backend?: 'legacy-json' | 'markdown';
  roots?: string[];
  owners?: Array<{ id: string; path: string; role: string }>;
  registryFile?: string;
  runtimeDirectory?: string;
  modes?: string[];
  phases?: string[];
  statuses?: string[];
  now?: string;
}

export interface WorkSource {
  path: string;
  sha256: string | null;
  schemaVersion?: number;
}

export interface WorkItem extends Record<string, unknown> {
  id: string;
  title: string;
  status: string;
  phase: string;
  mode: string;
  implementationStatus: string;
  record: string;
  nextAction: string;
  blockers: string[];
  history?: unknown[];
}

export interface WorkCapability extends Record<string, unknown> {
  schemaVersion: number;
  capabilityId: string;
  title: string;
  owner: string;
  updated: string;
  items: WorkItem[];
}

export interface WorkRegistry {
  schemaVersion: number;
  capabilities: Array<{ id: string; statusFile: string }>;
}

export interface WorkReport {
  sourceReferences?: import('../lifecycle/lifecycle.types.js').SourceReference[];
  backend?: 'legacy-json' | 'markdown';
  sourceInventories?: import('../framework.types.js').SourceInventory[];
  state: 'ready' | 'empty' | 'missing' | 'invalid' | 'migration-needed';
  target: string;
  registryFile: string;
  registry?: WorkRegistry;
  capabilities: Array<{ sourceFile: string; record: WorkCapability }>;
  items: Array<{ capabilityId: string; sourceFile: string; item: WorkItem; links?: LegacyLink[] }>;
  sources: WorkSource[];
  issues: string[];
}

export interface WorkSummaryItem {
  checks?: { unresolved: string[]; notes: string[] };
  dependencies?: unknown[];
  blockedBy?: unknown[];
  completedSlices?: number;
  totalSlices?: unknown;
  capabilityId: string;
  id: string;
  title: string;
  status: string;
  phase: string;
  mode: string;
  implementationStatus: string;
  blockers: string[];
  nextAction: string;
  record: string;
  tracker?: string;
  sourceFile: string;
}

export interface WorkSummary {
  counts: {
    total: number;
    open: number;
    initiatives: number;
    ideas: number;
    defects?: number;
    completed: number;
    cancelled: number;
  };
  completedTasks?: (WorkSummaryItem & {
    completion: string;
    findings: string[];
    residual: string[];
    verification?: unknown;
  })[];
  byStatus: Record<string, number>;
  initiatives: WorkSummaryItem[];
  ideas: WorkSummaryItem[];
  defects?: WorkSummaryItem[];
}

export interface WorkChange {
  path: string;
  beforeHash: string | null;
  afterHash: string;
  content: string;
  encoding?: 'base64';
}

export interface WorkPlan {
  interpretation?: import('../planning/legacy-inventory.types.js').InterpretationSeal;
  checkedClose?: import('./checked-close.service.js').CloseSeal;
  association?: {
    input: import('../issue-tracking/associations.types.js').AssociationEdit;
    now: string;
  };
  sourceReferences?: import('../lifecycle/lifecycle.types.js').SourceReference[];
  schemaVersion: 1 | 2 | 3 | 4;
  backend?: 'markdown';
  sourceInventories?: import('../framework.types.js').SourceInventory[];
  kind: 'stavel-work-plan';
  id: string;
  target: string;
  registryFile: string;
  runtimeDirectory: string;
  operation: 'create' | 'update' | 'migrate';
  mechanism: 'deterministic';
  warnings: string[];
  sources: WorkSource[];
  changes: WorkChange[];
}

export interface WorkApplyResult {
  ok: true;
  changed: number;
  dryRun: boolean;
  recovered?: boolean;
  retiredTaskClose?: boolean;
  journal?: string;
}

export interface WorkCreateInput {
  capabilityId: string;
  statusFile: string;
  title: string;
  owner: string;
  recordFile?: string;
  item?: WorkItem;
}

export interface TaskReview {
  criteria: { id: string; revision: string; observation: string; result?: 'passed' }[];
  philosophies: string;
  candidate: Record<string, string>;
}

export interface WorkUpdateInput {
  completion?: 'reviewed' | 'user-directed';
  expectedRevision?: string;
  review?: TaskReview;
  capabilityId: string;
  itemId: string;
  changes: Record<string, unknown>;
  add?: boolean;
  closureEvidence?: string[];
  source?: string;
  reason?: string;
}

export interface WorkComposition {
  sourceReferences?: import('../lifecycle/lifecycle.types.js').SourceReference[];
  sourceInventories?: import('../framework.types.js').SourceInventory[];
  inputs: Record<string, string | null>;
  changes: Array<{ path: string; content: string | Buffer; reason: string }>;
}

export type ProjectedWorkFiles = Record<string, string | Buffer>;

export type WorkApplyOptions = { dryRun?: boolean };
export type WorkRecoveryOptions = WorkApplyOptions & {
  interpretation?: { instruction: string; planId: string; operation: 'resume' | 'rollback' };
};
