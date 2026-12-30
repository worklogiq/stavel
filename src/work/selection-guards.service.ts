import { importedEffect } from '../issue-tracking/issue-import-lock.service.js';
import { guardClaimEffects } from './proof-guard.service.js';
import { isDeepStrictEqual } from 'node:util';
import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { Refused, fileBytes, relativeName } from '../filesystem/filesystem.service.js';
import { sourceInventory } from '../effects/source-inventory.service.js';
import { parseMarkdownWork } from './markdown-record.service.js';
import { workOptionsForConfiguration } from './configuration.service.js';
import { ownerReference } from './references.service.js';
import { parse, plain, registry } from './work.schema.js';

type Change = { path: string; from?: string; content?: string; encoding?: string };
type Claim = {
  item: Record<string, unknown>;
  statusFile: string;
  capabilityId: string;
  tracker?: string;
};

function manifestAt(name: string): string | undefined {
  const home = /^((?:.*\/)?execution\/[^/]+)\//i.exec(name)?.[1];
  return home && home + '/packet.manifest.json';
}

const key = (name: string) => name.normalize('NFC').toLowerCase();

function configuredWork(root: string) {
  if (
    !fileBytes(root, '.stavel-config/stavel.config.json') &&
    !fileBytes(root, 'stavel.config.json')
  )
    return {
      target: root,
      registryFile: 'docs/internal/work-index.json',
      backend: undefined,
      roots: undefined,
    };
  const distribution = locateDistribution();
  const { config } = resolveRepositoryConfiguration({
    root,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
  });
  return workOptionsForConfiguration(root, config);
}

export function guardAssociationInput(
  options: import('./work.types.js').WorkOptions,
  changes: Record<string, unknown>,
) {
  const root = options.target;
  if (Object.hasOwn(changes, 'legacyInterpretation'))
    throw new Refused('use reviewed legacy interpretation operation');
  const fields = [
    'associations',
    'associationReview',
    'externalIssues',
    'tombstones',
    ...(options.associationFields ?? []),
  ];
  if (
    fileBytes(root, '.stavel-config/stavel.config.json') ||
    fileBytes(root, 'stavel.config.json')
  ) {
    const dist = locateDistribution(options.sourceRoot);
    const { config } = resolveRepositoryConfiguration({
      root,
      scope: options.associationScope,
      packagedBaseline: dist.config,
      packagedDefinitions: packagedConfigurationDefinitions(dist),
    });
    fields.push(...(config.workflow?.associations?.legacyFields ?? []));
  }
  if (fields.some((field) => Object.hasOwn(changes, field)))
    throw new Refused('use reviewed work association operation');
}

function claims(root: string, registryFile: string): Claim[] {
  const options = configuredWork(root);
  if (options.backend === 'markdown') {
    const entries: Claim[] = [];
    for (const name of sourceInventory(root, options.roots!)) {
      const item = parseMarkdownWork(fileBytes(root, name)!.toString(), name)?.value;
      if (!item || !(item.packetFile || item.packetSelection || item.tracker)) continue;
      const history = item.history.filter(
        (h) => plain(h) && plain(h.changes) && h.changes.packetSelection !== undefined,
      );
      const last = history.at(-1);
      if (
        plain(last) &&
        plain(last.changes) &&
        !isDeepStrictEqual(last.changes.packetSelection, item.packetSelection)
      )
        throw new Refused('native packet selection conflicts with history');
      const tracker = item.packetFile
        ? parse(fileBytes(root, item.packetFile)!, item.packetFile).macro
        : item.tracker;
      if (typeof tracker !== 'string') throw new Refused('native selection tracker unavailable');
      entries.push({ statusFile: name, capabilityId: item.ownerId, item, tracker });
    }
    return entries;
  }
  const bytes = fileBytes(root, registryFile);
  if (!bytes) return [];
  const pointers = registry(parse(bytes, registryFile), registryFile);
  const result: Claim[] = [];
  for (const { id, statusFile: reference } of pointers.capabilities) {
    const statusFile = ownerReference(root, registryFile, reference);
    const source = fileBytes(root, statusFile);
    if (!source) throw new Refused('packet selection inventory unavailable: ' + statusFile);
    const cap = parse(source, statusFile);
    if (cap.capabilityId !== id || !Array.isArray(cap.items))
      throw new Refused('invalid packet selection owner: ' + statusFile);
    for (const item of cap.items) {
      if (!plain(item)) throw new Refused('invalid packet selection item: ' + statusFile);
      const tracker =
        typeof item.tracker === 'string'
          ? ownerReference(root, statusFile, item.tracker)
          : undefined;
      const entries = Array.isArray(item.history)
        ? item.history.filter(
            (event: unknown) =>
              plain(event) && plain(event.changes) && event.changes.packetSelection !== undefined,
          )
        : [];
      if (
        entries.length &&
        !isDeepStrictEqual(entries.at(-1).changes.packetSelection, item.packetSelection)
      )
        throw new Refused('packet selection receipt differs from recorded history');
      if (tracker || item.packetSelection)
        result.push({ item, statusFile, capabilityId: id, tracker });
    }
  }
  return result;
}

function held(item: Record<string, unknown>) {
  return (
    item.packetAuthorization !== undefined ||
    item.nextPacketAuthorization !== undefined ||
    (plain(item.executionAuthorization) && item.executionAuthorization.precursor !== undefined)
  );
}

function requireSelected(
  root: string,
  registryFile: string,
  owners: Claim[],
  name: string,
  changes: Map<string, Change>,
) {
  const bytes = fileBytes(root, name);
  const manifest = bytes ? parse(bytes, name) : undefined;
  const match = (p: unknown) => typeof p === 'string' && key(p) === key(name);
  const current = owners.filter((c) => c.tracker && match(manifestAt(c.tracker)));
  let selected = false;
  for (const c of owners) {
    const receipt = c.item.packetSelection;
    if (
      (plain(receipt) && match(receipt.predecessor)) ||
      (Array.isArray(c.item.history) &&
        c.item.history.some(
          (h) =>
            plain(h) &&
            plain(h.changes) &&
            plain(h.changes.packetSelection) &&
            match(h.changes.packetSelection.predecessor),
        ))
    )
      throw new Refused('superseded packet is read-only: ' + name);
    if (plain(receipt) && match(receipt.successor)) selected = true;
    if (
      current.includes(c) &&
      ((!receipt && held(c.item)) ||
        (plain(c.item.nextExecutionAuthorization) &&
          match(c.item.nextExecutionAuthorization.predecessor)) ||
        (plain(c.item.nextPacketAuthorization) &&
          (!plain(receipt) || c.item.nextPacketAuthorization.digest !== receipt.request)))
    )
      throw new Refused('packet held for checked successor selection: ' + name);
  }
  if (!selected && manifest?.selection === undefined && manifest?.predecessor === undefined) return;
  const binding = manifest?.selection;
  const owner = current[0];
  const receipt = owner?.item.packetSelection;
  if (
    !owner ||
    current.length !== 1 ||
    !plain(binding) ||
    !plain(receipt) ||
    registryFile !== binding.registryFile ||
    owner.capabilityId !== binding.capabilityId ||
    owner.statusFile !== binding.statusFile ||
    owner.item.id !== binding.itemId ||
    owner.tracker !== manifest?.macro ||
    receipt.successor !== name ||
    receipt.predecessor !== manifest?.predecessor ||
    !Array.isArray(owner.item.history) ||
    !owner.item.history.some(
      (event) =>
        plain(event) &&
        plain(event.changes) &&
        isDeepStrictEqual(event.changes.packetSelection, receipt),
    )
  )
    throw new Refused('unselected packet or conflicting selection evidence: ' + name);
  if (changes.has(key(name)))
    throw new Refused('cannot replace a selected packet manifest: ' + name);
}

function proposed(change: Change) {
  if (!change.content) return;
  const bytes = Buffer.from(change.content, change.encoding === 'base64' ? 'base64' : 'utf8');
  return parse(bytes, change.path);
}

function checkOwner(
  root: string,
  name: string,
  before: Record<string, unknown>[],
  after: Record<string, unknown>[],
  changes: Map<string, Change>,
  claimsToCheck: Set<string>,
) {
  for (const old of before) {
    const next = after.find((item) => old.id === item.id);
    if (
      old.packetSelection !== undefined &&
      !isDeepStrictEqual(old.packetAuthorization, next?.packetAuthorization)
    )
      throw new Refused('selected packet authorization cannot be rewritten');
    if (!isDeepStrictEqual(old.packetSelection, next?.packetSelection))
      throw new Refused('packet selection changes require checked successor selection');
    if (
      old.packetSelection !== undefined &&
      (!Array.isArray(old.history) ||
        !Array.isArray(next?.history) ||
        !isDeepStrictEqual(old.history, next.history.slice(0, old.history.length)))
    )
      throw new Refused('packet selection history cannot be rewritten');
    if (
      plain(old.nextPacketAuthorization) &&
      (!plain(next?.nextPacketAuthorization) ||
        (plain(old.packetSelection) &&
          old.packetSelection.request !== old.nextPacketAuthorization.digest &&
          next.nextPacketAuthorization.digest === old.packetSelection.request))
    )
      throw new Refused('ordinary work cannot restore a stale packet approval');
    if (
      !isDeepStrictEqual(old.nextExecutionAuthorization, next?.nextExecutionAuthorization) &&
      (!plain(old.executionAuthorization) ||
        !plain(old.packetSelection) ||
        !plain(next?.nextExecutionAuthorization) ||
        next.nextExecutionAuthorization.predecessor !== old.packetSelection.successor)
    )
      throw new Refused('later execution authority must name the selected predecessor');
    if (held(old) && !held(next ?? {}))
      throw new Refused('ordinary work cannot revoke a pending packet hold');
    if (held(old) && !isDeepStrictEqual(old.executionAuthorization, next?.executionAuthorization))
      throw new Refused('execution authority cannot be replaced during selection');
    if (
      typeof old.packetFile === 'string' &&
      next?.packetFile !== old.packetFile &&
      (old.packetSelection ||
        held(old) ||
        changes.get(key(old.packetFile))?.content !== undefined ||
        !changes.has(key(old.packetFile)))
    )
      throw new Refused('existing packet tracker requires checked successor selection');
    if (old.tracker === next?.tracker || typeof old.tracker !== 'string') continue;
    const tracker = name.endsWith('.md') ? old.tracker : ownerReference(root, name, old.tracker);
    const home = manifestAt(tracker);
    if (
      old.packetSelection ||
      held(old) ||
      (home && fileBytes(root, home) && !changes.has(key(home)))
    )
      throw new Refused('existing packet tracker requires checked successor selection');
  }
  for (const item of after) {
    if (
      typeof item.tracker === 'string' &&
      !before.some((old) => old.id === item.id && old.tracker === item.tracker)
    ) {
      const manifest = manifestAt(
        name.endsWith('.md') ? item.tracker : ownerReference(root, name, item.tracker),
      );
      if (manifest) claimsToCheck.add(manifest);
    }
    if (item.packetSelection !== undefined && !before.some((old) => old.id === item.id))
      throw new Refused('ordinary work cannot create a packet selection');
  }
}

/** Enforce selection again on stored previews and recovery. Historical packet reads remain independent. */
export function guardOrdinaryMutation(
  root: string,
  operations: readonly Change[],
  registryFile?: string,
  association = false,
  interpretation = false,
): void {
  association ||= importedEffect(operations);
  const changes = new Map<string, Change>();
  const manifests = new Set<string>();
  for (const op of operations) {
    for (const name of op.from ? [op.from, op.path] : [op.path]) {
      const canonical = relativeName(name);
      changes.set(key(canonical), op);
      const packet = manifestAt(canonical);
      if (packet) manifests.add(packet);
    }
  }
  const claimsToCheck = new Set<string>();
  for (const change of operations) {
    if (change.from) {
      const prior = fileBytes(root, change.from);
      if (
        prior?.includes('"packetSelection"') ||
        prior?.includes('"packetAuthorization"') ||
        prior?.includes('| packetSelection |') ||
        prior?.includes('| packetAuthorization |')
      )
        throw new Refused('cannot relocate a packet selection owner');
    }
    if (change.path.toLowerCase().endsWith('.md')) {
      const name = change.path;
      const raw = fileBytes(root, name)?.toString() ?? '';
      const text = change.content
        ? Buffer.from(change.content, change.encoding === 'base64' ? 'base64' : 'utf8').toString()
        : '';
      if (raw.includes('<!-- stavel:work v1 -->') || text.includes('<!-- stavel:work v1 -->')) {
        const before = parseMarkdownWork(raw, name);
        const after = parseMarkdownWork(text, name);
        const old = before?.value,
          next = after?.value;
        if (next)
          guardClaimEffects(
            root,
            name,
            next.ownerId,
            old,
            next,
            changes,
            association,
            interpretation,
          );
        if (
          old?.tracker ||
          next?.tracker ||
          old?.packetFile ||
          old?.packetSelection ||
          old?.packetAuthorization ||
          next?.packetSelection ||
          next?.packetFile
        ) {
          checkOwner(root, name, old ? [old] : [], next ? [next] : [], changes, claimsToCheck);
          if (next?.packetFile && next.packetFile !== old?.packetFile)
            claimsToCheck.add(next.packetFile);
          if (old?.packetSelection && next?.ownerId !== old.ownerId)
            throw new Refused('selected Markdown work identity cannot change');
          // An initiative can be embedded in the historical plan. Only its work table
          // remains active after selection, the surrounding plan is read-only.
          if (
            before &&
            after &&
            old?.packetSelection &&
            raw.slice(0, before.start) === text.slice(0, after.start) &&
            raw.slice(before.end) === text.slice(after.end)
          ) {
            const packet = manifestAt(name);
            if (
              packet &&
              !operations.some((op) => op.path !== name && manifestAt(op.path) === packet)
            )
              manifests.delete(packet);
          }
        }
      }
      continue;
    }
    if (!change.path.toLowerCase().endsWith('.json') && !registryFile) continue;
    if (manifestAt(change.path) === change.path && change.content) {
      const manifest = proposed(change);
      if (manifest?.selection !== undefined || manifest?.predecessor !== undefined)
        throw new Refused('successor manifest requires checked selection');
    }
    if (!change.path.toLowerCase().endsWith('.json') && !change.content?.includes('"items"'))
      continue;
    const bytes = fileBytes(root, change.path);
    const proposedBytes =
      change.content &&
      Buffer.from(change.content, change.encoding === 'base64' ? 'base64' : 'utf8');
    if (
      bytes?.includes('"capabilities"') &&
      bytes.includes('"statusFile"') &&
      key(change.path) === key(registryFile ?? configuredWork(root).registryFile!)
    ) {
      const owners = claims(root, change.path).filter(
        (c) => c.item.packetSelection || held(c.item),
      );
      if (owners.length) {
        const next = proposed(change);
        if (!next) throw new Refused('packet selection registry cannot be removed');
        const entries = registry(next, change.path).capabilities;
        for (const c of owners)
          if (
            !entries.some(
              (e) =>
                e.id === c.capabilityId &&
                ownerReference(root, change.path, e.statusFile) === c.statusFile,
            )
          )
            throw new Refused('packet selection registry cannot abandon an active owner');
      }
    }
    if (!bytes?.includes('"capabilityId"') && !proposedBytes?.includes('"capabilityId"')) continue;
    if (!bytes?.includes('"items"') && !proposedBytes?.includes('"items"')) continue;
    const old = bytes ? parse(bytes, change.path) : undefined;
    const next = proposed(change);
    if (!Array.isArray(old?.items) && !Array.isArray(next?.items)) continue;
    if (
      Array.isArray(old?.items) &&
      old.items.some((item) => plain(item) && (item.packetSelection || held(item))) &&
      old.capabilityId !== next?.capabilityId
    )
      throw new Refused('packet selection capability identity must be preserved');
    if (Array.isArray(next?.items) && typeof next.capabilityId === 'string') {
      const earlier = Array.isArray(old?.items) ? old.items : [];
      for (const current of next.items)
        if (plain(current))
          guardClaimEffects(
            root,
            change.path,
            next.capabilityId,
            earlier.find((e) => e.id === current.id),
            current,
            changes,
            association,
            interpretation,
          );
    }
    checkOwner(
      root,
      change.path,
      (old?.items as Record<string, unknown>[]) ?? [],
      (next?.items as Record<string, unknown>[]) ?? [],
      changes,
      claimsToCheck,
    );
  }
  if (!manifests.size && !claimsToCheck.size) return;
  const registryFileName = registryFile ?? configuredWork(root).registryFile!;
  const owners = claims(root, registryFileName);
  for (const name of claimsToCheck) {
    if (
      owners.some((c) => plain(c.item.packetSelection) && c.item.packetSelection.successor === name)
    )
      throw new Refused('ordinary work cannot add another selected packet owner');
  }
  for (const name of new Set([...manifests, ...claimsToCheck]))
    requireSelected(root, registryFileName, owners, name, changes);
}
