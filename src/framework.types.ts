export type Severity = 'error' | 'warning';
export interface Diagnostic {
  ruleId: string;
  severity: Severity;
  path?: string;
  line?: number;
  message: string;
}
export type Track = 'greenfield' | 'existing' | 'research';
export type NamingCase = 'camel' | 'snake' | 'kebab' | 'pascal' | 'any';
export interface NamingConvention {
  shape: 'plain' | 'typed';
  identifierCase: NamingCase;
  generatedIdentifierCase?: Exclude<NamingCase, 'any'>;
  identifierPattern?: string;
  typePatterns?: string[];
  legacyKinds?: string[];
  archiveKinds?: string[];
  archiveTypePatterns?: string[];
}
export interface TestLayout {
  placement: 'follow-repository' | 'language-convention' | 'colocated' | 'separate' | 'custom';
  roots?: string[];
  patterns?: string[];
}
export interface TestingConfig extends TestLayout {
  fallback: 'ask' | 'language-convention';
  scopes?: Record<string, TestLayout>;
}
export interface TestLayoutEvidence {
  layout: 'none' | 'unknown' | 'mixed' | 'colocated' | 'separate';
  colocated: string[];
  separate: string[];
  unclassified: string[];
}
/** @deprecated Retained to read historical policy. */
export interface StoryConfig {
  generation: 'ask-when-relevant' | 'ask' | 'always' | 'never';
  template: string;
}
export interface FrameworkConfig {
  schemaVersion: number;
  id?: string;
  version?: number;
  documentation?: {
    roots?: string[];
    naming?: NamingConvention;
    kinds?: string[];
    states?: string[];
    metadata?: Record<string, unknown>;
    archive?: Record<string, unknown>;
    [key: string]: unknown;
  };
  source?: Record<string, unknown>;
  rules?: Record<string, unknown>;
  testing?: TestingConfig;
  philosophies?: import('./philosophies/philosophy-packs.types.js').PhilosophyConfiguration;
  [key: string]: unknown;
  workflow?: {
    releaseHints?: boolean;
    /** @deprecated Historical configuration only. */
    /** @deprecated Historical selection only. */
    stories?: StoryConfig;
    context?: import('./configuration/context-policy.service.js').ContextPolicy;
    issueTracking?: import('./configuration/issue-policy.types.js').IssuePolicy;
    associations?: import('./issue-tracking/associations.types.js').AssociationPolicy;
    [key: string]: unknown;
  };
}
export interface Asset {
  id?: string;
  source: string;
  target: string;
  role: string;
  deliveries?: AssetDelivery[];
}
export interface AssetDelivery {
  destination: 'skill' | 'repository' | 'runtime';
  path: string;
  ownership: 'distribution' | 'managed' | 'seed' | 'runtime';
  selection: 'core' | 'on-demand' | 'legacy';
  purpose: string;
  feature?: string;
}
export interface AssetCatalog {
  product: 'stavel';
  schemaVersion: number;
  assets: Asset[];
  entrypoints?: { index: string; constitution: string; profile: string };
  agentsTemplate?: string;
  profileTemplate?: string;
  skill?: { source: string };
}
export interface Question {
  id: string;
  group: string;
  prompt: string;
  type?: string;
  options?: Array<string | { value?: string; id?: string; label?: string }>;
  default?: unknown;
  required?: boolean;
  applicability?: unknown;
  [key: string]: unknown;
}
export interface AnswerRecord {
  value?: unknown;
  status?: string;
  source?: string;
  evidence?: string[];
  [key: string]: unknown;
}
export interface Alignment {
  confirmed: boolean;
  instruction: string;
}
export interface AnswersDocument {
  answers: Record<string, unknown | AnswerRecord>;
  alignment: Alignment;
  useDefaults?: boolean;
  configuration?: FrameworkConfig;
  mappings?: Record<string, string>;
  lifecycleMappings?: Record<string, string>;
  ownership?: Record<string, string>;
  acceptanceRecords?: Record<string, string>;
  revisionDates?: Record<string, string>;
  history?: Array<{ topic: string; observation: string; sources: string[]; status?: string }>;
}
export interface RepositoryFile {
  path: string;
  hash: string;
  size: number;
}
export interface Inspection {
  schemaVersion: 1;
  root: string;
  exists: boolean;
  files: RepositoryFile[];
  instructionFiles: string[];
  documentRoots: string[];
  languages: string[];
  packageScripts: Record<string, string>;
  defaultBranch?: { branch?: string; source: string };
  manifest: Record<string, unknown> | null;
  historySources: string[];
  notes: string[];
  testLayout?: TestLayoutEvidence;
  gitHistory?: {
    head?: string;
    entries: Array<{ revision: string; date: string; subject: string }>;
    limit: number;
    note: string;
  };
}
export interface QuestionsResult {
  schemaVersion: 1;
  questions: Question[];
  unresolved: string[];
  resolved: Record<string, unknown>;
  observations: string[];
  taxonomy?: {
    mode: string;
    effective: NonNullable<FrameworkConfig['documentation']>;
    customization: unknown;
  };
}
export type OperationKind = 'create' | 'update' | 'move' | 'delete';
export interface PlanOperation {
  id: string;
  kind: OperationKind;
  path: string;
  from?: string;
  beforeHash: string | null;
  afterHash: string | null;
  content?: string;
  encoding?: 'base64';
  reason: string;
}
export interface SourceInventory {
  roots: string[];
  files: string[];
}
export interface MigrationPlan {
  successorSelection?: import('./lifecycle/successor.types.js').SuccessorSelection;
  product: 'stavel';
  schemaVersion: 2 | 3 | 4 | 5 | 6;
  /** Older saved previews are readable for journal recovery only when authoring documents. */
  authoringVersion?: 2;
  id: string;
  root: string;
  frameworkVersion: string;
  profileVersion: string;
  mode: 'bootstrap' | 'adopt' | 'migrate';
  track: Track;
  projectName: string;
  alignment: Alignment;
  decisions: Record<string, unknown>;
  inputs: Record<string, string | null>;
  sourceInventories?: SourceInventory[];
  sourceReferences?: import('./lifecycle/lifecycle.types.js').SourceReference[];
  operations: PlanOperation[];
  diagnostics: Diagnostic[];
  createdAt: string;
  execution?: { kind: 'deterministic' | 'agent-assisted'; source?: string; warnings: string[] };
  gitGuardActivation?: import('./git-guard/git-guard.types.js').GitGuardActivation;
}
export interface FileTransition {
  path: string;
  beforePath?: string;
  before: string | null;
  after: string | null;
}
export interface MigrationJournal {
  schemaVersion: 1;
  plan: MigrationPlan;
  state: 'applying' | 'complete' | 'rolling-back' | 'rolled-back';
  files: FileTransition[];
  completedPaths: string[];
  createdDirectories: string[];
  /** Opaque adapter recovery data, persisted and checksummed before planned effects. */
  recoveryContext?: Record<string, unknown>;
}
export interface CreatePlanOptions {
  root: string;
  name: string;
  track?: Track;
  mode?: 'bootstrap' | 'adopt' | 'migrate';
  answers: AnswersDocument;
  sourceRoot?: string;
  frameworkPath?: string;
  configurationHome?: 'root' | 'directory';
  upgradeBaseline?: boolean;
  /** Explicit aligned local pack request, composed into this repository plan before init preflight. */
  philosophyPack?: import('./philosophies/philosophy-planning.types.js').PhilosophyAdoptionRequest;
}
export interface CheckResult {
  context?: import('./inspection/engineering-context.types.js').EngineeringContext;
  packet?: import('./lifecycle/packet-diagnostics.types.js').PacketDiagnostics;
  ok: boolean;
  diagnostics: Diagnostic[];
  notes: string[];
}
export interface Distribution {
  root: string;
  version: string;
  catalog: AssetCatalog;
  config: FrameworkConfig;
  questions: Question[];
}
