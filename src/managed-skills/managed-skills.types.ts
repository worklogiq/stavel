import type { Alignment, MigrationPlan } from '../framework.types.js';

export type ManagedSkillHost = 'codex' | 'claude-code';

export type ManagedSkillScope = 'user' | 'project';

/** An embedding host supplies the observer through its trusted session API.
 * Never deserialize this capability from a repository, argument or receipt. */
export interface ManagedSkillSession {
  id: string;
  observe(host: ManagedSkillHost): {
    sessionId: string;
    host: ManagedSkillHost;
    scope: ManagedSkillScope;
    absoluteDestination: string;
    entrypointSha256: string;
    fingerprint: string;
  } | null;
}

export interface ManagedSkillsOptions {
  sourceRoot?: string;
  userHome?: string;
  projectRoot?: string;
  root?: string;
  scope?: ManagedSkillScope;
  hosts?: ManagedSkillHost[];
  /** Relative to the selected home/project root; absolute paths must remain inside it. */
  destinations?: Partial<Record<ManagedSkillHost, string>>;
}

export interface ManagedSkillChoices {
  product: 'stavel';
  schemaVersion: 1;
  scope: ManagedSkillScope;
  hosts: ManagedSkillHost[];
  destinations: Partial<Record<ManagedSkillHost, string>>;
}

export interface ManagedSkillReceipt {
  product: 'stavel';
  schemaVersion: 1;
  adapterVersion: 1;
  host: ManagedSkillHost;
  scope: ManagedSkillScope;
  root: string;
  destination: string;
  frameworkVersion: string;
  profileVersion: string;
  sourceRoot: string;
  sourceFingerprint: string;
  exportManifestHash: string;
  runtime: 'bundled';
  operationId: string;
  files: Record<string, string>;
}

export interface ManagedSkillInstallation {
  host: ManagedSkillHost;
  destination: string;
  absoluteDestination: string;
  receiptPath: string;
  state: 'missing' | 'ready' | 'stale' | 'conflict' | 'legacy' | 'foreign';
  receipt: ManagedSkillReceipt | null;
  findings: string[];
  additions: string[];
  installedFingerprint: string | null;
  integrity: 'intact' | 'changed' | 'unknown';
  freshness: 'current' | 'different-content' | 'unknown';
  active: 'current' | 'stale' | 'unknown';
  loaded: ReturnType<ManagedSkillSession['observe']>;
  differences: {
    missing: string[];
    modified: string[];
    additional: string[];
  };
  discovery: 'unverified';
  invocation: 'unverified';
}

export interface ManagedSkillsInspection {
  root: string;
  scope: ManagedSkillScope;
  sourceRoot: string;
  frameworkVersion: string;
  sourceFingerprint: string;
  hosts: ManagedSkillHost[];
  inputRequired: boolean;
  executing: ReturnType<typeof import('../distribution/identity.service.js').executingRuntime>;
  reference: ReturnType<typeof import('../distribution/identity.service.js').exportIdentity>;
  choicesPath: string;
  choices: ManagedSkillChoices | null;
  installations: ManagedSkillInstallation[];
  recovery: {
    journal: string;
    planId: string;
    managedPlanAvailable: boolean;
    finding?: string;
  } | null;
  notes: string[];
}

export interface ManagedSkillsPlan {
  kind: 'stavel-managed-skills-plan';
  schemaVersion: 1;
  id: string;
  root: string;
  sourceRoot: string;
  sourceInputs: Record<string, string | null>;
  sourceFingerprint: string;
  request: {
    scope: ManagedSkillScope;
    hosts: ManagedSkillHost[];
    destinations: Partial<Record<ManagedSkillHost, string>>;
    operation: 'install' | 'update' | 'remove';
    saveChoices: boolean;
    allowDowngrade: boolean;
  };
  inspection: ManagedSkillsInspection;
  plan: MigrationPlan;
  residuals: string[];
}

export type ReadManagedSkillChoicesOptions = {
  userHome?: string;
  projectRoot?: string;
  root?: string;
  scope?: ManagedSkillScope;
};

export type PlanManagedSkillsOptions = ManagedSkillsOptions & {
  operation: 'install' | 'update' | 'remove';
  alignment: Alignment;
  saveChoices?: boolean;
  allowDowngrade?: boolean;
};

export type ApplyManagedSkillsOptions = {
  dryRun?: boolean;
  failAfterOperations?: number;
  journalPath?: string;
};

export type ReadManagedSkillsRecoveryOptions = {
  root: string;
  journal: string;
};

export type RecoverManagedSkillsOptions = {
  journal?: string;
  mode: 'resume' | 'rollback';
  dryRun?: boolean;
};

export type PlanManagedSkillChoicesOptions = ManagedSkillsOptions & { alignment: Alignment };
