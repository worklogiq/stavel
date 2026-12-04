import type { Alignment, FrameworkConfig } from '../framework.types.js';

import type { MigrationPlan } from '../framework.types.js';

export interface GitProtectionPolicy {
  state: 'absent' | 'disabled' | 'enabled';
  enabled: boolean;
  protectedBranches: string[];
  hooksPath: string;
}

export interface GitGuardIssue {
  code: string;
  message: string;
  repairable: boolean;
}

export interface GitGuardInspection {
  root: string;
  policy: GitProtectionPolicy;
  state:
    | 'not-selected'
    | 'disabled'
    | 'pending-git'
    | 'unsupported'
    | 'conflict'
    | 'incomplete'
    | 'ready';
  ready: boolean;
  active: boolean;
  repairable: boolean;
  issues: GitGuardIssue[];
  inputs: Record<string, string | null>;
  git: {
    state: 'ordinary' | 'non-git' | 'bare' | 'worktree' | 'unsupported';
    configPath?: '.git/config';
    configHash?: string;
    effectiveHooksPath?: string | null;
  };
  assets: Array<{ path: string; expectedHash: string; currentHash: string | null; owned: boolean }>;
  bundlePath?: string;
  controls?: {
    local: 'inherit' | 'enabled' | 'disabled';
    effectiveEnabled: boolean;
    commandAllow?: boolean;
  };
}

export interface GitGuardActivation {
  schemaVersion: 1;
  kind: 'stavel-git-guard-activation';
  id: string;
  root: string;
  hooksPath: string;
  gitConfigPath: '.git/config';
  beforeConfigHash: string;
  policyHash: string;
  inputs: Record<string, string | null>;
  assets: Array<{ path: string; sha256: string; created: boolean; executable: boolean }>;
}

export interface GitGuardInstallPlan {
  assets: MigrationPlan;
  activation?: GitGuardActivation;
  inspection: GitGuardInspection;
}

export interface GitGuardActivationResult {
  ok: true;
  state: 'active' | 'rolled-back' | 'not-activated';
  changed: boolean;
  journal?: string;
  dryRun?: boolean;
}

export interface OwnedManifest {
  schemaVersion: 1;
  product: 'stavel-git-guard';
  hooksPath: string;
  files: Record<string, string>;
  controlsVersion?: 1;
}

export interface Receipt {
  schemaVersion: 1;
  kind: 'stavel-git-guard-receipt';
  checksum: string;
  activation: GitGuardActivation;
  beforeConfig: string;
  afterConfig: string;
  modes: Array<{ path: string; before: number; after: number }>;
}

export type GitGuardInspectionOptions = {
  root: string;
  config?: FrameworkConfig;
  sourceRoot?: string;
  bundlePath?: string;
};

export type GitGuardInstallationOptions = {
  root: string;
  config?: FrameworkConfig;
  sourceRoot?: string;
  bundlePath?: string;
  upgradeRuntime?: boolean;
  alignment: Alignment;
};

export type AugmentGitGuardPlanOptions = {
  config: FrameworkConfig;
  sourceRoot?: string;
  bundlePath?: string;
  upgradeRuntime?: boolean;
};

export type AugmentGitGuardPlanResult = {
  plan: MigrationPlan;
  activation?: GitGuardActivation;
  inspection: GitGuardInspection;
};

export type GitGuardActivationOptions = { dryRun?: boolean };

export type RecoverGitGuardInstallationOptions = {
  root: string;
  mode: 'resume' | 'rollback';
  activation?: GitGuardActivation;
  dryRun?: boolean;
};

export type LocalGitGuardOptions = { root: string; enabled: boolean; dryRun?: boolean };

export type RepositoryGitGuardOptions = {
  root: string;
  enabled: boolean;
  alignment: Alignment;
};

export type GitHookOptions = {
  cwd: string;
  hook: 'pre-commit' | 'pre-push';
  stdin?: string;
  runtimePath?: string;
};

export type GitHookResult = { ok: true; exception?: string };
