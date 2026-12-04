import type { ResolvedRepositoryConfiguration } from '../configuration/configuration.types.js';

export interface HelpCapability {
  id: string;
  name: string;
  summary: string;
  interface: 'cli' | 'agent' | 'artifact';
  availability: 'available' | 'unavailable';
  reason: string;
  prerequisites: string[];
  examples: string[];
  provenance: { source: string; version: string; layer: string };
  subcommands?: string[];
  prompt?: string;
}

export interface EffectiveHelp {
  product: 'stavel';
  schemaVersion: 1;
  version: string;
  contextual: boolean;
  commands: HelpCapability[];
  modes: HelpCapability[];
  artifacts: HelpCapability[];
  configuration?: ResolvedRepositoryConfiguration;
  conventions?: {
    naming: unknown;
    testing: unknown;
    stories: unknown;
    commits: unknown;
    review: unknown;
    owners: unknown;
    provenance: { source: string; layer: string; version: string };
  };
  notes: string[];
}

export type HelpOptions = {
  root?: string;
  sourceRoot?: string;
  contextual?: boolean;
  scope?: string;
};
