import type { PolicyConfig, RuleOptions } from '../rules/policy.types.js';
import type { LintBaseline } from './lint.types.js';

/** One opt-in, repository-owned home for source lint selections and reviewed debt. */
export interface LintSettings {
  schemaVersion: 1;
  source?: Pick<NonNullable<PolicyConfig['source']>, 'roots' | 'extensions' | 'scopes'>;
  naming?: {
    style?: 'combo-kebab' | 'typed' | 'plain';
    identifierCase?: 'camel' | 'snake' | 'kebab' | 'pascal' | 'any';
    suffixes?: string[];
    allowedNames?: string[];
  };
  rules?: Record<string, boolean | RuleOptions>;
  ignore?: string[];
  ratchet?: { enabled: boolean; baseline?: LintBaseline };
}
