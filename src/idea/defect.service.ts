import { Refused } from '../filesystem/filesystem.service.js';
import { captureIdea } from './application.service.js';
import { planIdeaCapture } from './planning.service.js';
import { plain } from './policy.service.js';
import type {
  DefectCaptureOptions,
  IdeaCaptureControls,
  IdeaCaptureOptions,
} from './idea.types.js';

function report(options: DefectCaptureOptions): IdeaCaptureOptions {
  const { summary, observed, expected, details, ...common } = options;
  if (
    details !== undefined &&
    (!plain(details) || ['version', 'observed', 'expected'].some((key) => key in details))
  )
    throw new Refused('defect details must not replace report fields');
  return {
    ...common,
    title: summary,
    text: summary,
    captureKind: 'defect',
    defect: { ...details, version: 1, observed, expected },
  };
}
export function planDefectCapture(options: DefectCaptureOptions) {
  return planIdeaCapture(report(options));
}
export function captureDefect(options: DefectCaptureOptions, controls: IdeaCaptureControls = {}) {
  return captureIdea(report(options), controls);
}
