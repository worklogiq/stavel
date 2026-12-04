import type { Alignment, CheckResult, MigrationPlan } from '../framework.types.js';
import type { DecisionSessionReset } from '../guided/guided.types.js';
import type {
  ManagedSkillsInspection,
  ManagedSkillsOptions,
  ManagedSkillsPlan,
} from '../managed-skills/managed-skills.types.js';
import type { InitializationReadiness } from './initialization.types.js';

export interface InitOrchestrationOptions {
  root: string;
  sourceRoot?: string;
  repositoryPlan?: MigrationPlan;
  skills: ManagedSkillsOptions & { saveChoices?: boolean };
  sessionReset?: DecisionSessionReset;
}

export interface InitFinding {
  domain: 'repository' | 'skills' | 'orchestration';
  code: string;
  message: string;
}

export interface InitQuestion {
  id: string;
  prompt: string;
  options?: string[];
}

export interface InitOrchestrationInspection {
  state: 'input-required' | 'incomplete' | 'ready';
  root: string;
  repository: InitializationReadiness;
  skills: ManagedSkillsInspection;
  questions: InitQuestion[];
  findings: InitFinding[];
}

export interface InitOrchestrationPlan {
  kind: 'stavel-init-plan';
  schemaVersion: 1;
  id: string;
  root: string;
  sourceRoot: string;
  repositorySourceRoot: string;
  sourceInputs: Record<string, string | null>;
  sourceFingerprint: string;
  alignment: Alignment;
  order: ['repository', 'skills'];
  repository: MigrationPlan;
  repositoryReadiness: InitializationReadiness;
  skills: ManagedSkillsPlan;
  sessionReset?: DecisionSessionReset;
}

export interface InitOrchestrationPreparation extends Omit<InitOrchestrationInspection, 'state'> {
  state: 'input-required' | 'incomplete' | 'preview';
  plan?: InitOrchestrationPlan;
}

export interface InitChildResult {
  state: 'untouched' | 'satisfied' | 'applied' | 'failed';
  root: string;
  planId: string;
  changed: number | null;
  fileState?: 'complete' | 'interrupted' | 'unknown';
  journal?: string;
  guardJournal?: string;
  message?: string;
  recovery?: {
    owner: 'migration' | 'managed-skills';
    root: string;
    journal?: string;
    planId: string;
    managedPlan?: ManagedSkillsPlan;
    repositoryPlan?: MigrationPlan;
  };
}

export interface InitOrchestrationResult {
  ok: boolean;
  state: 'preview' | 'unchanged' | 'applied' | 'applied-with-findings' | 'partial' | 'incomplete';
  root: string;
  order: ['repository', 'skills'];
  children: { repository: InitChildResult; skills: InitChildResult };
  findings: InitFinding[];
  verification?: {
    repository: { readiness: InitializationReadiness; checks: CheckResult };
    skills: ManagedSkillsInspection;
  };
  sessionReset?: {
    state: 'untouched' | 'absent' | 'cleared' | 'failed';
    file: string;
    message?: string;
  };
}

export type PlanInitOrchestrationOptions = InitOrchestrationOptions & { alignment: Alignment };

export type PreflightInitOrchestrationResult = {
  ok: true;
  children: { repository: number; skills: number };
};

export type ApplyInitOrchestrationOptions = {
  dryRun?: boolean;
  failAfterRepositoryOperations?: number;
  failAfterSkillOperations?: number;
  interruptAfterRepository?: boolean;
};
