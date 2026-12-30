import { fileBytes, Refused } from '../filesystem/filesystem.service.js';
import type { FrameworkConfig } from '../framework.types.js';
import { workOptionsForConfiguration } from './configuration.service.js';
import { readWork } from './reader.service.js';

/** One participation selector shared by initialization, reads and activation. */
export function nativeParticipation(root: string, config: FrameworkConfig): boolean {
  const work = config.workflow?.work as Record<string, unknown> | undefined;
  const selected = work?.participation;
  if (selected === 'disabled') return false;
  if (selected !== undefined && !['native', 'on-demand'].includes(String(selected)))
    throw new Refused('workflow.work.participation must be native, on-demand or disabled');
  const options = workOptionsForConfiguration(root, config),
    route = options.registryFile!;
  // Existing stores remain selected, including malformed stores that must be diagnosed.
  return (
    selected !== 'on-demand' ||
    fileBytes(root, route) !== null ||
    (options.backend === 'markdown' && readWork(options).state !== 'empty')
  );
}
