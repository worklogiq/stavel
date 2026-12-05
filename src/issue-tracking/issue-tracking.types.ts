import type { FrameworkConfig } from '../framework.types.js';

export interface ExternalIssueReference {
  provider: string;
  id: string;
  url: string;
  relationship?: string;
}

export interface IssueTrackingPolicy {
  enabled?: boolean;
  provider?: string;
  project?: string;
  template?: string;
}

export interface IssueDraft {
  state: 'ready';
  workflow: 'idea' | 'task';
  provider: string;
  project: string;
  title: string;
  body: string;
  requestId: string;
}

export type PrepareIssueDraftOptions = {
  root: string;
  sourceRoot?: string;
  config?: FrameworkConfig;
  workflow: 'idea' | 'task';
  title: string;
  text: string;
  requestId: string;
};

export type CreateTrackedIssueOptions = {
  root: string;
  draft: IssueDraft;
  authorization: { confirmed: boolean; source: string };
  create: (draft: IssueDraft) => Promise<ExternalIssueReference>;
};

export type IssueReceiptReconciliationOptions = {
  root: string;
  draft: IssueDraft;
  reference: ExternalIssueReference;
  source: string;
};

export type ExternalReferencesOptions = {
  root: string;
  path: string;
  references: ExternalIssueReference[];
  source: string;
  field?: string;
};
