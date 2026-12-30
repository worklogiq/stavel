import {
  digest,
  fileBytes,
  jsonText,
  Refused,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import {
  philosophyMarkdownPath,
  validatePhilosophyIdentity,
} from './manifest-validation.service.js';
import {
  detachPhilosophySource,
  philosophyEnvelope,
  philosophyIncludeTarget,
} from './philosophy-composition.service.js';
import { assertPhilosophyPathCase, pinFor } from './philosophy-lock.service.js';
import type { PhilosophyPackManifest } from './philosophy-packs.types.js';
import type {
  LockedPhilosophyPack,
  PhilosophyPackPlanningOptions,
  PhilosophyReviewProposal,
} from './philosophy-planning.types.js';

export function acceptedPhilosophyTargets(
  root: string,
  previous: LockedPhilosophyPack | undefined,
  manifest?: PhilosophyPackManifest,
) {
  return new Map(
    (previous?.selections ?? []).map((selection) => {
      assertPhilosophyPathCase(root, selection.target);
      const bytes = fileBytes(root, selection.target);
      if (
        !bytes ||
        bytes.length > 1024 * 1024 ||
        !Buffer.from(bytes.toString('utf8')).equals(bytes)
      )
        throw new Refused(
          `accepted philosophy target is missing, oversized or invalid UTF-8: ${selection.target}`,
        );
      const document = manifest!.documents.find((item) => item.id === selection.id)!;
      const includeTarget = philosophyIncludeTarget(
        selection.target,
        pinFor(previous!, selection.id).cachePath + '/' + document.path,
      );
      const text = bytes.toString('utf8');
      const envelope = philosophyEnvelope(text, includeTarget);
      if (envelope.sha256 !== selection.managedSha256)
        throw new Refused(`accepted philosophy managed content changed: ${selection.target}`);
      return [selection.id, { selection, bytes, text, includeTarget, envelope }];
    }),
  );
}

export function selectedPhilosophyMigration(
  options: PhilosophyPackPlanningOptions,
  previous: LockedPhilosophyPack | undefined,
) {
  const selections = options.selections;
  const old = previous?.selections ?? [];
  for (const selection of selections) {
    const prior = old.find((item) => item.id === selection.id);
    if (prior && prior.target !== selection.target)
      throw new Refused('philosophy retarget requires a separate preservation migration');
  }
  const removed = old.filter((item) => !selections.some((selection) => selection.id === item.id));
  const added = selections.filter((item) => !old.some((selection) => selection.id === item.id));
  const changed = Boolean(previous && (removed.length || added.length));
  const migration = options.selectionMigration;
  if (changed && (options.mode !== 'update' || migration === undefined))
    throw new Refused(
      'philosophy selection changes require an explicit update preservation migration',
    );
  if (migration !== undefined) {
    if (
      !migration ||
      typeof migration !== 'object' ||
      Array.isArray(migration) ||
      Object.keys(migration).some((key) => !['source', 'retainedRemovals'].includes(key)) ||
      typeof migration.source !== 'string' ||
      !migration.source.trim() ||
      !Array.isArray(migration.retainedRemovals) ||
      migration.retainedRemovals.length > 256
    )
      throw new Refused(
        'selection preservation migration requires bounded removals and a real source',
      );
    if (!changed || options.mode !== 'update')
      throw new Refused(
        'selection preservation migration requires an actual update selection change',
      );
    const requested = migration.retainedRemovals
      .map((item) => {
        if (
          !item ||
          typeof item !== 'object' ||
          Array.isArray(item) ||
          Object.keys(item).some((key) => !['id', 'target'].includes(key))
        )
          throw new Refused('invalid retained philosophy removal');
        return {
          id: validatePhilosophyIdentity(item.id, 'retained removal id'),
          target: philosophyMarkdownPath(item.target, 'retained removal target'),
        };
      })
      .sort((a, b) => a.id.localeCompare(b.id, 'en'));
    const actual = removed
      .map(({ id, target }) => ({ id, target }))
      .sort((a, b) => a.id.localeCompare(b.id, 'en'));
    if (jsonText(requested) !== jsonText(actual))
      throw new Refused('retained removals must exactly match the prior removed IDs and targets');
  }
  validateDestinations([
    ...selections.map((item) => item.target),
    ...removed.map((item) => item.target),
  ]);
  return { changed, removed, added };
}

export function retainedPhilosophyOutputs(
  removed: LockedPhilosophyPack['selections'],
  accepted: ReturnType<typeof acceptedPhilosophyTargets>,
) {
  return removed.map(({ id, target }) => {
    const previous = accepted.get(id)!;
    const content = detachPhilosophySource(previous.text, previous.includeTarget);
    return { id, target, beforeHash: digest(previous.bytes), afterHash: digest(content), content };
  });
}

export interface SelectionReviewCandidate {
  id: string;
  target: string;
  beforeHash: string | null;
  content: string;
  template?: string;
  reason?: string;
}

export function reviewPhilosophySelections(
  options: PhilosophyPackPlanningOptions,
  frame: Record<string, unknown>,
  candidates: SelectionReviewCandidate[],
) {
  const proposals: PhilosophyReviewProposal[] = [];
  const acceptedReviewSources: string[] = [];
  for (const candidate of candidates) {
    if (!candidate.reason) continue;
    const { id, target, beforeHash, content, reason } = candidate;
    const afterHash = digest(content);
    const reviewSha256 = digest(
      jsonText({
        ...frame,
        schemaVersion: 1,
        id,
        target,
        beforeHash,
        afterHash,
        selection: { id, target, template: candidate.template ?? null },
      }),
    );
    const review = options.semanticReviews?.find(
      (item) =>
        item.id === id &&
        item.target === target &&
        item.sha256 === reviewSha256 &&
        typeof item.source === 'string' &&
        item.source.trim(),
    );
    if (review) acceptedReviewSources.push(review.source);
    else proposals.push({ id, target, beforeHash, afterHash, reviewSha256, content, reason });
  }
  return { proposals, acceptedReviewSources };
}
