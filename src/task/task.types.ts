import type { IdeaCaptureOptions } from '../idea/idea.types.js';

export interface TaskCaptureOptions extends Omit<IdeaCaptureOptions, 'captureKind'> {
  outcome: string;
  acceptance: string[];
}

export type TaskPromotionOptions = {
  root: string;
  sourceRoot?: string;
  scope?: string;
  capabilityId?: string;
  itemId: string;
  outcome: string;
  acceptance: string[];
  source: string;
};
