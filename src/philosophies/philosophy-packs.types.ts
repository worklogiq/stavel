import type { FrameworkConfig } from '../framework.types.js';

export interface PhilosophyPackDocument {
  concepts?: Record<string, 1>;
  major?: number;
  requires?: Record<string, number>;
  governing?: boolean;
  id: string;
  path: string;
  subjects: string[];
  applicability: string[];
  supportingDocuments: string[];
}

export interface PhilosophyPackManifest {
  schemaVersion: 1 | 2;
  selectionProfiles?: Array<{ id: string; inherits: string[]; include: string[]; omit: string[] }>;
  guidance?: {
    schemaVersion: 1;
    publisher: { provider: string; repository: string; directory?: string };
    changes: Array<{
      id: string;
      subject: string;
      summary: string;
      route: 'pack' | 'configuration';
      renamedFrom?: string;
    }>;
  };
  id: string;
  version: string;
  ownership: { notice: string; license?: string };
  documents: PhilosophyPackDocument[];
  profiles?: Array<{
    id: string;
    configuration: FrameworkConfig;
    requires?: Record<string, number>;
  }>;
}

export interface PhilosophyPackInspectionOptions {
  directory?: string;
  kindMappings?: Record<string, string>;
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
  concepts?: import('./concept.types.js').ConceptPolicy;
  packs: Array<{
    id: string;
    source: { repository: string; ref: string; provider?: string; directory?: string };
    selections: Array<{ id: string; target: string; templatePath?: string }>;
    profiles?: string[];
  }>;
}
