import type { WorkItem } from './work.types.js';

/** Only this bounded section is mutable work authority; surrounding knowledge remains untouched. */
export interface MarkdownWorkRecord extends Record<string, unknown> {
  id: string;
  ownerId: string;
  recordType: 'capture' | 'initiative';
  title: string;
  history: unknown[];
  packetFile?: string;
  sourceIdea?: string;
}

export interface ParsedMarkdownWork {
  value: MarkdownWorkRecord;
  start: number;
  end: number;
}

export interface MarkdownWorkEntry {
  path: string;
  text: string;
  value: MarkdownWorkRecord;
  item: WorkItem;
}
