export interface WorkOptions {
  target: string;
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
}

export interface WorkPlan {
  schemaVersion: 1;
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
  inputs: Record<string, string | null>;
  changes: Array<{ path: string; content: string | Buffer; reason: string }>;
}

export type ProjectedWorkFiles = Record<string, string | Buffer>;

export type WorkApplyOptions = { dryRun?: boolean };
