import { fileBytes, digest, Refused } from '../filesystem/filesystem.service.js';
import { assertPhilosophyPathCase } from './philosophy-lock.service.js';
import {
  composePhilosophyDrafts,
  insertPhilosophySource,
  philosophyIncludeTarget,
} from './philosophy-composition.service.js';
import type { selectiveRequest } from './subject-pins.service.js';
import type { acceptedPhilosophyTargets } from './selection-migration.service.js';
import type { PhilosophyPackInspection } from './philosophy-packs.types.js';
import type {
  PhilosophyPackPlanningOptions,
  PhilosophyPlanningContext,
} from './philosophy-planning.types.js';

export function composeSubjectSelections({
  root,
  inspection,
  cachePath,
  cacheFiles,
  documentSelections,
  selective,
  accepted,
  context,
  inputs,
}: {
  root: string;
  inspection: PhilosophyPackInspection;
  cachePath: string;
  cacheFiles: ReadonlyMap<string, Buffer>;
  documentSelections: PhilosophyPackPlanningOptions['selections'];
  selective: ReturnType<typeof selectiveRequest>;
  accepted: ReturnType<typeof acceptedPhilosophyTargets>;
  context: PhilosophyPlanningContext;
  inputs: Record<string, string | null>;
}) {
  const { configuration } = context;
  const before = new Map<string, string | null>();
  const oldEnvelopes = new Map<string, { start: number; end: number; sha256: string }>();
  const includeTargets = new Map<string, string>();
  const targetMap: Record<string, string> = {};
  const drafts = new Map<string, string>();
  for (const selection of documentSelections) {
    assertPhilosophyPathCase(root, selection.target);
    const document = inspection.manifest.documents.find((item) => item.id === selection.id)!;
    const includeTarget = philosophyIncludeTarget(
      selection.target,
      `${cachePath}/${document.path}`,
    );
    includeTargets.set(selection.id, includeTarget);
    targetMap[`${cachePath}/${document.path}`] = selection.target;
    const previousTarget = accepted.get(selection.id);
    const bytes = previousTarget?.bytes ?? fileBytes(root, selection.target);
    if (bytes && (!Buffer.from(bytes.toString('utf8')).equals(bytes) || bytes.length > 1024 * 1024))
      throw new Refused('philosophy target exceeds byte limit or is not valid UTF-8');
    const text = bytes?.toString('utf8') ?? null;
    before.set(selection.id, text);
    inputs[selection.target] = bytes ? digest(bytes) : null;
    if (previousTarget) {
      const envelope = previousTarget.envelope;
      oldEnvelopes.set(selection.id, envelope);
      drafts.set(
        selection.target,
        text!.slice(0, envelope.start) +
          `<!-- @include(${includeTarget}) -->` +
          text!.slice(envelope.end),
      );
    } else {
      if (typeof selection.template !== 'string')
        throw new Refused(
          `first philosophy adoption requires an explicit authored template: ${selection.target}`,
        );
      drafts.set(selection.target, insertPhilosophySource(selection.template, includeTarget));
    }
  }
  const staging = new Map<string, Buffer>(cacheFiles);
  for (const retained of selective?.retained ?? []) {
    const candidate = inspection.manifest.documents.find((d) => d.id === retained.id);
    if (!candidate || !cacheFiles.has(cachePath + '/' + candidate.path)) continue;
    targetMap[cachePath + '/' + candidate.path] = retained.target;
    staging.set(retained.target, accepted.get(retained.id)!.bytes);
  }
  const selectedMetadataFields = configuration.config.documentation?.metadata?.requiredFields;
  if (selectedMetadataFields !== undefined && !Array.isArray(selectedMetadataFields))
    throw new Refused('configured philosophy metadata fields must be a string array');
  const metadataFields = (selectedMetadataFields ?? []).map((value: unknown) => {
    if (typeof value !== 'string')
      throw new Refused('configured philosophy metadata fields must be strings');
    return value;
  });
  const defaultAudience = configuration.config.documentation?.defaultAudience ?? 'internal';
  if (typeof defaultAudience !== 'string')
    throw new Refused('configured philosophy audience must be text');
  const composition = drafts.size
    ? composePhilosophyDrafts(
        root,
        drafts,
        staging,
        targetMap,
        metadataFields,
        defaultAudience,
        context.projectedFiles,
      )
    : { outputs: new Map<string, string>(), inputs: {}, projectedHashes: {} };
  for (const [name, hash] of Object.entries(composition.inputs)) {
    if (name in inputs && inputs[name] !== hash)
      throw new Refused(`stale philosophy context input: ${name}`);
    inputs[name] = hash;
  }

  return { before, oldEnvelopes, includeTargets, composition };
}
