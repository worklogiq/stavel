import type { AnswersDocument, MigrationPlan, Track } from '../framework.types.js';

export interface Parsed {
  command: string;
  subcommand?: string;
  ideaText?: string;
  values: Record<string, string>;
  flags: Set<string>;
}

export interface CliIo {
  issueExportHost?: import('../issue-tracking/issue-export.types.js').IssueExportHost;
  issueReadHost?: import('../issue-tracking/issue-exchange.types.js').IssueReadHost;
  out?: (text: string) => void;
  error?: (text: string) => void;
  ask?: (prompt: string) => Promise<string>;
}

export interface CliCommandContext {
  issueExportHost?: CliIo['issueExportHost'];
  issueReadHost?: CliIo['issueReadHost'];
  parsed: Parsed;
  values: Parsed['values'];
  flags: Parsed['flags'];
  root: string;
  sourceRoot: string | undefined;
  track: Track;
  answers: AnswersDocument | undefined;
  ask: CliIo['ask'];
  out: (text: string) => void;
  error: (text: string) => void;
  authorKind: 'agent-assisted' | 'deterministic';
  required: (name: string) => string;
  selectedScope: () => Promise<string | undefined>;
  input: <T>() => T;
  reportProvenance: (plan: MigrationPlan) => MigrationPlan;
  applyOrPreview: (plan: MigrationPlan) => void;
  setConfigurationInputs: (inputs: Record<string, string | null>) => void;
}
