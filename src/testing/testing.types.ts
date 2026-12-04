import type {
  FrameworkConfig,
  TestLayout,
  TestLayoutEvidence,
  TestingConfig,
} from '../framework.types.js';

export interface EffectiveTestingLayout {
  layout: TestLayout;
  fallback: TestingConfig['fallback'];
  source: 'repository' | 'scope';
  scope?: string;
}

export interface TestingRecommendationSource {
  language: string;
  toolchain?: string;
  layout: TestLayout;
  source: string;
}

export interface TestingLayoutRecommendation {
  state: 'configured' | 'proposal' | 'input-required';
  layout?: TestLayout;
  source: 'accepted-configuration' | 'repository-evidence' | 'declared-guidance' | 'question';
  sources: string[];
  evidence: TestLayoutEvidence;
  reason: string;
  needsAlignment: boolean;
}

export type TestingRecommendationOptions = {
  config?: TestingConfig | FrameworkConfig;
  scope?: string;
  files?: string[];
  evidence?: TestLayoutEvidence;
  language?: string;
  toolchain?: string;
  recommendations?: TestingRecommendationSource[];
};
