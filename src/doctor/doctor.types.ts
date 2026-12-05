import type { Alignment } from '../framework.types.js';

import type { InitializationReadiness } from '../initialization/initialization.types.js';

export interface Finding {
  id: string;
  state: 'passed' | 'failed' | 'skipped' | 'unavailable' | 'review-required';
  severity: 'error' | 'warning' | 'info';
  path?: string;
  message: string;
  evidence: string[];
  repairable?: boolean;
}

export interface DoctorReport {
  root: string;
  state: 'failed' | 'review-required';
  mechanicalPassed: boolean;
  readyForClosure: false;
  findings: Finding[];
  repairable: string[];
  inputs: Record<string, string | null>;
  workRegistryFile?: string;
  scope?: string;
  initialization?: InitializationReadiness;
}

export type DiagnoseRepositoryOptions = {
  root: string;
  sourceRoot?: string;
  scope?: string;
  guardBundlePath?: string;
};

export type RepairPreviewOptions = {
  root: string;
  sourceRoot?: string;
  guardBundlePath?: string;
  report: DoctorReport;
  alignment: Alignment;
  kind?: 'deterministic' | 'agent-assisted';
  source?: string;
  linkMappings?: Record<string, string>;
  linkFiles?: string[];
  generatedBlocks?: Array<{ path: string; id: string; content: string; ownershipSource: string }>;
};
