import crypto from 'node:crypto';
import path from 'node:path';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import type { ConfigurationOwner } from '../configuration/configuration.types.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { mutationPlan } from '../effects/effects.service.js';
import {
  Refused,
  canonicalPath,
  contained,
  digest,
  jsonText,
  fileBytes,
  fileHash,
  posix,
  relativeName,
  targetRoot,
  walkFiles,
} from '../filesystem/filesystem.service.js';
import { documentFilename, identifier } from '../naming/naming.service.js';
import { composeWorkCreate } from '../work/composition.service.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import { readWork } from '../work/reader.service.js';
import type { WorkItem } from '../work/work.types.js';
import type {
  CaptureIdentity,
  IdeaCaptureOptions,
  IdeaCaptureResult,
  IdeaPayload,
  IdeaQuestion,
} from './idea.types.js';
import { existingRequest } from './idempotency.service.js';
import { fingerprint, fold, inferredTitle, optionalText, slug } from './identity.service.js';
import { validateReport } from '../work/defect.service.js';
import { policy } from './policy.service.js';
import { render } from './rendering.service.js';

/**
 * Plan one literal capture and validated work registration.
 * The capture request itself supplies the narrow write authority.
 */
export function planIdeaCapture(options: IdeaCaptureOptions): IdeaCaptureResult {
  return planNativeCapture(options);
}

/** Only used by the checked issue importer. A move or classification change cannot mint a second work ID. */
export function planImportedCapture(
  options: IdeaCaptureOptions,
  identity: string,
): IdeaCaptureResult {
  if (!/^[a-f0-9]{64}$/.test(identity) || options.requestId !== 'import-' + identity)
    throw new Refused('invalid import request identity');
  return planNativeCapture(options, 'import-' + identity);
}
function planNativeCapture(options: IdeaCaptureOptions, importStem?: string): IdeaCaptureResult {
  const root = targetRoot(options.root),
    base = { root, questions: [] as IdeaQuestion[] };
  const distribution = locateDistribution(options.sourceRoot);
  const resolution =
    options.resolution ??
    resolveRepositoryConfiguration({
      root,
      packagedBaseline: distribution.config,
      packagedDefinitions: packagedConfigurationDefinitions(distribution),
    });
  if (resolution.root !== root)
    throw new Refused('idea configuration belongs to a different repository');
  if (
    resolution.kind === 'absent' ||
    (!fileBytes(root, '.stavel-config/stavel.config.json') &&
      !fileBytes(root, 'stavel.config.json'))
  )
    return {
      ...base,
      state: 'setup-needed',
      reason:
        'Adopt the repository configuration before capture; IDEA does not bootstrap a target.',
    };
  for (const [name, hash] of Object.entries(resolution.inputs))
    if (fileHash(root, name) !== hash)
      throw new Refused(`idea configuration changed since resolution: ${name}`);
  const kind = options.captureKind ?? 'idea';
  if (kind !== 'idea' && kind !== 'task' && kind !== 'defect')
    throw new Refused('unknown capture kind');
  if (kind === 'defect') validateReport(options.text, options.source, options.defect);
  if (
    kind === 'task' &&
    (!optionalText(options.outcome, 'task outcome') ||
      !Array.isArray(options.acceptance) ||
      !options.acceptance.length ||
      options.acceptance.some((value) => !optionalText(value, 'task acceptance')))
  )
    throw new Refused('TASK requires an outcome and nonempty acceptance criteria');
  const config = resolution.config,
    selectedPolicy = policy(config, kind);
  const work = workOptionsForConfiguration(root, config),
    report = readWork(work);
  const native = work.backend === 'markdown';
  if (report.state === 'missing' || report.state === 'migration-needed')
    return { ...base, state: 'setup-needed', reason: report.issues.join('; ') };
  if (report.state === 'invalid')
    throw new Refused(`cannot capture into invalid work records: ${report.issues.join('; ')}`);
  if (fileBytes(root, '.stavel/runtime/writer.lock'))
    throw new Refused(
      'idea capture has an active or uncertain writer; finish explicit journal recovery before retrying',
    );
  if (options.text === undefined || (typeof options.text === 'string' && !options.text.trim()))
    return {
      ...base,
      state: 'input-required',
      questions: [{ id: 'text', prompt: 'What original idea should be captured?' }],
    };
  if (typeof options.text !== 'string' || options.text.includes('\0'))
    throw new Refused('idea text must be text without NUL bytes');
  const originalText = options.text;
  const title = optionalText(options.title, 'idea title') ?? inferredTitle(originalText);
  if (/[\r\n]/.test(title)) throw new Refused('idea title must be a single line');
  const source = optionalText(options.source, 'capture source') ?? `api:explicit-${kind}-capture`;
  const requestId = optionalText(options.requestId, 'capture request ID');
  if (requestId && (requestId.length > 256 || /[\r\n]/.test(requestId)))
    throw new Refused('capture request ID must be a single line of at most 256 characters');
  optionalText(options.capabilityId, 'capability ID');
  optionalText(options.ownerId, 'owner ID');
  const intent = fingerprint(originalText, title, source);
  if (requestId) {
    const existing = existingRequest(root, report, requestId, originalText, title, source, options);
    if (existing) return existing;
  }
  const configured = resolution.owners;
  const owners: ConfigurationOwner[] = [...configured];
  for (const cap of report.capabilities)
    if (!owners.some((owner) => owner.id === cap.record.capabilityId))
      owners.push({
        id: cap.record.capabilityId,
        role: 'capability',
        path: path.posix.dirname(cap.sourceFile),
      });
  const ownerMap = new Map(owners.map((owner) => [owner.id, owner]));
  const capabilities = native ? owners : owners.filter((owner) => owner.role === 'capability');
  let selectedOwner: ConfigurationOwner | undefined;
  if (options.ownerId) selectedOwner = ownerMap.get(options.ownerId);
  else if (options.capabilityId)
    selectedOwner = capabilities.find((owner) => owner.id === options.capabilityId);
  else if (options.contextPath) {
    let context = options.contextPath;
    if (path.isAbsolute(context) || path.win32.isAbsolute(context))
      context = posix(path.relative(root, canonicalPath(context)));
    if (context === '') context = '.';
    if (context !== '.') relativeName(context);
    const matches =
      context === '.'
        ? []
        : owners
            .filter(
              (owner) =>
                (native || ['feature', 'capability'].includes(owner.role)) &&
                (context === owner.path || context.startsWith(`${owner.path}/`)),
            )
            .sort((a, b) => b.path.length - a.path.length);
    if (
      matches.length &&
      (matches.length === 1 || matches[0].path.length !== matches[1].path.length)
    )
      selectedOwner = matches[0];
  }
  if (!selectedOwner && !options.ownerId && !options.capabilityId && capabilities.length === 1)
    selectedOwner = capabilities[0];
  if (!selectedOwner || (!native && !['feature', 'capability'].includes(selectedOwner.role)))
    return {
      ...base,
      state: 'input-required',
      questions: [
        {
          id: options.ownerId ? 'owner' : 'capability',
          prompt: native
            ? 'Select the actual configured owner for this work.'
            : 'Select an existing configured feature/capability owner for this idea.',
          options: (options.ownerId
            ? owners.filter((owner) => native || ['feature', 'capability'].includes(owner.role))
            : capabilities
          ).map((owner) => ({ id: owner.id, path: owner.path })),
        },
      ],
    };
  let capability: ConfigurationOwner | undefined = selectedOwner;
  const seen = new Set<string>();
  while (!native && capability && capability.role !== 'capability') {
    if (seen.has(capability.id)) throw new Refused('cyclic idea owner ancestry');
    seen.add(capability.id);
    capability = capability.parent ? ownerMap.get(capability.parent) : undefined;
  }
  if (!capability || (options.capabilityId && options.capabilityId !== capability.id))
    return {
      ...base,
      state: 'input-required',
      questions: [
        {
          id: 'capability',
          prompt: 'Select a configured capability containing the chosen feature owner.',
          options: capabilities.map((owner) => ({ id: owner.id, path: owner.path })),
        },
      ],
    };
  const registered = report.capabilities.find(
    (entry) => entry.record.capabilityId === capability!.id,
  );
  const naming = config.documentation?.naming ?? distribution.config.documentation?.naming;
  if (!naming) throw new Refused('IDEA requires a selected documentation filename convention');
  const kinds = config.documentation?.kinds ?? distribution.config.documentation?.kinds;
  if (kinds && !kinds.includes('recon'))
    throw new Refused(
      'IDEA requires the existing recon document kind; explicitly align the local kind registry before capture',
    );
  const states = config.documentation?.states ?? distribution.config.documentation?.states;
  if (states !== undefined && (!Array.isArray(states) || !states.includes('draft')))
    throw new Refused(
      'IDEA requires draft document state; explicitly align the local metadata vocabulary before capture',
    );
  const audiences = config.documentation?.audiences ?? distribution.config.documentation?.audiences;
  if (audiences !== undefined && (!Array.isArray(audiences) || !audiences.includes('internal')))
    throw new Refused(
      'IDEA requires internal document audience; explicitly align the local metadata vocabulary before capture',
    );
  const selectedStatus = selectedPolicy.statusFiles[capability.id];
  if (registered && selectedStatus && selectedStatus !== registered.sourceFile)
    throw new Refused(
      'configured idea status route conflicts with the existing registry; capture never relocates work owners',
    );
  const capStem = identifier(
    slug(capability.id),
    naming.identifierCase === 'any'
      ? (naming.generatedIdentifierCase ?? 'kebab')
      : naming.identifierCase,
  );
  const statusFile =
    registered?.sourceFile ?? selectedStatus ?? `${capability.path}/${capStem}.status.json`;
  contained(root, statusFile);
  const captureDirectory =
    selectedPolicy.sharedRoot ?? `${selectedOwner.path}/${selectedPolicy.directory}`;
  contained(root, captureDirectory);
  const existingNames = new Set(
    walkFiles(root, selectedPolicy.sharedRoot ?? selectedOwner.path).map(fold),
  );
  const existingIds = new Set(report.items.map((entry) => fold(entry.item.id)));
  const suffix = requestId ? digest(requestId).slice(0, 32) : crypto.randomUUID().replace(/-/g, '');
  const budget =
    255 - Buffer.byteLength(documentFilename(kind + '--' + suffix + '-10000', 'recon', naming));
  if (budget < 1) throw new Refused('insufficient path budget for capture identity');
  const stem =
    importStem ??
    `${kind}-${slug(title).slice(0, Math.min(28, budget)).replace(/-+$/, '')}-${suffix}`;
  let id = stem,
    recordPath = `${captureDirectory}/${documentFilename(id, 'recon', naming)}`;
  for (
    let collision = 2;
    existingIds.has(fold(id)) ||
    existingNames.has(fold(recordPath)) ||
    fileHash(root, recordPath) !== null;
    collision++
  ) {
    if (importStem)
      throw new Refused('stable import identity already in use; compare existing work');
    if (collision > 10000) throw new Refused('could not allocate a collision-free idea identity');
    id = `${stem}-${collision}`;
    recordPath = `${captureDirectory}/${documentFilename(id, 'recon', naming)}`;
  }
  const now = options.now ?? new Date().toISOString();
  if (typeof now !== 'string' || !Number.isFinite(Date.parse(now)))
    throw new Refused('idea capture timestamp must be an ISO-compatible date');
  const capturedAt = new Date(now).toISOString();
  const maintainer =
    registered?.record.owner ??
    (resolution.decisions.find(
      (decision) =>
        decision.id === 'project.owner' &&
        decision.status === 'accepted' &&
        typeof decision.value === 'string',
    )?.value as string | undefined) ??
    'repository-maintainer';
  const payload: IdeaPayload = {
    schemaVersion: 1,
    id,
    title,
    originalText,
    source,
    capturedAt,
    capabilityId: capability.id,
    ownerId: selectedOwner.id,
    ...(requestId ? { requestId } : {}),
    ...(kind === 'defect'
      ? { details: options.defect }
      : kind === 'task'
        ? { outcome: options.outcome, acceptance: options.acceptance }
        : {}),
  };
  const capture: CaptureIdentity = {
    schemaVersion: 1,
    fingerprint: intent,
    payloadSha256: digest(jsonText(payload)),
    ownerId: selectedOwner.id,
    source,
    capturedAt,
    ...(requestId ? { requestId } : {}),
  };
  const recordReference = native
    ? path.posix.basename(recordPath)
    : path.posix.relative(path.posix.dirname(statusFile), recordPath);
  const item: WorkItem = {
    id,
    title,
    workType: kind,
    status: 'planned',
    phase: kind === 'task' ? 'planning' : 'exploration',
    mode: kind === 'defect' ? 'EXPLORE' : kind.toUpperCase(),
    implementationStatus: 'not-started',
    record: recordReference,
    ...(kind === 'defect'
      ? { details: options.defect }
      : kind === 'idea'
        ? { sourceIdea: recordReference }
        : { outcome: options.outcome, acceptance: options.acceptance }),
    nextAction:
      kind === 'defect'
        ? 'Triage the reported mismatch. Investigation is not yet authorized.'
        : kind === 'task'
          ? 'Review the outcome and acceptance, then select authorized execution.'
          : 'Explore this idea when selected; no design or implementation is approved by capture.',
    blockers: [],
    history: [],
    capture,
  };
  const rendered = render(payload, maintainer, recordPath, options, resolution);
  const composition = composeWorkCreate(
    { ...work, now: capturedAt },
    {
      capabilityId: capability.id,
      statusFile: path.posix.relative(path.posix.dirname(work.registryFile!), statusFile),
      title: registered?.record.title ?? capability.id,
      owner: maintainer,
      ...(native ? { recordFile: recordPath } : {}),
      item,
    },
    { [recordPath]: rendered.content },
  );
  // Validated legacy work routes may share the configuration directory, never its authority.
  const workDestinations = new Set(native ? [] : [work.registryFile, statusFile]);
  const configurationInputs = new Set(Object.keys(resolution.inputs).map(fold));
  for (const change of composition.changes) {
    const name = fold(change.path);
    if (
      name.startsWith('.git/') ||
      name === '.git' ||
      name.startsWith('.stavel/') ||
      (name.startsWith('.stavel-config/') && !workDestinations.has(change.path)) ||
      ['.stavel.json', 'stavel.config.json', 'agents.md', 'package.json'].includes(name) ||
      configurationInputs.has(name)
    )
      throw new Refused(
        `idea capture cannot overwrite repository/configuration authority: ${change.path}`,
      );
  }
  const inputs: Record<string, string | null> = {};
  for (const readSet of [composition.inputs, resolution.inputs, rendered.inputs])
    for (const [name, hash] of Object.entries(readSet)) {
      if (Object.hasOwn(inputs, name) && inputs[name] !== hash)
        throw new Refused(`idea input changed while composing capture: ${name}`);
      inputs[name] = hash;
    }
  const plan = mutationPlan({
    root,
    alignment: { confirmed: true, instruction: source },
    changes: composition.changes,
    inputs,
    sourceInventories: composition.sourceInventories,
    sourceReferences: composition.sourceReferences,
    version: distribution.version,
  });
  return {
    ...base,
    state: 'preview',
    id,
    recordPath,
    capabilityId: capability.id,
    ownerId: selectedOwner.id,
    plan,
  };
}
