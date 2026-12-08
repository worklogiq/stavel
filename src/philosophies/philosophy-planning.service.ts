import { headings } from '@worklogiq/mdcomposer';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { assertPhilosophySelectionPolicy } from '../configuration/philosophy-selection.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import type { MutationChange } from '../effects/effects.types.js';
import { sourceInventory } from '../effects/source-inventory.service.js';
import {
  digest,
  fileBytes,
  fileHash,
  jsonText,
  Refused,
  targetRoot,
  validateDestinations,
} from '../filesystem/filesystem.service.js';
import {
  philosophyMarkdownPath,
  validatePhilosophyIdentity,
} from './manifest-validation.service.js';
import {
  composePhilosophyDrafts,
  insertPhilosophySource,
  philosophyEnvelope,
  philosophyIncludeTarget,
} from './philosophy-composition.service.js';
import {
  comparePhilosophyVersions,
  assertPhilosophyPathCase,
  philosophyCacheRoot,
  philosophyLockPath,
  readPhilosophyLock,
} from './philosophy-lock.service.js';
import { readAcceptedPhilosophyCache } from './philosophy-cache.service.js';
import {
  capturePhilosophyInstallation,
  projectPhilosophyInstallation,
  type PhilosophyInstallation,
} from './philosophy-installation.service.js';
import {
  capturePhilosophySource,
  readPhilosophySourceManifest,
} from './philosophy-source.service.js';
import {
  acceptedPhilosophyTargets,
  selectedPhilosophyMigration,
  retainedPhilosophyOutputs,
  reviewPhilosophySelections,
  type SelectionReviewCandidate,
} from './selection-migration.service.js';
import type {
  LockedPhilosophyPack,
  PhilosophyPackPlanningOptions,
  PhilosophyPackPlanningResult,
  PhilosophyPlanningContext,
} from './philosophy-planning.types.js';

function hasExceptions(text: string, envelope: { start: number; end: number }): boolean {
  const outside = text.slice(0, envelope.start) + text.slice(envelope.end);
  const entries = headings(outside);
  const exceptionSections = entries.filter((entry) =>
    /^scoped-exceptions(?:-\d+)?$/.test(entry.slug),
  );
  if (exceptionSections.length !== 1) return Boolean(outside.trim());
  const section = exceptionSections[0];
  const next = entries.find((entry) => entry.start > section.start && entry.depth <= section.depth);
  return Boolean(outside.slice(section.end, next?.start).trim());
}

function versionPreconditions(
  options: PhilosophyPackPlanningOptions,
  previous: LockedPhilosophyPack | undefined,
  version: string,
  manifestHash: string,
  contentHashes: Record<string, string>,
  selectionChanged: boolean,
): void {
  if (options.mode === 'update' && !previous)
    throw new Refused('philosophy update requires an adopted pack');
  if (!previous) return;
  if (previous.source.repository !== options.source.repository)
    throw new Refused('changing philosophy repository requires an explicit source migration');
  const comparison = comparePhilosophyVersions(version, previous.version);
  const changed =
    previous.manifestSha256 !== manifestHash ||
    Object.entries(previous.contentHashes).some(
      ([name, hash]) => name in contentHashes && contentHashes[name] !== hash,
    );
  if (version === previous.version && changed)
    throw new Refused('immutable philosophy version changed content; select a new version');
  if (
    version === previous.version &&
    selectionChanged &&
    options.source.revision !== previous.source.revision
  )
    throw new Refused('same-version selection changes require the prior immutable revision');
  if (
    options.mode === 'adopt' &&
    (version !== previous.version || previous.source.revision !== options.source.revision)
  )
    throw new Refused('pack is already adopted; use an explicit update');
  if (comparison < 0 && options.allowDowngrade !== true)
    throw new Refused('philosophy downgrade requires explicit allowDowngrade selection');
}

export function planPhilosophyPack(
  options: PhilosophyPackPlanningOptions,
): PhilosophyPackPlanningResult {
  const root = targetRoot(options.root);
  const distribution = locateDistribution();
  return preparePhilosophyPack(
    options,
    {
      configuration: resolveRepositoryConfiguration({
        root,
        packagedBaseline: distribution.config,
      }),
    },
    capturePhilosophyInstallation(root, distribution.root),
  );
}

/** Internal compound planning seam; it never applies pending repository files. */
export function preparePhilosophyPackInContext(
  options: PhilosophyPackPlanningOptions,
  context: PhilosophyPlanningContext,
): PhilosophyPackPlanningResult {
  return preparePhilosophyPack(options, context);
}

function preparePhilosophyPack(
  options: PhilosophyPackPlanningOptions,
  context: PhilosophyPlanningContext,
  installation?: PhilosophyInstallation,
): PhilosophyPackPlanningResult {
  if (!['adopt', 'update'].includes(options.mode))
    throw new Refused('invalid philosophy planning mode');
  if (!options.alignment?.confirmed || !options.alignment.instruction.trim())
    throw new Refused('philosophy planning requires actual alignment');
  const root = targetRoot(options.root);
  const { configuration } = context;
  if (targetRoot(configuration.root) !== root)
    throw new Refused('philosophy configuration belongs to another target');
  for (const [name, hash] of Object.entries(configuration.inputs))
    if (fileHash(root, name) !== hash)
      throw new Refused(`stale philosophy configuration input: ${name}`);
  if (
    !Array.isArray(options.selections) ||
    (!options.selections.length && options.mode !== 'update') ||
    options.selections.length > 256
  )
    throw new Refused('philosophy planning requires bounded explicit selections');
  const selections = options.selections
    .map((selection) => ({
      ...selection,
      id: validatePhilosophyIdentity(selection.id, 'selection id'),
      target: philosophyMarkdownPath(selection.target, 'selection target'),
    }))
    .sort((left, right) => left.id.localeCompare(right.id, 'en'));
  if (new Set(selections.map((selection) => selection.id)).size !== selections.length)
    throw new Refused('duplicate philosophy planning selection');
  if (
    selections.some((selection) =>
      selection.target.toLowerCase().startsWith(`${philosophyCacheRoot}/`),
    )
  )
    throw new Refused('canonical philosophy targets must be outside the source cache');
  validateDestinations(selections.map((selection) => selection.target));
  const lockHash = fileHash(root, philosophyLockPath);
  const lock = readPhilosophyLock(root);
  const sourceManifest = readPhilosophySourceManifest(options.packRoot);
  const previous = lock.packs.find((pack) => pack.id === sourceManifest.manifest.id);
  if (options.mode === 'update' && !previous)
    throw new Refused('philosophy update requires an adopted pack');
  const oldCache = previous ? readAcceptedPhilosophyCache(root, previous) : undefined;
  const accepted = acceptedPhilosophyTargets(root, previous, oldCache?.manifest);
  const migration = selectedPhilosophyMigration({ ...options, selections }, previous);
  const retirements = retainedPhilosophyOutputs(migration.removed, accepted);
  const captured = capturePhilosophySource(
    options.packRoot,
    options.source,
    selections.length
      ? selections.map((selection) => selection.id)
      : sourceManifest.manifest.documents.map((document) => document.id),
  );
  const { inspection, files, source } = captured;
  if (inspection.manifestSha256 !== sourceManifest.sha256)
    throw new Refused('philosophy source manifest changed during selection planning');
  assertPhilosophySelectionPolicy(
    configuration.config.philosophies,
    inspection.manifest.id,
    options,
  );
  versionPreconditions(
    options,
    previous,
    inspection.manifest.version,
    inspection.manifestSha256,
    inspection.contentHashes,
    migration.changed,
  );
  validateDestinations([
    ...lock.packs
      .filter((pack) => pack !== previous)
      .flatMap((pack) => pack.selections.map((selection) => selection.target)),
    ...selections.map((selection) => selection.target),
    ...migration.removed.map((selection) => selection.target),
  ]);
  const cachePath = `${philosophyCacheRoot}/${inspection.manifest.id}/${inspection.manifestSha256}`;
  const cacheFiles = new Map(
    selections.length
      ? [...files].map(([name, bytes]) => [`${cachePath}/${name}`, bytes] as const)
      : [],
  );
  const inputs: Record<string, string | null> = {
    ...configuration.inputs,
    ...installation?.inputs,
    ...oldCache?.inputs,
    ...Object.fromEntries(
      [...accepted.values()].map((item) => [item.selection.target, digest(item.bytes)]),
    ),
    [philosophyLockPath]: lockHash,
  };
  const changes: MutationChange[] = retirements.map((item) => ({
    path: item.target,
    content: item.content,
    reason: 'retain complete philosophy as an ordinary local document',
  }));
  for (const [name, bytes] of cacheFiles) {
    assertPhilosophyPathCase(root, name);
    const existing = fileBytes(root, name);
    if (existing && !existing.equals(bytes))
      throw new Refused(`immutable philosophy cache conflict: ${name}`);
    inputs[name] = existing ? digest(existing) : null;
    changes.push({
      path: name,
      content: bytes,
      reason: 'retain verified immutable philosophy source bytes',
    });
  }
  const before = new Map<string, string | null>();
  const oldEnvelopes = new Map<string, { start: number; end: number; sha256: string }>();
  const includeTargets = new Map<string, string>();
  const targetMap: Record<string, string> = {};
  const drafts = new Map<string, string>();
  for (const selection of selections) {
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
        cacheFiles,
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
  const lockedSelections: LockedPhilosophyPack['selections'] = [];
  const reviewCandidates: SelectionReviewCandidate[] = retirements.map((item) => ({
    ...item,
    reason: 'selection-removal-retains-local-policy',
  }));
  for (const selection of selections) {
    const content = composition.outputs.get(selection.target)!;
    if (Buffer.byteLength(content, 'utf8') > 1024 * 1024)
      throw new Refused(`composed philosophy target exceeds byte limit: ${selection.target}`);
    const envelope = philosophyEnvelope(content, includeTargets.get(selection.id)!);
    const oldText = before.get(selection.id)!;
    const oldEnvelope = oldEnvelopes.get(selection.id);
    if (
      oldText !== null &&
      oldEnvelope &&
      (oldText.slice(0, oldEnvelope.start) !== content.slice(0, envelope.start) ||
        oldText.slice(oldEnvelope.end) !== content.slice(envelope.end))
    )
      throw new Refused(`composition changed authored philosophy bytes: ${selection.target}`);
    let reason: string | undefined;
    if (oldText !== null && !oldEnvelope) reason = 'existing-unmanaged-policy';
    else if (oldText !== null && migration.changed) reason = 'selection-mapping-change';
    else if (
      oldText !== null &&
      oldEnvelope &&
      previous?.manifestSha256 !== inspection.manifestSha256 &&
      hasExceptions(oldText, oldEnvelope)
    )
      reason = 'inherited-update-with-local-exceptions';
    reviewCandidates.push({
      id: selection.id,
      target: selection.target,
      beforeHash: inputs[selection.target],
      content,
      reason,
      template: selection.template,
    });
    lockedSelections.push({
      id: selection.id,
      target: selection.target,
      managedSha256: envelope.sha256,
    });
    changes.push({
      path: selection.target,
      content,
      reason: 'compose selected philosophy while preserving authored content',
    });
  }
  const installationProjection =
    installation &&
    projectPhilosophyInstallation(installation, [
      ...selections.map((selection) => selection.target),
      ...[...accepted.values()].map((item) => item.selection.target),
      ...Object.keys(oldCache?.inputs ?? {}),
      ...cacheFiles.keys(),
      philosophyLockPath,
    ]);
  const { proposals, acceptedReviewSources } = reviewPhilosophySelections(
    options,
    {
      source,
      manifestSha256: inspection.manifestSha256,
      contentHashes: inspection.contentHashes,
      previousPack: previous ?? null,
      selectionMigration: options.selectionMigration ?? null,
      previousMappings: previous?.selections.map(({ id, target }) => ({ id, target })) ?? [],
      nextMappings: selections.map(({ id, target }) => ({ id, target })),
      retirements: retirements.map(({ id, target, beforeHash, afterHash }) => ({
        id,
        target,
        beforeHash,
        afterHash,
      })),
      configurationInputs: configuration.inputs,
      effectiveConfiguration: {
        config: configuration.config,
        baseline: configuration.baseline,
        decisions: configuration.decisions,
        owners: configuration.owners,
        definitions: configuration.definitions,
        provenance: configuration.provenance,
        layout: configuration.layout,
      },
      projectedContextHashes: composition.projectedHashes,
      installationTransition: installationProjection?.proof ?? null,
    },
    reviewCandidates,
  );
  if (proposals.length) return { state: 'review-required', proposals };
  changes.push(...(installationProjection?.changes ?? []));
  const updatedPack: LockedPhilosophyPack = {
    id: inspection.manifest.id,
    version: inspection.manifest.version,
    source,
    manifestSha256: inspection.manifestSha256,
    cachePath,
    contentHashes: inspection.contentHashes,
    selections: lockedSelections,
  };
  const packs = [
    ...lock.packs.filter((pack) => pack !== previous),
    ...(lockedSelections.length ? [updatedPack] : []),
  ].sort((a, b) => a.id.localeCompare(b.id, 'en'));
  const updatedLock = jsonText({ schemaVersion: 1, packs });
  if (packs.length > 256 || Buffer.byteLength(updatedLock, 'utf8') > 1024 * 1024)
    throw new Refused('updated philosophy lock exceeds its pack/byte limit');
  changes.push({
    path: philosophyLockPath,
    content: updatedLock,
    reason: 'pin accepted philosophy source, target mapping and managed identities',
  });
  const cacheRoots = [
    ...new Set([
      ...(selections.length ? [cachePath] : []),
      ...(previous ? [previous.cachePath] : []),
    ]),
  ];
  const plan = mutationPlan({
    root,
    profileVersion: `${configuration.baseline.id}@${configuration.baseline.version}`,
    alignment: options.alignment,
    changes,
    inputs,
    sourceInventories: cacheRoots.map((cache) => ({
      roots: [cache],
      files: sourceInventory(root, [cache]),
    })),
    kind: acceptedReviewSources.length ? 'agent-assisted' : 'deterministic',
    source: acceptedReviewSources.length
      ? acceptedReviewSources.join('; ')
      : options.alignment.instruction,
  });
  return { state: 'preview', plan };
}
