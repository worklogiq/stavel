import type { ConfigurationOwner } from '../configuration/configuration.types.js';

export interface RoleBinding {
  ref: string;
  owner?: string;
  authority?: string;
  revision?: string;
}

export interface FeatureBinding {
  id: string;
  parent: string;
  home: string;
  roles?: Record<string, RoleBinding>;
  surfaces?: string[];
  owns?: string[];
}

export interface CapabilityDeclaration {
  schemaVersion: 1;
  id: string;
  parent?: string;
  maturity: 'proposal' | 'active';
  activation?: string;
  aliases?: string[];
  surfaces?: string[];
  owns?: string[];
  features?: FeatureBinding[];
  roles?: Record<string, RoleBinding>;
  applicability?: Record<
    string,
    { state: 'inapplicable' | 'triggered'; reason: string; source: string }
  >;
  workRefs?: string[];
  deliveries?: string[];
}

export interface OwnerBinding {
  id: string;
  role: ConfigurationOwner['role'];
  parent?: string;
  path: string;
  source: string;
  revision: string;
  roles: Record<string, RoleBinding>;
  declaration?: CapabilityDeclaration;
}

export interface RoleObservation {
  location: 'missing' | 'present' | 'inherited' | 'external';
  binding?: RoleBinding;
  sha256?: string;
  state?: string;
  findings: string[];
}

export interface DiscoveryCandidate {
  path: string;
  sha256: string;
  kind: string;
  owners: string[];
  placeholder?: boolean;
  id?: string;
  maturity?: 'active' | 'proposal';
}
export interface CapabilityDiscovery {
  schemaVersion: 1;
  scope?: string;
  owners: Array<
    Omit<OwnerBinding, 'roles'> & {
      roles: Record<string, RoleObservation>;
      gaps: string[];
      findings: string[];
      observed: string[];
      work: string[];
      deliveries: string[];
    }
  >;
  candidates: DiscoveryCandidate[];
  activeGaps: string[];
  proposals: string[];
  overlaps: Array<{ path: string; owners: string[] }>;
  workState: string;
  findings: string[];
  inputs: Record<string, string | null>;
}
