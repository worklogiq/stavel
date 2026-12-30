import type { ConfigurationDefinition } from '../configuration/configuration.types.js';
import type { Alignment, FrameworkConfig, MigrationPlan } from '../framework.types.js';

export interface ArtifactSection {
  id: string;
  title: string;
  guidance?: string;
  aliases?: string[];
  required?: boolean;
  version?: number;
  [key: string]: unknown;
}

export interface ArtifactDefinition {
  id: string;
  family: string;
  title: string;
  kind: string;
  kindAliases?: string[];
  template: string;
  surfaces: string[];
  requiredFacts: string[];
  sections: string[];
  version?: number;
  required?: boolean;
  dependencies?: string[];
  templateSource?: 'distribution' | 'repository';
  identifierSuffix?: string;
  [key: string]: unknown;
}

export interface ArtifactDefinitions {
  artifacts?: Record<string, ConfigurationDefinition>;
  sections?: Record<string, ConfigurationDefinition>;
  questions?: Record<string, ConfigurationDefinition>;
}

export interface ArtifactQuestion extends ConfigurationDefinition {
  id: string;
  fact: string;
  prompt: string;
  requiredFor: string[];
}

export interface ArtifactCatalog {
  invocationTemplates?: Array<{ id: string; template: string; route: string }>;
  product: 'stavel';
  schemaVersion: 1;
  version: number;
  artifacts: ArtifactDefinition[];
  sections: ArtifactSection[];
  questions?: ArtifactQuestion[];
}

export type ArtifactOwner = import('../configuration/configuration.types.js').ConfigurationOwner;
export type ArtifactObligationOptions = Omit<ArtifactPreviewOptions, 'facts' | 'alignment'>;
export interface ArtifactObligation {
  role: string;
  applicability: 'triggered' | 'inapplicable' | 'unresolved' | 'conflicting';
  reasons: string[];
  route?: string;
  sections: Array<{ id: string; heading?: string; covered: boolean; waiver?: string }>;
  observation: import('./capability.types.js').RoleObservation;
  subject: string;
  review?: string;
  quality: 'placeholder' | 'contradictory' | 'unverifiable' | 'substantiated';
  disposition: 'draft' | 'accepted' | 'unresolved';
  freshness: 'unknown' | 'current' | 'stale';
  findings: string[];
}
export interface ArtifactObligations {
  intentRef?: string;
  historyDigest?: string;
  inputs: Record<string, string | null>;
  owners: Array<{
    id: string;
    surfaces: string[];
    roles: ArtifactObligation[];
    gaps: string[];
    guidance: string[];
  }>;
  findings: string[];
  digest: string;
}

export interface ArtifactOmission {
  id: string;
  reason: string;
}

export interface ArtifactQueryOptions {
  sourceRoot?: string;
  catalog?: ArtifactCatalog;
  surfaces?: string[];
  selectedIds?: string[];
  definitions?: ArtifactDefinitions;
  omissions?: ArtifactOmission[];
}

export interface ArtifactSelection {
  requirements: Array<{ role: string; sections: string[] }>;
  artifacts: ArtifactDefinition[];
  sections: ArtifactSection[];
  omitted: ArtifactOmission[];
  unresolved: string[];
}

export interface ArtifactResolution {
  config: FrameworkConfig;
  owners?: ArtifactOwner[];
  definitions?: ArtifactDefinitions;
  inputs?: Record<string, string | null>;
}

export interface ArtifactPreviewOptions extends ArtifactQueryOptions {
  proposedSurfaces?: string[];
  changedPaths?: string[];
  editorial?: boolean;
  intentRef?: string;
  discoveryOnly?: boolean;
  root: string;
  config?: FrameworkConfig;
  resolution?: ArtifactResolution;
  owners?: ArtifactOwner[];
  productId?: string;
  ownerId?: string;
  identifier?: string;
  facts: Record<string, string>;
  canonical?: Record<string, string>;
  alignment: Alignment;
}

export interface ArtifactPreview {
  obligations: ArtifactObligations;
  ready: boolean;
  unresolved: string[];
  suggestions: Array<{ surface: string; evidence: string[]; message: string }>;
  questions: Array<{ id: string; fact: string; prompt: string }>;
  artifacts: Array<{ id: string; path: string; action: 'create' | 'preserve'; content?: string }>;
  omitted: ArtifactOmission[];
  plan?: MigrationPlan;
}

export interface RenderArtifactTemplateOptions {
  root: string;
  sourceRoot?: string;
  config: FrameworkConfig;
  definitions?: ArtifactDefinitions;
  artifactId: string;
  destination: string;
  facts: Record<string, string>;
  alignment: Alignment;
  templateContent?: string;
}

export interface RenderedArtifactTemplate {
  content: string;
  inputs: Record<string, string | null>;
  artifact: ArtifactDefinition;
}

export type ArtifactBaselineDefinitions = ArtifactDefinitions & {
  questions: Record<string, ConfigurationDefinition>;
};

export type ArtifactTemplateSource = {
  text: string;
  inline?: boolean;
  repositoryPath?: string;
  inputs: Record<string, string | null>;
};

export type ArtifactTemplateContentOptions = {
  template: ArtifactTemplateSource;
  artifact: ArtifactDefinition;
  sections: ArtifactSection[];
  catalog: ArtifactCatalog;
  config: FrameworkConfig;
  destination: string;
  facts: Record<string, string>;
  alignment: Alignment;
};
