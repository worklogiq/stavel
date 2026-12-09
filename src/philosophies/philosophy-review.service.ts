import { headings } from '@worklogiq/mdcomposer';
import { Refused } from '../filesystem/filesystem.service.js';
import type { PhilosophyReviewProposal } from './philosophy-planning.types.js';

/** Compound preparation cannot return an apply-ready plan until these exact proposals are reviewed. */
export class PhilosophyReviewRequired extends Refused {
  readonly proposals: PhilosophyReviewProposal[];

  constructor(proposals: PhilosophyReviewProposal[]) {
    super('philosophy reconciliation requires review of the concrete proposals');
    this.proposals = structuredClone(proposals);
  }
}

export function hasPhilosophyExceptions(
  text: string,
  envelope: { start: number; end: number },
): boolean {
  const outside = text.slice(0, envelope.start) + text.slice(envelope.end);
  const entries = headings(outside);
  const exceptionSections = entries.filter((entry) =>
    /^scoped-exceptions(?:-\d+)?$/.test(entry.slug),
  );
  if (exceptionSections.length !== 1) return Boolean(outside.trim());
  const section = exceptionSections[0];
  const next = entries.find((entry) => entry.start > section.start && entry.depth <= section.depth);
  return Boolean(outside.slice(section.end, next?.start).trim());
}
