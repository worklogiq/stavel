import type {
  Alignment,
  AnswersDocument,
  FrameworkConfig,
  MigrationPlan,
  Track,
} from '../framework.types.js';
import type { InitializationReadiness } from '../initialization/initialization.types.js';
import type { previewInitializationCompletion } from '../initialization/restoration.service.js';

export interface ScopeResult {
  state: 'selected' | 'ambiguous';
  root?: string;
  candidates: Array<{ path: string; evidence: string[] }>;
}

export interface DecisionSession {
  schemaVersion: 1;
  root: string;
  binding: string;
  answers: AnswersDocument;
  updated: string;
}

export interface DecisionSessionReset {
  kind: 'stavel-session-reset';
  schemaVersion: 1;
  root: string;
  cache: string;
  file: string;
  beforeHash: string | null;
}

export type Ask = (prompt: string) => Promise<string>;

export interface GuidedInitOptions {
  profile?: string;
  worklogiqDefaults?: boolean;
  target?: string;
  cwd?: string;
  sourceRoot?: string;
  name?: string;
  track?: Track;
  mode?: 'bootstrap' | 'adopt' | 'migrate';
  answers?: AnswersDocument;
  ask?: Ask;
  cache?: string;
  resetSession?: boolean;
  persistSession?: boolean;
  frameworkPath?: string;
  configurationHome?: 'root' | 'directory';
  upgradeBaseline?: boolean;
  alignment?: Alignment;
  guardBundlePath?: string;
  philosophyPack?: import('../framework.types.js').CreatePlanOptions['philosophyPack'];
}

export interface GuidedInitResult {
  preset?: ReturnType<typeof import('../configuration/preset.service.js').selectPreset>;
  state: 'input-required' | 'preview' | 'already-initialized' | 'incomplete';
  root?: string;
  questions: Array<{ id: string; prompt: string; options?: unknown[] }>;
  scope: ScopeResult;
  plan?: MigrationPlan;
  session?: string;
  config?: FrameworkConfig;
  readiness?: InitializationReadiness;
  guardActivation?: ReturnType<typeof previewInitializationCompletion>['guardActivation'];
}

export type DiscoverScopeOptions = { cwd?: string; target?: string };

export type DescribeDecisionSessionResetOptions = {
  root: string;
  cache?: string;
};

export type ApplyDecisionSessionResetResult = {
  state: 'absent' | 'cleared';
  file: string;
};
