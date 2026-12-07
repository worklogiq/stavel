import type { ResolvedRepositoryConfiguration } from '../configuration/configuration.types.js';

export interface WorkArchiveInput {
  id: string;
  ownerId?: string;
  companions?: string[];
  replacement?: { id: string; ownerId?: string };
  documentState?: string;
  instruction: string;
}

export interface WorkArchiveOptions {
  root: string;
  resolution: ResolvedRepositoryConfiguration;
  sourceRoot?: string;
  input: WorkArchiveInput;
}

export interface WorkArchiveFacts {
  schemaVersion: 1;
  id: string;
  ownerId: string;
  mapping: Record<string, string>;
  replacement?: { id: string; ownerId: string; path: string };
  instruction: string;
  at: string;
}
