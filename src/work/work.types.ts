export interface WorkOptions {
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
  items: Array<{ capabilityId: string; sourceFile: string; item: WorkItem }>;
  sources: WorkSource[];
  issues: string[];
}

export interface WorkSummaryItem {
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
    completed: number;
    cancelled: number;
  };
  byStatus: Record<string, number>;
  initiatives: WorkSummaryItem[];
  ideas: WorkSummaryItem[];
}

export interface WorkChange {
  path: string;
  beforeHash: string | null;
  afterHash: string;
  content: string;
  encoding?: 'base64';
}

export interface WorkPlan {
  sourceReferences?: import('../lifecycle/lifecycle.types.js').SourceReference[];
  schemaVersion: 1 | 2;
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

export interface WorkUpdateInput {
  capabilityId: string;
  itemId: string;
  changes: Record<string, unknown>;
  add?: boolean;
  closureEvidence?: string[];
}

export interface WorkComposition {
  sourceReferences?: import('../lifecycle/lifecycle.types.js').SourceReference[];
  sourceInventories?: import('../framework.types.js').SourceInventory[];
  inputs: Record<string, string | null>;
  changes: Array<{ path: string; content: string | Buffer; reason: string }>;
}

export type ProjectedWorkFiles = Record<string, string | Buffer>;

export type WorkApplyOptions = { dryRun?: boolean };
