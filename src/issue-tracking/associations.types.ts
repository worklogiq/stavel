import type { LegacyIssue, LegacyInventory } from '../planning/legacy-inventory.types.js';

export interface AssociationPolicy {
  enabled?: boolean;
  legacyFields?: string[];
}
export type AssociationReference =
  | string
  | {
      provider: string;
      project?: string;
      id: string;
      url: string;
      instance?: string;
      objectType?: string;
    };
type Evidence = { source: string; sha256: string };
export type AssociationObservation = Evidence & {
  availability: 'open' | 'closed' | 'moved' | 'confirmed-missing' | 'denied' | 'unknown';
  observedAt: string;
  revision?: string;
  repositoryId?: string;
  objectId?: string;
};
export type ExternalIntent = Evidence & {
  reference: AssociationReference;
  revision: string;
  criteria: string[];
};
type Common = { root: string; sourceRoot?: string; scope?: string };
export type AssociationOptions = Common & {
  owner?: string;
  workId?: string;
  reference?: AssociationReference;
  external?: ExternalIntent;
};
type Role = 'tracking' | 'informational';
export type AssociationEdit = Common & {
  owner: string;
  workId: string;
  at: string;
  operation: 'link' | 'unlink' | 'restore' | 'replace' | 'exclude' | 'observe' | 'move';
  reference: AssociationReference;
  previous?: AssociationReference;
  role?: Role;
  primary?: boolean;
  legacy?: string[];
  observation?: AssociationObservation;
  source: string;
  reason: string;
  disclosure: { approved: true; source: string };
};
export type Locator = Omit<LegacyIssue, 'locations'> & { url: string; locator: string };
export type StoredAssociation = Locator & {
  schemaVersion: 1;
  role: Role;
  primary: boolean;
  retired: boolean;
  aliases: Locator[];
  observation?: AssociationObservation;
  lastGood?: AssociationObservation;
};
export type AssociationReview = Pick<
  AssociationEdit,
  'operation' | 'reason' | 'source' | 'disclosure' | 'at'
> & { key: string; adopted: string[]; legacyRows: AssociationRow[] };
export type AssociationRow = Locator & {
  owner: string;
  workId: string;
  role: Role | 'unresolved';
  primary: boolean;
  origin: 'managed' | 'legacy' | 'history' | 'receipt';
  location: string;
  fingerprint?: string;
  aliases?: Locator[];
  observation?: AssociationObservation;
  lastGood?: AssociationObservation;
  availability: AssociationObservation['availability'] | 'never-verified';
};
export interface AssociationReport {
  coverage: 'complete' | 'partial' | 'unavailable' | 'disabled';
  scope: {
    projectId?: string;
    authorityId?: string;
    owner?: string;
    workId?: string;
    reference?: string;
  };
  items: AssociationRow[] | null;
  historical: AssociationRow[];
  receipts: LegacyInventory['receipts'];
  reason: string[];
  absenceEstablished: boolean;
  remoteFreshness: 'unknown';
  evidenceRevision: string;
  digest: string;
  external?: ExternalIntent;
  authority: { native: string[]; provider: string[]; exchange: string[] };
  inputs: Record<string, string | null>;
}
