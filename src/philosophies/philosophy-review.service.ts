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
