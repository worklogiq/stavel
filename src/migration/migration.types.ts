import type { activateGitGuards } from '../git-guard/activation.service.js';

import type { MigrationPlan } from '../framework.types.js';

import type { MigrationJournal } from '../framework.types.js';

export type Journal = MigrationJournal & {
  directoryInputs?: Record<string, boolean>;
  snapshotSha256?: string;
};

export type MigrationRecoveryOptions = {
  root: string;
  journal: string;
  approvedIssueImport?: string;
  approvedChangeReview?: string;
};

export type MigrationRecoveryContext = {
  plan: MigrationPlan;
  recoveryContext: Record<string, unknown> | undefined;
};

export type ApplyPlanOptions = {
  dryRun?: boolean;
  journalPath?: string;
  failAfterOperations?: number;
  recoveryContext?: Record<string, unknown>;
};

export type ApplyPlanResult = {
  ok: true;
  changed: number;
  journal?: string;
  gitGuards?: ReturnType<typeof activateGitGuards>;
};

export type MigrationRecoveryResult = { ok: true; state: string };

export type PlanVerification = {
  ok: boolean;
  diagnostics: Array<{ ruleId: string; severity: 'error'; path: string; message: string }>;
};
