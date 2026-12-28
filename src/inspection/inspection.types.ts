import type {
  ConfigurationAmendment,
  ResolvedRepositoryConfiguration,
} from '../configuration/configuration.types.js';
import type { AnswersDocument, Inspection, Track } from '../framework.types.js';

export interface ScanProgress {
  phase: 'inventory' | 'hashing';
  files: number;
  path?: string;
}

export type InspectRepositoryOptions = {
  root: string;
  track?: Track;
  sourceRoot?: string;
  scope?: string;
  onProgress?: (event: ScanProgress) => void;
};

export type RepositoryInspection = Inspection & {
  configuration: ResolvedRepositoryConfiguration;
  capabilities: import('../artifact/capability.types.js').CapabilityDiscovery;
};

export type QuestionsOptions = {
  intentRef?: string;
  root: string;
  track?: Track;
  answers?: Partial<AnswersDocument>;
  sourceRoot?: string;
  scope?: string;
  taskAmendments?: ConfigurationAmendment[];
  upgradeBaseline?: boolean;
  onProgress?: (event: ScanProgress) => void;
};

export type AlignedDecisionsOptions = {
  root: string;
  track?: Track;
  answers: AnswersDocument;
  sourceRoot?: string;
  upgradeBaseline?: boolean;
};
