import type { ApplyPlanResult } from '../migration/migration.types.js';
import type { ManagedSkillHost, ManagedSkillScope } from './managed-skills.types.js';

export interface ManagedSkillsMutationResult {
  state: 'completed-with-residuals' | 'complete' | 'unchanged';
  operation: string;
  root: string;
  scope: ManagedSkillScope;
  hosts: ManagedSkillHost[];
  source: { root: string; frameworkVersion: string; fingerprint: string };
  installations: Array<{
    host: ManagedSkillHost;
    destination: string;
    previousVersion: string | null;
    installedVersion?: string;
    sourceFingerprint?: string;
    discovery: 'unverified';
    invocation: 'unverified';
  }>;
  residuals: string[];
  result: ApplyPlanResult;
}

export interface ManagedSkillsCliRequest {
  command?: 'skills' | 'update';
  subcommand?: string;
  values: Record<string, string>;
  flags: Set<string>;
  out: (text: string) => void;
  error?: (text: string) => void;
  ask?: (prompt: string) => Promise<string>;
}
