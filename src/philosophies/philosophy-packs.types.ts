import type { FrameworkConfig } from '../framework.types.js';

export interface PhilosophyPackDocument {
  id: string;
  path: string;
  subjects: string[];
  applicability: string[];
  supportingDocuments: string[];
}

export interface PhilosophyPackManifest {
  schemaVersion: 1;
  id: string;
  version: string;
  ownership: { notice: string; license?: string };
  documents: PhilosophyPackDocument[];
  profiles?: Array<{ id: string; configuration: FrameworkConfig }>;
}

export interface PhilosophyPackInspectionOptions {
  root: string;
  selectedIds?: string[];
  selectedProfiles?: string[];
}

export interface PhilosophyPackInspection {
  root: string;
  manifest: PhilosophyPackManifest;
  manifestSha256: string;
  contentHashes: Record<string, string>;
  selectedIds: string[];
  selectedProfiles?: string[];
}
/** Standing source/selection policy; immutable acceptance and cache identities belong to the lock. */
export interface PhilosophyConfiguration {
  packs: Array<{
    id: string;
    source: { repository: string; ref: string };
    selections: Array<{ id: string; target: string; templatePath?: string }>;
    profiles?: string[];
  }>;
}
