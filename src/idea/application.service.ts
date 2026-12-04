import { applyPlan } from '../migration/migration.service.js';
import type { IdeaCaptureControls, IdeaCaptureOptions, IdeaCaptureResult } from './idea.types.js';
import { planIdeaCapture } from './planning.service.js';

/**
 * Apply the exact composed preview through the existing exclusive writer/journal;
 * failures propagate with recovery evidence.
 */
export function captureIdea(
  options: IdeaCaptureOptions,
  controls: IdeaCaptureControls = {},
): IdeaCaptureResult {
  const result = planIdeaCapture(options);
  if (!result.plan || controls.preview) return result;
  const application = applyPlan(result.plan, {
    dryRun: controls.dryRun,
    failAfterOperations: controls.failAfterOperations,
  });
  return { ...result, state: controls.dryRun ? 'preview' : 'captured', application };
}
