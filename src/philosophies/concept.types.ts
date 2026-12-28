export interface EngineeringIntent {
  schemaVersion: 1;
  id: string;
  revision: number;
  supersedes?: number;
  project: string;
  scope: string;
  owner: string;
  source: string;
  issuer: string;
  outcome: string;
  proposedSurfaces: string[];
}

export interface ConceptDefinition {
  id: string;
  version: 1;
  question: string;
  owner?: string;
  aliases?: string[];
  when?: { surface: string };
  requires?: string[];
  recommends?: string[];
  related?: string[];
}

export type PhilosophySource =
  | { kind: 'local' | 'framework'; ref: string; sha256?: string }
  | { kind: 'pack'; lock: string; subject: string; revision: string; sha256?: string };

export interface ConceptBinding {
  schemaVersion?: 1;
  id: string;
  role: 'governing' | 'subject';
  scope: string;
  concept?: string;
  relation: 'bind' | 'inherit' | 'refine' | 'supplement' | 'replace';
  parent?: string;
  source?: PhilosophySource;
  decision?: { ref: string; sha256: string; compatibility?: 'compatible' | 'conflicting' };
  disposition?: 'accepted' | 'proposed';
}
export interface AlignmentFinding {
  scope: string;
  subject: string;
  subjectRevision: string;
  governingRevision: string;
  subjectResult: 'met' | 'unmet' | 'unknown';
  observation: string;
  evidence: { ref: string; sha256: string };
  nextAction: string;
}
export interface ConceptPolicy {
  schemaVersion: 1;
  project?: string;
  mode?: 'warn' | 'enforce';
  extensions?: ConceptDefinition[];
  baseline?: string[];
  surfaces?: Record<string, string[]>;
  bindings?: ConceptBinding[];
  omissions?: Array<{ scope: string; id: string; concepts: string[]; reason: string }>;
  findings?: AlignmentFinding[];
}

export interface ConceptOptions {
  root: string;
  sourceRoot?: string;
  stage?: string;
  scope?: string;
  intent?: string;
  intentRef?: string;
  candidates?: Array<{ surface: string; reason: string }>;
  concept?: string;
  text?: string;
  at?: string;
  list?: boolean;
  enabled?: boolean;
  limit?: number;
  cursor?: string;
}

export interface ConceptSegment {
  id: string;
  scope: string;
  relation: ConceptBinding['relation'];
  parent?: string;
  source?: PhilosophySource;
  decision?: ConceptBinding['decision'];
  revision: string;
  contentHash?: string;
  path?: string;
  text?: string;
  displaced?: boolean;
}

export interface GoverningResult {
  state: 'unconfigured' | 'effective' | 'conflicting' | 'unavailable';
  head: string | null;
  revision: string | null;
  lineage: ConceptSegment[];
  candidates: ConceptBinding[];
  findings: string[];
}

export interface ConceptSubject {
  id: string;
  state: 'verified' | 'unavailable' | 'conflicting' | 'omitted';
  revision: string | null;
  governedBy: string | null;
  governingRevision: string | null;
  sources: ConceptSegment[];
  triggers: string[];
  findings: string[];
}
export interface SurfaceTrigger {
  surface: string;
  origin: 'configured' | 'declared' | 'observed' | 'proposed';
  source: string;
  revision: string;
}

export interface ConceptResult {
  schemaVersion: 1;
  ok: boolean;
  scope: string;
  stage: string;
  inputsDigest: string;
  intent?: EngineeringIntent;
  intentRef?: string;
  historyDigest?: string;
  surfaces: SurfaceTrigger[];
  candidates: NonNullable<ConceptOptions['candidates']>;
  governing: GoverningResult;
  obligations: string[];
  addedObligations: string[];
  recommendations: string[];
  subjects: ConceptSubject[];
  excluded: NonNullable<ConceptPolicy['omissions']>;
  conflicts: Array<{ omitted: string; trigger: string; concept: string }>;
  alignmentFindings: Array<
    AlignmentFinding & { stale: boolean; alignment: 'conflicting'; governedBy: string | null }
  >;
  relationships: Pick<
    ConceptSubject,
    'id' | 'state' | 'revision' | 'governedBy' | 'governingRevision'
  >[];
  reassess: string[];
  unresolvedSources: string[];
  diagnostics: string[];
  gate: {
    stage: string;
    mode: 'warn' | 'enforce';
    result: 'warning' | 'blocked' | 'satisfied' | 'inventory';
  };
  nextAction: string;
  nextCursor: string | null;
  catalog?: ConceptDefinition[];
  bindings?: ConceptBinding[];
}
