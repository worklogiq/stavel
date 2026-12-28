import type { WorkItem, WorkReport } from '../work/work.types.js';

export interface LegacyInventoryOptions {
  root: string;
  sourceRoot?: string;
  scope?: string;
}
export interface LegacyMappingOptions extends LegacyInventoryOptions {
  at: string;
  source: string;
  workId: string;
  decision: { ref: string; sha256: string };
  references: string[];
  destinations?: string[];
}
export interface LegacyBinding {
  ref: string;
  sha256: string;
  authority: string;
}
export interface InterpretationInput {
  at: string;
  carrier: string;
  binding: LegacyBinding;
  instruction: string;
  supersedes?: string;
}

export interface InterpretationSeal {
  options: LegacyInventoryOptions;
  input: InterpretationInput;
  now: string;
  remaining: string[];
  preimage?: string;
}

export interface LegacyInterpretation {
  carrier: string;
  applied: number;
  findings: string[];
}
export interface LegacyReference {
  interpreted?: true;
  id: string;
  from: string;
  schema: string;
  field: string;
  raw: string;
  base: 'status' | 'document' | 'repository' | 'external' | 'unknown';
  target?: string;
  originalTarget?: string;
  anchor?: string;
  candidates?: string[];
  workId?: string;
  retained?: boolean;
}
export interface LegacyWork {
  id: string;
  owner: string;
  record: string;
  sourceFile: string;
  item: WorkItem;
}
export interface LegacyIssue {
  key: string;
  provider: string;
  instance: string;
  project: string;
  objectType: string;
  id: string;
  locations: Array<{
    from: string;
    field: string;
    raw: string;
    provenance: 'candidate' | 'declared';
    workId?: string;
    relationship?: string;
    originalId?: string;
  }>;
}
export interface LegacyGroup {
  source: string;
  sha256: string | null;
  classification:
    'story' | 'requirements' | 'external' | 'packet-member' | 'template' | 'unclassified';
  archived: boolean;
  owner?: string;
  interpretedOwner?: string;
  state?: string;
  references: LegacyReference[];
  outgoing: LegacyReference[];
  issueKeys: string[];
  workIds: string[];
  findings: string[];
}
export interface LegacyInventory {
  interpretations?: LegacyInterpretation[];
  schemaVersion: 1;
  ok: boolean;
  digest: string;
  findings: string[];
  groups: LegacyGroup[];
  unresolved: LegacyReference[];
  issues: LegacyIssue[];
  work: LegacyWork[];
  workState: WorkReport['state'];
  receipts: Array<{ path: string; sha256: string; state: string; fingerprint?: string }>;
  inputs: Record<string, string | null>;
}
export interface LegacyMappingPreview {
  ok: true;
  kind: 'legacy-reference-preview';
  warning: string;
  digest: string;
  at: string;
  group: LegacyGroup;
  work: LegacyWork;
  issues: LegacyIssue[];
  decision: LegacyMappingOptions['decision'];
  destinations: Record<string, string | null>;
  sourceText: string;
  recordText: string;
  disposition: 'retain-in-place';
  recovery: string;
}
