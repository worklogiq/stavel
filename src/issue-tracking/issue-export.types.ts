import type {
  IssueReadHost,
  IssueRoute,
  IssueDiscovery,
  IssuePage,
} from './issue-exchange.types.js';

export type IssueExportSelection = IssueDiscovery & {
  destination: string;
  owner: string;
  workId: string;
  title: string;
  body: string;
  source: string;
  mode: 'delegated' | 'manual';
  manual?: { source: string; sha256: string };
};
type Address = Pick<IssueDiscovery, 'root' | 'sourceRoot' | 'scope'>;
export type IssueExportOperation = Address & {
  operation: string;
  verify?: true;
  evidence?: { source: string; sha256: string };
};
export type IssueExportBatch = Address & { operations: string[] };
export interface IssueExportControl {
  approved: string;
}
export type WriterRoute = Omit<IssueRoute, 'capability' | 'guarantees'> & {
  capability: 'issue.create' | 'issue.verify';
  guarantees: IssueRoute['guarantees'] & {
    oneAttempt: boolean;
    rawMarker: boolean;
    eventEvidence: boolean;
  };
};
export interface IssueWriter {
  ledgerId: string;
  epoch: number;
  writerId: string;
  root: string;
  projectId: string;
  authorityId: string;
  repositoryId: string;
  instance: string;
  project: string;
  audience: string;
  principal: string;
}
export interface ExportGrant {
  id: string;
  effect: 'reserve' | 'prepare' | 'send' | 'manual' | 'verify' | 'recover' | 'link' | 'handover';
  operation: string;
  digest: string;
  expiresAt: string;
}
export interface IssuePayload {
  title: string;
  body: string;
}
export interface IssueCandidate {
  id: string;
  objectId: string;
  url: string;
}
export interface IssueProof extends IssueCandidate {
  schemaVersion: 1;
  operation: string;
  repositoryId: string;
  instance: string;
  project: string;
  audience: string;
  type: 'issue';
  actor: string;
  createdAt: string;
  payload: IssuePayload;
  revision: string;
  eventId: string;
  claim: string;
  verifier: string;
  observedAt: string;
}
export interface ExportReceipt extends IssueCandidate {
  operation: string;
  repositoryId: string;
  actor: string;
  createdAt: string;
  grant: string;
  payloadDigest: string;
  revision: string;
  eventId: string;
  verifier: string;
  observedAt: string;
  proofDigest: string;
}
export interface IssueRecord {
  key: string;
  operation: string;
  target: Omit<IssueExportSelection, 'root' | 'sourceRoot'>;
  state: 'reserved' | 'prepared' | 'claimed' | 'confirmed' | 'linked';
  sourceDigest: string;
  writerDigest: string;
  retired: string[];
  prepared?: {
    digest: string;
    payload: IssuePayload;
    policyDigest: string;
    payloadDigest: string;
    routes: string;
    nativeDigest: string;
  };
  claim?: { id: string; time: string; grant: ExportGrant };
  receipt?: ExportReceipt;
}
export interface IssueLedger {
  schemaVersion: 1;
  writer: IssueWriter;
  revision: number;
  operations: IssueRecord[];
}
export interface DispatchInput {
  schemaVersion: 1;
  binding: string;
  operation: string;
  grantId: string;
  claim: string;
  repositoryId: string;
  instance: string;
  project: string;
  principal: string;
  audience: string;
  deadline: number;
}
// This trusted interface is injected independently. Candidate configuration never provides authority or storage.
export interface IssueExportHost extends IssueReadHost {
  writer(): IssueWriter;
  ledger(): IssueLedger;
  commit(expectedDigest: string, next: IssueLedger): boolean;
  routes(): readonly WriterRoute[];
  grant(request: Pick<ExportGrant, 'effect' | 'operation' | 'digest'>): ExportGrant | undefined;
  create(
    request: DispatchInput & { payload: IssuePayload },
    signal: AbortSignal,
  ): Promise<IssueCandidate>;
  verify(
    request: DispatchInput & { candidate: IssueCandidate },
    signal: AbortSignal,
  ): Promise<IssueProof>;
  corroborate?(observation: RecoveryObservation, digest: string): boolean;
  // The host proves prior writer revocation and complete, immutable carry-forward of all prior epochs.
  attestHandover?(writer: IssueWriter, prior: IssueRecord[]): boolean;
}
export type RecoveryObservation = { inventory: IssuePage; proof: IssueProof };
