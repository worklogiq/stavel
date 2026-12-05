import path from 'node:path';
import type { VibeCheckpointOptions } from './lifecycle.types.js';

import { mutationPlan } from '../effects/effects.service.js';
import { Refused, fileHash, relativeName } from '../filesystem/filesystem.service.js';
import type { MigrationPlan } from '../framework.types.js';

import { requireFile } from './execution-evidence.service.js';
import { safeId } from './execution-validation.service.js';
import { document } from './packet-rendering.service.js';

export function planVibeCheckpoint(options: VibeCheckpointOptions): MigrationPlan {
  safeId(options.id);
  relativeName(options.ownerPath);
  if (
    !options.summary?.trim() ||
    !options.nextAction?.trim() ||
    !['decision', 'outcome', 'phase', 'handoff'].includes(options.trigger)
  )
    throw new Refused('checkpoint requires meaningful trigger, result and next action');
  const inputs = Object.fromEntries(
    options.sources.map((source) => [source, requireFile(options.root, source)]),
  );
  const name = `${options.ownerPath}/${options.id}.recon.md`;
  if (fileHash(options.root, name))
    throw new Refused('checkpoint exists; preserve its history and choose another identity');
  return mutationPlan({
    root: options.root,
    alignment: options.alignment,
    inputs,
    changes: [
      {
        path: name,
        content: document(
          `VIBE: ${options.id}`,
          'recon',
          'Trigger: ' +
            options.trigger +
            '\n\n' +
            options.summary +
            '\n\n## Sources\n\n' +
            options.sources
              .map(
                (source) =>
                  `- [${path.posix.basename(source)}](${path.posix.relative(options.ownerPath, source)})`,
              )
              .join('\n') +
            '\n\n## Next action\n\n' +
            options.nextAction,
          'repository-maintainer',
        ),
        reason: 'proportional contemporaneous VIBE checkpoint',
      },
    ],
  });
}
