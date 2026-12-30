export type IssueKind = 'idea' | 'task' | 'defect';
export type IssueCapability = 'issue.list' | 'issue.read' | 'issue.create' | 'issue.verify';
export interface IssueDestination {
  provider: string;
  instance: string;
  project: string;
  bindings?: Partial<Record<IssueCapability, string>>;
  marker?: { storage: 'body-comment' | 'field'; format: 'stavel-v1'; field?: string };
}
export interface IssueClassPolicy {
  enabled?: boolean;
  provider?: string;
  project?: string;
  template?: string;
  destinations?: string[];
}
export type IssuePolicy = Partial<Record<IssueKind, IssueClassPolicy>> & {
  destinations?: Record<string, IssueDestination>;
};
