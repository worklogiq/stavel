import type { AnswersDocument, MigrationPlan } from '../framework.types.js';

export interface InitCliRequest {
  values: Record<string, string>;
  flags: Set<string>;
  answers?: AnswersDocument;
  out: (text: string) => void;
  error: (text: string) => void;
  ask?: (prompt: string) => Promise<string>;
  cache?: string;
  reviewRepositoryPlan?: (plan: MigrationPlan) => MigrationPlan;
}

export type InitSummaryChild = {
  state: string;
  changed: number | null;
  journal?: string;
  guardJournal?: string;
  message?: string;
};

export type InitSummaryChildren = { repository: InitSummaryChild; skills: InitSummaryChild };

export type InitSummarySessionReset = { state: string; file?: string; message?: string };
