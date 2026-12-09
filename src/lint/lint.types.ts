import type { Alignment, FrameworkConfig } from '../framework.types.js';
import type { PolicyDiagnostic } from '../rules/policy.types.js';

export interface LintOptions {
  root: string;
  sourceRoot?: string;
  config?: FrameworkConfig;
  scope?: string;
  changedFiles?: string[];
  taskAmendments?: import('../configuration/configuration.types.js').ConfigurationAmendment[];
}

export interface LintBaseline {
  schemaVersion: 1;
  policyHash: string;
  ruleVersions?: Record<string, number>;
  entries: Array<{
    ruleId: string;
    path: string;
    metric?: number;
    message?: string;
    count?: number;
  }>;
}

export interface LintResult {
  ok: boolean;
  diagnostics: PolicyDiagnostic[];
  accepted: PolicyDiagnostic[];
  resolved: LintBaseline['entries'];
  enabledRules: string[];
  baseline?: string;
  configuration?: string;
}

export interface LintBaselineOptions extends LintOptions {
  alignment: Alignment;
  tighten?: boolean;
}
