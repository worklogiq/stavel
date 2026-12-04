import { captureIdea } from '../idea/application.service.js';
import type { IdeaCaptureResult } from '../idea/idea.types.js';
import { planIdeaCapture } from '../idea/planning.service.js';
import type { TaskCaptureOptions } from './task.types.js';

/** Capture actionable intent; registration does not authorize implementation. */
export function planTaskCapture(options: TaskCaptureOptions): IdeaCaptureResult {
  return planIdeaCapture({ ...options, captureKind: 'task' });
}

export function captureTask(
  options: TaskCaptureOptions,
  controls: Parameters<typeof captureIdea>[1] = {},
): IdeaCaptureResult {
  return captureIdea({ ...options, captureKind: 'task' }, controls);
}
