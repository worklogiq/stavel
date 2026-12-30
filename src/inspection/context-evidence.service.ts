import type { Distribution } from '../framework.types.js';
import { storyRetirement } from '../configuration/context-policy.service.js';
import { assetDelivery } from '../distribution/asset-delivery.service.js';
import { activationGate } from '../configuration/activation.service.js';
import path from 'node:path';
import {
  digest,
  fileBytes,
  fileHash,
  jsonText,
  relativeName,
  Refused,
} from '../filesystem/filesystem.service.js';
import { resolveArtifactObligations } from '../artifact/artifact-obligations.service.js';
import { projectAssociations } from '../issue-tracking/association-projection.service.js';
import { ownerReference } from '../work/references.service.js';
import { readExecutionPacket } from '../lifecycle/packet-reading.service.js';
import { diagnoseExecutionPacket } from '../lifecycle/packet-diagnostics.service.js';
import { resolvePhilosophies } from '../philosophies/concept-resolution.service.js';
import { contextDecisions } from '../configuration/context-decisions.service.js';
import type { RepositoryInspection } from './inspection.types.js';
import type { ContextStage, GateMode } from '../configuration/context-policy.service.js';
import type {
  ContextChange,
  ContextRow,
  EngineeringContext,
  EngineeringContextOptions,
} from './engineering-context.types.js';
import { plain } from '../work/work.schema.js';
import { passage } from '../philosophies/concept-sources.service.js';
import { resolveLintConfiguration } from '../lint/lint-configuration.service.js';
import { validateLintBaseline } from '../lint/lint-baseline.service.js';

type Issue = { code: string; reason: string; source: string; mandatory: boolean };
const sha = (v: unknown) => digest(jsonText(v));

export function collectContext(
  options: EngineeringContextOptions,
  inspection: RepositoryInspection,
  scope: string,
  changes: ContextChange | undefined,
  stage: ContextStage,
  distribution: Distribution,
  primary: boolean,
) {
  const { root, configuration, capabilities } = inspection;
  const { config } = configuration,
    policy = config.workflow?.context;

  const rows: ContextRow[] = [];
  const issues: Issue[] = [];
  const add = (kind: string, id: string, details: unknown) =>
    rows.push({ kind, id, scope, details });
  const issue = (code: string, reason: string, source = scope, mandatory = false) =>
    issues.push({ code, reason, source, mandatory });
  let activated = false;
  try {
    const active = activationGate(root, scope, options.sourceRoot);
    if (active) {
      activated = true;
      add('policy', 'activation', active.receipt);
    }
  } catch (error) {
    activated = true;
    issue('activation', (error as Error).message, scope, true);
  }
  const checksOnly = !activated && policy?.use === 'checks-only';
  if (configuration.kind !== 'absent') {
    const retirement = storyRetirement(config.workflow?.stories);
    if (retirement) {
      add('policy', 'work.story-retirement', retirement);
      if (retirement.requiresAmendment && stage === 'plan')
        issue(
          'story-policy',
          'Review and amend the retired always story preference before planning',
          scope,
          true,
        );
    }
    // Delivery policy describes the proposed footprint. It does not establish installed bytes.
    const { catalog } = distribution;
    const inherited: string[] = [],
      seed: string[] = [],
      managed: string[] = [];
    for (const asset of catalog.assets) {
      if (asset.role !== 'template' && asset.role !== 'repository-template') continue;
      const delivery = assetDelivery(catalog, asset, 'repository', config);
      if (!delivery) inherited.push(asset.source);
      else if (delivery.ownership === 'seed') seed.push(asset.source);
      else managed.push(asset.source);
    }
    add('policy', 'template-delivery', {
      baseline: configuration.baseline,
      inherited,
      seed,
      managed,
    });
  }
  const common = { root, sourceRoot: options.sourceRoot, scope };
  const intent = primary ? { intent: options.intent, intentRef: options.intentRef } : {};
  const guidanceRequest = { ...common, ...intent, stage };
  const guidance = resolvePhilosophies(guidanceRequest);
  const subjects = [...guidance.subjects];
  let cursor = guidance.nextCursor;
  while (cursor) {
    const page = resolvePhilosophies({ ...guidanceRequest, at: guidance.inputsDigest, cursor });
    subjects.push(...page.subjects);
    cursor = page.nextCursor;
  }
  const enforcing = activated || config.philosophies?.concepts?.mode === 'enforce';
  const mode: GateMode = enforcing
    ? 'enforce'
    : (policy?.mode ?? (checksOnly || configuration.kind === 'absent' ? 'off' : 'warn'));
  const { governing } = guidance;
  for (const segment of governing.lineage) delete segment.text;
  for (const s of subjects) add('subject', s.id, s);
  for (const finding of guidance.alignmentFindings) add('alignment', finding.subject, finding);
  for (const reason of guidance.diagnostics)
    if (!reason.startsWith('Deprecated concept ')) issue('philosophy', reason);
  const decisions = contextDecisions(
    inspection,
    scope,
    guidance.surfaces,
    distribution.root,
    checksOnly,
    options.track,
  );
  for (const q of decisions.questions) add('question', q.id, q);
  for (const id of decisions.unresolved)
    issue('decision', 'Required answer invalid, unsupported or missing: ' + id);
  for (const id of decisions.unknown)
    issue('decision-unknown', 'Unknown applicability or support: ' + id);
  const { report: associations, native, context } = projectAssociations(common);
  const workState = context.work.disabled ? 'disabled' : native.state;
  const work =
    workState === 'disabled'
      ? []
      : native.items.map(({ item, capabilityId: owner }) => ({
          id: item.id,
          owner,
          status: item.status,
          phase: item.phase,
          implementationStatus: item.implementationStatus,
        }));
  for (const item of work) add('work', item.owner + ':' + item.id, item);
  const requiredNative =
    !context.work.disabled &&
    (workState === 'invalid' ||
      workState === 'migration-needed' ||
      (workState === 'missing' &&
        (config.workflow?.associations?.enabled === true ||
          (plain(config.workflow?.work) && config.workflow.work.participation === 'required'))));
  if (requiredNative) issue('work', 'Work inventory ' + workState, scope, true);
  const partial = associations.coverage === 'partial' || associations.coverage === 'unavailable';
  const associationNeeded = !!(
    work.length ||
    config.workflow?.associations?.enabled ||
    associations.receipts.length ||
    requiredNative
  );
  if (
    (partial && associationNeeded) ||
    (!context.work.disabled &&
      config.workflow?.associations?.enabled === false &&
      associations.receipts.some((r) => r.state !== 'complete'))
  )
    issue(
      'associations',
      'Local association coverage ' + associations.coverage,
      scope,
      stage === 'close',
    );
  for (const row of associations.items ?? []) add('association', row.key, row);
  for (const row of associations.historical) add('association-history', row.key, row);
  for (const row of associations.receipts) add('receipt', row.path, row);
  const packets = new Set<string>();
  const historical = new Set<string>();
  if (options.packetManifest) packets.add(relativeName(options.packetManifest));
  for (const { item, sourceFile } of native.items) {
    const linked = ['completed', 'cancelled'].includes(item.status) ? historical : packets;
    if (typeof item.packetFile === 'string') linked.add(relativeName(item.packetFile));
    else if (typeof item.tracker === 'string') {
      const tracker = ownerReference(root, sourceFile, item.tracker);
      const candidate = path.posix.join(path.posix.dirname(tracker), 'packet.manifest.json');
      if (fileHash(root, candidate)) linked.add(candidate);
    }
  }
  // An explicit selection or any live consumer still needs strict verification.
  for (const name of historical) {
    if (packets.has(name)) continue;
    const result = diagnoseExecutionPacket(root, name);
    add('packet-history', name, {
      revision: result.inventory,
      failures: result.failures,
      id: result.packetId,
    });
  }
  let planning: EngineeringContext['planning'] = packets.size ? 'observed' : 'absent';
  for (const name of packets) {
    try {
      const packet = readExecutionPacket(root, name);
      const { manifest, inputs, states, designReview } = packet;
      if (designReview.disposition === 'blocked')
        issue('design-review', 'Unverified design review', name, true);
      if (!manifest.plan) planning = 'unavailable';
      const failed = states.filter((s) => s.checks.some((c) => c.required && c.state !== 'passed'));
      if ((stage === 'close' || stage === 'review') && (!packet.closed || failed.length))
        issue('verification', 'Incomplete execution or required verification', name);
      add('packet', name, {
        revision: sha(inputs),
        id: manifest.id,
        plan: manifest.plan,
        planDigest: manifest.plan && inputs[manifest.plan],
        designs: manifest.designs,
        review: manifest.review,
        disposition: designReview.disposition,
        ready: packet.ready,
        closed: packet.closed,
      });
      for (const slice of states)
        add('slice', manifest.id + ':' + slice.sliceId, {
          status: slice.status,
          checks: slice.checks.map((c) => ({ id: c.id, state: c.state, required: c.required })),
          review: slice.review?.state,
          evidence: Object.entries(slice.sourceHashes ?? {}),
          revision: sha(slice),
        });
    } catch (error) {
      if (!(error instanceof Refused)) throw error;
      planning = 'unavailable';
      issue('packet', 'Packet or pinned evidence unavailable', name, true);
      const result = diagnoseExecutionPacket(root, name);
      add('packet', name, { revision: result.inventory, failures: result.failures });
    }
  }
  if (['execute', 'review', 'close'].includes(stage) && planning !== 'observed')
    issue('planning', 'Current sufficient plan unavailable');
  const owners: string[] = [],
    roles: Record<string, string> = {};
  const signals = guidance.surfaces
    .filter((s) => s.origin === 'observed' || s.origin === 'configured')
    .map((s) => s.surface);
  const obligations =
    checksOnly && !guidance.intent && !configuration.owners.length
      ? undefined
      : resolveArtifactObligations({
          root,
          sourceRoot: options.sourceRoot,
          resolution: configuration,
          ...(guidance.intent && configuration.owners.length
            ? { intentRef: guidance.intent.source }
            : {}),
          changedPaths: changes?.paths,
          surfaces: [...new Set(signals)],
          proposedSurfaces:
            guidance.intent && !configuration.owners.length
              ? guidance.intent.proposedSurfaces
              : undefined,
        });
  const engineering =
    !checksOnly && (configuration.kind !== 'absent' || !!guidance.intent || !!changes);
  for (const finding of obligations?.findings ?? []) if (engineering) issue('owner', finding);
  for (const finding of capabilities.findings)
    if (engineering && !context.work.disabled) issue('owner', finding);
  for (const owner of obligations?.owners ?? []) {
    owners.push(owner.id);
    const binding = capabilities.owners.find((o) => o.id === owner.id);
    add('owner', owner.id, {
      revision: binding?.revision,
      source: binding?.source,
      authority: binding?.role,
      surfaces: owner.surfaces,
      work: binding?.work,
      deliveries: binding?.deliveries,
    });
    for (const finding of binding?.findings ?? []) issue('owner', finding, owner.id);
    for (const row of owner.roles) {
      const { role, observation, applicability, freshness } = row;
      const locator = observation.binding;
      let contentHash: string | undefined;
      if (
        locator &&
        !locator.authority &&
        observation.sha256 &&
        observation.location !== 'missing'
      ) {
        try {
          contentHash = passage(root, locator.ref, observation.sha256).contentHash;
        } catch {
          if (applicability === 'triggered') issue('role', 'Unavailable section ' + role, owner.id);
        }
      }
      const state =
        freshness === 'stale'
          ? 'stale'
          : applicability === 'conflicting'
            ? 'conflicting'
            : observation.location;
      roles[owner.id + ':' + role] = state;
      add('role', owner.id + ':' + role, { ...row, state, contentHash });
      if (
        row.findings.length &&
        applicability !== 'inapplicable' &&
        (applicability !== 'unresolved' || binding?.declaration?.maturity === 'active')
      ) {
        issue(
          'role',
          role + ' ' + (state === 'missing' || state === 'stale' ? state : row.findings.join(', ')),
          owner.id,
        );
      }
    }
  }
  try {
    const lint = resolveLintConfiguration(common);
    if (lint.baseline) {
      const bytes = fileBytes(root, lint.baseline);
      if (!bytes) throw new Refused('Missing reviewed debt baseline');
      const baseline = validateLintBaseline(
        JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, '')),
        lint.baseline,
        lint.policyHash,
        lint.ruleVersions,
      );
      add('debt', lint.baseline, {
        revision: digest(bytes),
        entries: baseline.entries.length,
        policyHash: baseline.policyHash,
        observation: 'historical',
      });
      for (const entry of baseline.entries)
        add('debt-entry', entry.ruleId, {
          path: entry.path,
          metric: entry.metric,
          count: entry.count,
        });
    }
  } catch (error) {
    if (!(error instanceof Refused || error instanceof SyntaxError)) throw error;
    issue('checks', 'Selected verifier or reviewed debt baseline unavailable', scope, true);
  }
  for (const [id, rule] of Object.entries(config.rules ?? {})) {
    const disabled = rule === false || (plain(rule) && rule.enabled === false);
    add('rule', id, {
      selection: disabled ? 'disabled' : 'active',
      origin: configuration.provenance['rules.' + id],
      observation: disabled ? 'skipped' : 'not-run',
      revision: sha(rule),
      debt: plain(rule) && !!(rule.baseline || rule.ratchet),
    });
  }
  const identity = {
    configuration,
    capabilities,
    files: inspection.files,
    manifest: inspection.manifest,
    branch: inspection.defaultBranch,
    instructions: inspection.instructionFiles,
    history: inspection.gitHistory?.head,
    scope,
    stage,
    inventory: associations.digest,
    work: native.sources,
    philosophies: guidance.inputsDigest,
    obligations: obligations?.digest,
    decisions,
    rows,
    issues,
  };
  const inputsDigest = sha(identity);
  return {
    rows,
    owners,
    roles,
    issues,
    inputsDigest,
    governing,
    mode,
    guidance,
    subjects,
    scope,
    work,
    workState,
    associations,
    partial: partial && associationNeeded,
    requiredNative,
    planning,
    decisions,
    checksOnly,
  };
}
