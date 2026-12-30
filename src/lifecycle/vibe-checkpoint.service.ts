import path from 'node:path';
import type { VibeCheckpointOptions } from './lifecycle.types.js';

import { mutationPlan } from '../effects/effects.service.js';
import {
  Refused,
  digest,
  fileBytes,
  relativeName,
  jsonText,
} from '../filesystem/filesystem.service.js';
import { insist } from '../philosophies/concept-policy.service.js';
import { validateProposal, follows, sourcePin } from './proposal-revision.service.js';
import { evidenceSection } from './source-reference.service.js';
import type { ProposalRevision } from './plan-confirmation.types.js';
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
  const original = fileBytes(options.root, name);
  if (options.proposal !== undefined) {
    const p = options.proposal;
    validateProposal(p);
    insist(
      p.origin === 'vibe' &&
        p.proposal === options.id &&
        p.plan === name + '#stavel-evidence=proposal-' + p.revision,
      'VIBE proposal must bind its owner checkpoint and revision',
    );
    insist(
      original ? options.expectedDigest === digest(original) : options.expectedDigest === undefined,
      'Stale or missing owner checkpoint revision',
    );
    const previous = original?.toString('utf8') ?? '';
    let prior: ProposalRevision | undefined;
    if (original) {
      insist(
        Buffer.from(previous).equals(original) &&
          previous.startsWith('# VIBE: ' + options.id + '\n') &&
          (previous.match(/^<!-- stavel:evidence proposal-\d+ -->$/gm)?.length ?? 0) ===
            p.revision - 1 &&
          p.revision > 1,
        'Unknown or conflicting checkpoint history',
      );
      for (let i = 1; i < p.revision; i++) {
        const body = evidenceSection(original, 'proposal-' + i).toString('utf8');
        const block = body.match(/^<!-- stavel:proposal\n([\s\S]+?)\n-->/);
        insist(block, 'Missing proposal origin');
        const old: ProposalRevision = JSON.parse(block[1]);
        validateProposal(old);
        insist(old.plan === name + '#stavel-evidence=proposal-' + i, 'Wrong proposal checkpoint');
        follows(old, prior);
        prior = old;
      }
    }
    follows(p, prior);
    for (const ref of [p.design, p.criteria]) {
      const pin = sourcePin(options.root, ref);
      insist(pin.path !== name, 'Use independent design and acceptance evidence');
      inputs[pin.path] = pin.file;
    }
    const record = jsonText(p).trim();
    insist(
      !record.includes('-->') &&
        ![options.summary, options.nextAction, ...options.sources].some((s) => s.includes('<!--')),
      'Nested proposal metadata',
    );
    const identity = 'proposal-' + p.revision;
    const section = [
      '<!-- stavel:evidence ' + identity + ' -->',
      '<!-- stavel:proposal',
      record,
      '-->',
      'Trigger: ' + options.trigger,
      '',
      options.summary,
      '',
      'Sources: ' + options.sources.join(', '),
      '',
      'Next action: ' + options.nextAction,
      '<!-- /stavel:evidence ' + identity + ' -->',
    ].join('\n');
    const content = original
      ? previous + '\n' + section + '\n'
      : document('VIBE: ' + options.id, 'recon', section, 'repository-maintainer');
    insist(Buffer.byteLength(content) <= 1024 * 1024, 'Checkpoint too large');
    evidenceSection(Buffer.from(content), identity);
    return mutationPlan({
      root: options.root,
      alignment: options.alignment,
      inputs: { ...inputs, [name]: original ? digest(original) : null },
      changes: [
        {
          path: name,
          content,
          reason: 'Preserve VIBE proposal lineage and append reviewed owner revision',
        },
      ],
    });
  }
  if (original || options.expectedDigest !== undefined)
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
