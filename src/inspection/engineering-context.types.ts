import type { Track } from '../framework.types.js';
import type {
  ContextStage,
  GateMode,
  contextStage,
} from '../configuration/context-policy.service.js';
import type {
  ConceptResult,
  EngineeringIntent,
  GoverningResult,
} from '../philosophies/concept.types.js';
import type { AssociationReport } from '../issue-tracking/associations.types.js';

export interface EngineeringContextOptions {
  root: string;
  sourceRoot?: string;
  scope?: string;
  track?: Track;
  stage?: string;
  mode?: string;
  intent?: string;
  intentRef?: string;
  proposalRef?: string;
  packetManifest?: string;
  changed?: boolean;
  base?: string;
  owner?: string;
  concept?: string;
  text?: string;
  at?: string;
  cursor?: string;
  limit?: number;
}

export interface ContextQuestion {
  id: string;
  scope: string;
  version: number;
  questionDigest: string;
  required: boolean;
  applicable: boolean | 'unknown';
  answered: boolean;
  validity: 'valid' | 'invalid' | 'unassessed';
  evidence: 'supported' | 'contradicted' | 'missing' | 'unknown';
  answerSource: string | null;
  answerScope: string | null;
  history: 'unknown' | 'unchanged' | 'revised' | 'incompatible';
  reasons: string[];
  triggerSource?: string;
}

export interface ContextChange {
  guard?: NonNullable<ReturnType<typeof import('./guard-changes.service.js').reviewGuardChanges>>;
  base: string;
  mergeBase: string;
  head: string;
  candidate: string;
  committed: string[];
  staged: string[];
  unstaged: string[];
  untracked: string[];
  paths: string[];
}

export type ContextRow = { scope: string; kind: string; id: string; details: unknown };
export interface EngineeringContext {
  schemaVersion: 1;
  revision: string;
  scope: string;
  stage: ContextStage;
  legacy?: ReturnType<typeof contextStage>['legacy'];
  mode?: string;
  inputsDigest: string;
  changes?: ContextChange;
  intent?: EngineeringIntent;
  intentRef?: string;
  owners: string[];
  governing: GoverningResult;
  scopes: Array<{
    scope: string;
    governing: GoverningResult;
    mode: GateMode;
    inputsDigest: string;
  }>;
  inspectionCoverage: 'complete' | 'partial' | 'unavailable';
  work: Array<{
    id: string;
    owner: string;
    status: string;
    phase: string;
    implementationStatus?: string;
  }>;
  workState: string;
  associations: Pick<
    AssociationReport,
    'coverage' | 'absenceEstablished' | 'remoteFreshness' | 'reason' | 'evidenceRevision' | 'scope'
  > & {
    items: AssociationReport['items'];
    historical: AssociationReport['historical'];
    receipts: AssociationReport['receipts'];
  };
  roles: Record<string, string>;
  guidance: Record<string, string[]>;
  observedSurfaces: string[];
  proposedSurfaces: string[];
  excluded: ConceptResult['excluded'];
  conflicts: ConceptResult['conflicts'];
  addedObligations: string[];
  unresolvedSources: string[];
  reassess: string[];
  alignment: 'complete' | 'incomplete' | 'unknown';
  questionCatalog: { version: number; digest: string; bytesSha256: string };
  unresolved: string[];
  unknown: string[];
  questions: ContextQuestion[];
  planning: 'absent' | 'unavailable' | 'observed';
  confirmation: import('../lifecycle/plan-confirmation.types.js').PlanConfirmation;
  verdict: { state: string; subject?: string; blockers?: string[] };
  gate: {
    stage: ContextStage;
    mode: GateMode;
    result: 'inventory' | 'skipped' | 'warning' | 'blocked' | 'satisfied';
  };
  readiness: { tool: boolean; authoring: boolean; design: boolean; execute: boolean };
  authorized: false;
  blockers: string[];
  blockerCount: number;
  diagnostics: Array<{
    code: string;
    severity: 'warning' | 'error';
    stage: ContextStage;
    source: string;
    reason: string;
    recovery: string;
  }>;
  nextAction: string;
  text?: string;
  rows: ContextRow[];
  total: number;
  nextCursor: string | null;
}
