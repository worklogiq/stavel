export interface PolicyDiagnostic {
  ruleId: string;
  severity: 'error' | 'warning';
  path?: string;
  line?: number;
  column?: number;
  message: string;
  metric?: number;
}

export interface RuleOptions {
  enabled?: boolean;
  severity?: 'error' | 'warning';
  [key: string]: unknown;
}

export interface NamingPolicy {
  shape?: 'plain' | 'typed';
  identifierCase?: 'camel' | 'snake' | 'kebab' | 'pascal' | 'any';
  generatedIdentifierCase?: string;
  typeSegmentsCase?: 'kebab';
  allowedNames?: string[];
  identifierPattern?: string;
  legacyKinds?: string[];
  typePatterns?: string[];
  archiveKinds?: string[];
  archiveTypePatterns?: string[];
}

export interface PolicyConfig {
  schemaVersion?: number;
  documentation?: {
    roots?: string[];
    naming?: NamingPolicy;
    kinds?: string[];
    states?: string[];
    metadata?: {
      required?: string[];
      requiredFields?: string[];
      acceptedRequires?: string;
      activeRequires?: string;
      historicalPlanning?: Record<string, { sha256: string; source: string }>;
      kindAliases?: Record<string, string>;
      statusMappings?: {
        version: 1;
        fields: Record<string, string>;
        states?: Record<string, string>;
      };
    };
    archive?: {
      root?: string;
      historicalHeading?: string;
      activeRoots?: string[];
      allowedAudiences?: string[];
      allowedStates?: string[];
    };
    publication?: { requirePublicMarkerForCrossRoot?: boolean };
    audiences?: string[];
    exceptions?: string[];
    templateRoots?: string[];
  };
  source?: {
    roots?: string[];
    maxLines?: number;
    extensions?: string[];
    naming?: NamingPolicy;
    roles?: string[];
    scopes?: Record<
      string,
      {
        language?: string;
        naming?: NamingPolicy;
        roles?: string[];
        rules?: Record<string, boolean | RuleOptions>;
      }
    >;
  };
  rules?: Record<string, boolean | RuleOptions>;
  ignore?: string[];
  [key: string]: unknown;
}

export interface RuleContext {
  root: string;
  config: PolicyConfig;
  inputs?: string[];
  changedFiles?: string[];
}

export interface PolicyResult {
  ok: boolean;
  diagnostics: PolicyDiagnostic[];
}

export interface RuleModule {
  id: string;
  version: 1;
  applicability: string;
  check: (
    context: RuleContext,
    options: RuleOptions,
  ) => PolicyDiagnostic[] | Promise<PolicyDiagnostic[]>;
}

export type PolicyCheckOptions = {
  root: string;
  config?: PolicyConfig | Record<string, unknown>;
  inputs?: string[];
  changedFiles?: string[];
};

export type RuleDescriptor = { id: string; version: number; applicability: string };
