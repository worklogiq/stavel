import type { ResolvedRepositoryConfiguration } from '../configuration/configuration.types.js';
import type { MigrationPlan } from '../framework.types.js';

export interface IdeaCaptureOptions {
  root: string;
  sourceRoot?: string;
  resolution?: ResolvedRepositoryConfiguration;
  text?: string;
  title?: string;
  source?: string;
  requestId?: string;
  capabilityId?: string;
  ownerId?: string;
  contextPath?: string;
  now?: string;
  captureKind?: 'idea' | 'task' | 'defect';
  defect?: DefectDetails;
  outcome?: string;
  acceptance?: string[];
}

export interface IdeaQuestion {
  id: 'text' | 'capability' | 'owner';
  prompt: string;
  options?: Array<{ id: string; path: string; title?: string }>;
}

export interface IdeaCaptureResult {
  state: 'setup-needed' | 'input-required' | 'preview' | 'existing' | 'captured';
  root: string;
  questions: IdeaQuestion[];
  reason?: string;
  id?: string;
  recordPath?: string;
  sourceRecordPath?: string;
  capabilityId?: string;
  ownerId?: string;
  plan?: MigrationPlan;
  application?: { ok: true; changed: number; journal?: string };
}

export interface IdeaPolicy {
  directory: string;
  sharedRoot?: string;
  statusFiles: Record<string, string>;
}

export type DefectDetails = {
  version: 1;
  observed: string | null;
  expected: string | null;
  reproduction?: string | null;
  affectedVersions?: string[] | null;
  impact?: string | null;
  severity?: string | null;
  component?: string | null;
  workaround?: string | null;
  evidence?: string[];
};
export type DefectCaptureOptions = Omit<
  IdeaCaptureOptions,
  'captureKind' | 'title' | 'text' | 'outcome' | 'acceptance' | 'defect'
> & {
  summary: string;
  source: string;
  observed: string | null;
  expected: string | null;
  details?: Omit<DefectDetails, 'version' | 'observed' | 'expected'>;
};

export interface IdeaPayload {
  details?: DefectDetails;
  schemaVersion: 1;
  id: string;
  title: string;
  originalText: string;
  source: string;
  capturedAt: string;
  capabilityId: string;
  ownerId: string;
  requestId?: string;
  outcome?: string;
  acceptance?: string[];
}

export interface CaptureIdentity {
  schemaVersion: 1;
  fingerprint: string;
  payloadSha256?: string;
  ownerId: string;
  source: string;
  capturedAt: string;
  requestId?: string;
}

export type IdeaCaptureControls = {
  preview?: boolean;
  dryRun?: boolean;
  failAfterOperations?: number;
};

export type RenderedIdeaRecord = { content: string; inputs: Record<string, string | null> };
