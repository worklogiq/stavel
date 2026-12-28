import type { IssueKind } from '../configuration/issue-policy.types.js';
export type IssueRead = 'issue.read' | 'issue.list';
export type IssueDiscovery = {
  root: string;
  sourceRoot?: string;
  scope?: string;
  workflow: IssueKind;
  destination?: string;
  audience: string;
};
export type IssueSelection = IssueDiscovery & {
  destination: string;
  direction: 'inbound' | 'outbound';
  all?: true;
  external?: string[];
  includeClosed?: boolean;
  manual?: { source: string; sha256: string };
};
export interface IssueRoute {
  binding: string;
  capability: IssueRead;
  schemaVersion: 1;
  version: string;
  executable: string;
  sha256: string;
  provider: string;
  instance: string;
  project: string;
  repositoryId: string;
  principal: string;
  audience: string;
  credentialScope: string;
  guarantees: {
    pagination: boolean;
    stableIds: boolean;
    bounded: boolean;
    noRedirects: boolean;
    isolated: boolean;
  };
}
export interface IssueObject {
  type: 'issue' | 'pull-request';
  id: string;
  objectId: string;
  url: string;
  revision: string;
  state: 'open' | 'closed';
  title: string;
  body?: string;
  labels?: string[];
  component?: string;
}
export interface IssuePage {
  schemaVersion: 1;
  repositoryId: string;
  project: string;
  instance: string;
  principal: string;
  audience: string;
  revision: string;
  observedAt: string;
  complete: boolean;
  next: string | null;
  items: IssueObject[];
}
export type IssueRequest = {
  schemaVersion: 1;
  decision: string;
  deadline: number;
  maxBytes: number;
  maxItems: number;
  binding: string;
  capability: IssueRead;
  instance: string;
  project: string;
  repositoryId: string;
  principal: string;
  audience: string;
  states: ['open', 'closed'];
  cursor?: string;
  id?: string;
};
export interface IssueReadHost {
  describe(): readonly IssueRoute[];
  authorize(subject: {
    effect: IssueRead | 'local.import';
    digest: string;
    route: IssueRoute;
  }): boolean;
  read(request: IssueRequest, signal: AbortSignal): Promise<IssuePage>;
}
export type IssueDecision = {
  id: string;
  action: 'import' | 'link' | 'exclude' | 'defer';
  reason: string;
  ownerId?: string;
  workId?: string;
  kind?: IssueKind;
  text?: string;
  outcome?: string;
  acceptance?: string[];
  observed?: string | null;
  expected?: string | null;
  reproduction?: string;
};
export type IssueImport = IssueSelection & {
  at: string;
  source: string;
  disclosure: { approved: true; source: string };
  decisions: IssueDecision[];
  reviewedAt?: string;
};
export type IssueMatch = {
  workId: string;
  owner: string;
  archived: boolean;
  status: string;
  reason: string;
};
export type IssueRow = {
  id: string;
  state:
    | 'associated'
    | 'missing'
    | 'possible-match'
    | 'ambiguous'
    | 'excluded'
    | 'inaccessible'
    | 'tracked'
    | 'unlinked'
    | 'unresolved'
    | 'local-only';
  matches: IssueMatch[];
  url?: string;
  revision?: string;
  reason: string;
  remoteState?: 'open' | 'closed';
  otherDestinations?: string[];
};
export interface IssueComparison {
  coverage: 'complete' | 'partial' | 'unavailable' | 'disabled';
  reason: string[];
  digest: string;
  rows: IssueRow[];
  pages: number;
  continuation?: string;
  manual: boolean;
  route?: string;
  repositoryId?: string;
}
export interface IssueImportControl {
  approved: string;
  failAfterOperations?: number;
}
