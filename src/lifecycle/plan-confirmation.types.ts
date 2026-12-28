export interface ProposalRevision {
  packetManifest?: string;
  proposal: string;
  revision: number;
  supersedes?: number;
  origin: 'vibe' | 'direct';
  confirmationPolicy: 'requester-per-revision' | 'independent';
  originRef: string;
  intentRef: string;
  project: string;
  owner: string;
  scope: string;
  plan: string;
  design: string;
  criteria: string;
  paths: string[];
  surfaces: string[];
  mechanisms: string[];
  risks: string[];
  effects: string[];
}
export interface ConfirmationOptions {
  sourceRoot?: string;
  root: string;
  proposalRef?: string;
  scope?: string;
  intentRef?: string;
  packetManifest?: string;
  paths?: string[];
  surfaces?: string[];
}
export interface PlanConfirmation {
  state: 'confirmed' | 'not-required' | 'required' | 'stale' | 'unverifiable' | 'not-assessed';
  execution: 'verified' | 'unverified';
  proposalRef?: string;
  owner?: string;
  origin?: ProposalRevision['origin'];
  confirmationPolicy?: ProposalRevision['confirmationPolicy'];
  decision?: Pick<ConsentDecision, 'source' | 'issuedAt' | 'expiresAt' | 'revoked' | 'result'>;
  executionDecision?: Pick<
    ConsentDecision,
    'source' | 'issuedAt' | 'expiresAt' | 'revoked' | 'result'
  >;
  revision?: number;
  planDigest?: string;
  intentRef?: string;
  subject?: string;
  policyDigest?: string;
  source?: string;
  executionSource?: string;
  reason?: string;
}
export interface ProtectedProposal extends ProposalRevision {
  planDigest: string;
  designDigest: string;
  criteriaDigest: string;
}
export interface ConsentDecision {
  type: 'plan-confirmation' | 'execution';
  proposal: string;
  subject: string;
  issuer: string;
  source: string;
  issuedAt: string;
  expiresAt: string;
  revoked: boolean;
  result: 'approved' | 'denied';
}
export interface ConfirmationAuthority {
  schemaVersion: 1;
  repository: string;
  project: string;
  requester: string;
  delegates: string[];
  records: ProtectedProposal[];
  decisions: ConsentDecision[];
}
