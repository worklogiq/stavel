import type {
  Alignment,
  AnswersDocument,
  FrameworkConfig,
  MigrationPlan,
  Track,
} from '../framework.types.js';
import type { GitGuardInspection } from '../git-guard/git-guard.types.js';
import type { augmentGitGuardPlan } from '../git-guard/installation.service.js';

export interface InitializationGap {
  id: string;
  component:
    'configuration' | 'instructions' | 'framework' | 'product' | 'templates' | 'work' | 'guards';
  path?: string;
  message: string;
  repairable: boolean;
}

export interface InitializationReadiness {
  state: 'ready' | 'partial' | 'unconfigured';
  adoption: 'installed' | 'manual' | 'none';
  root: string;
  track?: Track;
  documentsReady: boolean;
  gaps: InitializationGap[];
  inputs: Record<string, string | null>;
  config: FrameworkConfig;
  guards?: GitGuardInspection;
}

export type MissingPinnedAssetsOptions = {
  root: string;
  sourceRoot?: string;
};

export type InitializationReadinessOptions = {
  root: string;
  sourceRoot?: string;
  guardBundlePath?: string;
};

export type PreviewInitializationCompletionOptions = {
  readiness: InitializationReadiness;
  alignment: Alignment;
  sourceRoot?: string;
  guardBundlePath?: string;
};

export type PreviewInitializationCompletionResult = {
  plan: MigrationPlan;
  guardActivation?: ReturnType<typeof augmentGitGuardPlan>['activation'];
};

export type InitializationProductOptions = {
  root: string;
  config: FrameworkConfig;
  answers: AnswersDocument;
  sourceRoot?: string;
};

export type AugmentInitializationPlanOptions = {
  config: FrameworkConfig;
  answers: AnswersDocument;
  sourceRoot?: string;
  guardBundlePath?: string;
  upgradeRuntime?: boolean;
};
