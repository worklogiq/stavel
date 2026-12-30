import type { Diagnostic, MigrationPlan } from '../framework.types.js';

export interface NavigationOptions {
  root: string;
  sourceRoot?: string;
  instruction?: string;
}

export interface NavigationEdge {
  source: string;
  relation: 'home' | 'up' | 'listing' | 'link' | 'template' | 'import';
  target?: string;
  status: 'verified' | 'excluded' | 'blocked';
  reason?: string;
  line?: number;
}

export interface NavigationResult {
  ok: boolean;
  edges: NavigationEdge[];
  diagnostics: Diagnostic[];
  plan?: MigrationPlan;
}

export interface NavigationPage {
  name: string;
  text: string;
  audience: string;
  owner: string;
  kind: string;
  exclusion?: string;
  parent?: string;
  home?: string;
}
