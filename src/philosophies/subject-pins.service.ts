import type { FrameworkConfig } from '../framework.types.js';
import type { ConfigurationScope } from '../configuration/configuration.types.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import { orderBindings, resolveGoverning, resolveSubject } from './concept-sources.service.js';
import { scopeApplies } from './engineering-intent.service.js';
import path from 'node:path';
import { extractMarkdownLinks, headings, splitLink } from '@worklogiq/mdcomposer';
import { Refused, jsonText, fileHash } from '../filesystem/filesystem.service.js';
import type { PhilosophyPackManifest, PhilosophyPackDocument } from './philosophy-packs.types.js';
import type {
  LockedPhilosophyPack,
  PhilosophyPackPlanningOptions,
} from './philosophy-planning.types.js';
import { pinFor, validatedMappings, validatedOmissions } from './philosophy-lock.service.js';
import { insist, conceptCatalog } from './concept-policy.service.js';
import { expandSelection, validatePhilosophyIdentity } from './manifest-validation.service.js';
import type { acceptedPhilosophyTargets } from './selection-migration.service.js';

type Accepted = ReturnType<typeof acceptedPhilosophyTargets>;

export function extendedLock(
  version: number,
  manifest: number,
  options: PhilosophyPackPlanningOptions,
) {
  return Boolean(
    version === 2 ||
    manifest === 2 ||
    options.source.directory ||
    options.source.provider ||
    options.only ||
    options.omissions ||
    options.kindMappings ||
    options.selectionProfile,
  );
}

export function selectiveRequest(
  options: PhilosophyPackPlanningOptions,
  previous: LockedPhilosophyPack | undefined,
  prior: PhilosophyPackManifest | undefined,
  manifest: PhilosophyPackManifest,
  accepted: Accepted,
) {
  const { only, renames } = options;
  if (only === undefined) {
    insist(renames === undefined, 'Rename requires a reviewed selective update');
    return;
  }
  insist(
    previous &&
      prior &&
      options.mode === 'update' &&
      !options.profilesOnly &&
      !options.profiles &&
      !options.selectionMigration &&
      !options.selectionProfile &&
      !options.omissions &&
      !options.kindMappings,
    'Selective update requires an adopted pack without policy changes',
  );
  validatePhilosophyIdentity(only, 'selected concept');
  const match = prior.documents.filter((d) =>
    d.concepts ? Object.hasOwn(d.concepts, only) : d.subjects.includes(only) || d.id === only,
  );
  insist(match.length === 1, 'Missing or ambiguous concept-to-subject binding: ' + only);
  const old = match[0],
    oldTarget = accepted.get(old.id)!;
  insist(
    (old.concepts ? Object.keys(old.concepts) : old.subjects).length <= 1,
    'Shared guidance requires a wider selection',
  );
  const repeated =
    renames &&
    Object.values(renames)[0] === old.id &&
    pinFor(previous, old.id).source.revision === options.source.revision &&
    manifest.guidance?.changes.some(
      (c) => c.subject === old.id && c.renamedFrom === Object.keys(renames)[0],
    ) &&
    oldTarget.selection.target === options.selections.find((s) => s.id === old.id)?.target;
  const nextId = renames === undefined || repeated ? old.id : renames[old.id];
  insist(
    renames === undefined ||
      (Object.keys(renames).length === 1 &&
        nextId &&
        (repeated || (nextId !== old.id && !accepted.has(nextId)))),
    'Explicit rename must map one selected document to an unused identity',
  );
  const next = manifest.documents.find((d) => d.id === nextId);
  insist(next, 'Selected subject missing upstream. Explicit rename or retention review required');
  const coverage = (d: PhilosophyPackDocument) => d.concepts ?? [...d.subjects].sort();
  insist(
    jsonText(coverage(next)) === jsonText(coverage(old)),
    'Shared or changed concept coverage requires reviewed rebinding',
  );
  const supplied = options.selections.find((s) => s.id === next.id);
  insist(
    supplied && supplied.target === oldTarget.selection.target,
    'Selective update must preserve the accepted target',
  );
  for (const item of options.selections)
    if (item.id !== next.id)
      insist(
        item.id !== old.id && accepted.get(item.id)?.selection.target === item.target,
        'Unselected target change',
      );
  const retained = previous.selections.filter((s) => s.id !== old.id);
  if (next.id !== old.id) {
    accepted.delete(old.id);
    accepted.set(next.id, oldTarget);
  }
  const documents = prior.documents.filter((d) => d.id !== old.id);
  const pin = pinFor(previous, old.id);
  return {
    old,
    next,
    documents,
    retained,
    priorPin: { ...previous, ...pin },
    selection: supplied,
    renamed: next.id !== old.id,
  };
}

export function checkRequirements(
  documents: PhilosophyPackDocument[],
  profiles: Array<{ id: string; requires?: Record<string, number> }>,
) {
  const provided = new Map(documents.map((d) => [d.id, d.major ?? 1]));
  for (const unit of [...documents, ...profiles]) {
    for (const [id, major] of Object.entries(unit.requires ?? {})) {
      insist(
        provided.get(id) === major,
        'Incompatible selection: ' + unit.id + ' requires ' + id + ' major ' + major,
      );
    }
  }
}

export function applyPins(
  options: PhilosophyPackPlanningOptions,
  pack: LockedPhilosophyPack,
  previous: LockedPhilosophyPack | undefined,
  manifest: PhilosophyPackManifest,
  selected: ReturnType<typeof selectiveRequest>,
  accepted: Accepted,
  outputs: Map<string, string>,
) {
  const mappings = options.kindMappings ?? previous?.kindMappings;
  if (options.profilesOnly)
    insist(
      !options.omissions && !options.selectionProfile && !options.kindMappings,
      'Profile-only changes cannot modify subject choices',
    );
  if (mappings) pack.kindMappings = validatedMappings(mappings);
  let omissions = options.omissions ?? previous?.omissions;
  if (options.selectionProfile !== undefined) {
    const selected = expandSelection(manifest.selectionProfiles, options.selectionProfile);
    const expected = selected.ids.filter(
      (id) => !omissions?.some((o) => o.id === id && o.scope === 'repository'),
    );
    insist(
      jsonText(expected) === jsonText(pack.selections.map((s) => s.id).sort()),
      'Explicit targets must match selection profile',
    );
    pack.selectionProfile = {
      id: options.selectionProfile,
      source: pack.source,
      version: pack.version,
      manifestSha256: pack.manifestSha256,
      cachePath: pack.cachePath,
    };
    omissions = [
      ...(omissions ?? []),
      ...selected.omit
        .filter((id) => !omissions?.some((o) => o.id === id && o.scope === 'repository'))
        .map((id) => ({
          scope: 'repository',
          id,
          reason: 'Accepted profile ' + options.selectionProfile,
        })),
    ];
  } else if (previous?.selectionProfile) pack.selectionProfile = previous.selectionProfile;
  if (omissions) pack.omissions = validatedOmissions(omissions);
  if (selected && previous) {
    const groups = new Map<ReturnType<typeof pinFor>, string[]>();
    for (const selection of selected.retained) {
      const pin = pinFor(previous, selection.id);
      if (
        pin.manifestSha256 === pack.manifestSha256 &&
        pin.source.revision === pack.source.revision
      ) {
        const doc = selected.documents.find((d) => d.id === selection.id)!;
        for (const name of [doc.path, ...doc.supportingDocuments])
          pack.contentHashes[name] = pin.contentHashes[name];
      } else groups.set(pin, [...(groups.get(pin) ?? []), selection.id]);
    }
    if (groups.size)
      pack.retained = [...groups].map(([pin, ids]) => {
        const { version, source, manifestSha256, cachePath } = pin;
        const paths = selected.documents
          .filter((d) => ids.includes(d.id))
          .flatMap((d) => [d.path, ...d.supportingDocuments]);
        return {
          ids: ids.sort(),
          version,
          source,
          manifestSha256,
          cachePath,
          contentHashes: Object.fromEntries(paths.map((n) => [n, pin.contentHashes[n]])),
        };
      });
    pack.selections.push(...selected.retained);
    pack.selections.sort((a, b) => a.id.localeCompare(b.id, 'en'));
    const all = new Map([...accepted.values()].map((a) => [a.selection.target, a.text]));
    for (const [name, body] of outputs) all.set(name, body);
    checkCanonicalLinks(all);
  }
  for (const o of pack.omissions ?? [])
    if (o.scope === 'repository')
      insist(
        !pack.selections.some((s) => s.id === o.id),
        'Selected subject conflicts with standing omission ' + o.id,
      );
}

// Check both updated links to retained headings and retained links to changed headings.
function checkCanonicalLinks(documents: Map<string, string>) {
  for (const [name, body] of documents)
    for (const link of extractMarkdownLinks(body)) {
      if (/^(?:[a-z]+:|\/\/)/i.test(link.destination)) continue;
      const { pathname, fragment } = splitLink(link.destination);
      if (!pathname || !fragment) continue;
      const local = decodeURIComponent(pathname);
      const target = local.startsWith('/')
        ? local.slice(1)
        : path.posix.join(path.posix.dirname(name), local);
      const text = documents.get(target);
      if (
        text &&
        !headings(text).some((h) => h.slug === decodeURIComponent(fragment).replace(/^#/, ''))
      )
        throw new Refused('Unresolved cross-pin link from ' + name + ' to ' + link.destination);
    }
}

// Resolve existing authority only for subjects actually displaced by this plan.
// An unrelated product's pending decision cannot authorize or veto this update.
export function checkPinConflicts(
  root: string,
  config: FrameworkConfig,
  previous: LockedPhilosophyPack | undefined,
  next: LockedPhilosophyPack,
  inputs: Record<string, string | null>,
) {
  const policy = config.philosophies?.concepts;
  if (!policy?.bindings?.length) return;
  const selection = (pack: LockedPhilosophyPack | undefined, id: string) => {
    const item = pack?.selections.find((s) => s.id === id);
    if (!pack || !item) return;
    return jsonText([item.target, item.managedSha256, pinFor(pack, id).source]);
  };
  const scopes = (config.workflow?.scopes ?? []) as ConfigurationScope[];
  const pathOf = (id: string) => scopes.find((s) => s.id === id)?.path ?? id;
  const accepted = policy.bindings
    .filter((b) => b.disposition !== 'proposed')
    .map((b) => ({ ...b, scope: pathOf(b.scope) }))
    .sort(orderBindings);
  const changed = accepted.filter(
    ({ source }) =>
      source?.kind === 'pack' &&
      source.lock === next.id &&
      selection(previous, source.subject) !== selection(next, source.subject),
  );
  if (!changed.length) return;
  const distribution = locateDistribution();
  const { canonical } = conceptCatalog(policy);
  const relevantScopes = new Set([
    ...accepted.map((b) => b.scope),
    ...(policy.findings ?? []).map((f) => pathOf(f.scope)),
  ]);
  for (const scope of relevantScopes) {
    const affected = changed.filter((b) => scopeApplies(b.scope, scope));
    if (!affected.length) continue;
    const bindings = accepted.filter((b) => scopeApplies(b.scope, scope));
    const governing = resolveGoverning(root, distribution, bindings, scope);
    insist(
      governing.state !== 'conflicting',
      'Resolve governing conflict with owners before updating ' + scope,
    );
    const subjects = new Set(
      affected.filter((b) => b.role === 'subject').map((b) => canonical(b.concept!)),
    );
    for (const finding of policy.findings ?? [])
      if (scopeApplies(pathOf(finding.scope), scope))
        insist(
          !affected.some((b) => b.role === 'governing') &&
            !subjects.has(canonical(finding.subject)),
          'Return philosophy alignment conflict to owner: ' + finding.subject,
        );
    for (const id of subjects) {
      const chain = bindings.filter((b) => b.role === 'subject' && canonical(b.concept!) === id);
      const subject = resolveSubject(root, distribution, governing, id, chain, [], false);
      insist(
        subject.state !== 'conflicting',
        'Resolve philosophy override conflict before updating ' + id,
      );
    }
    for (const binding of bindings) {
      if (binding.role === 'subject' && !subjects.has(canonical(binding.concept!))) continue;
      if (binding.decision) {
        const file = binding.decision.ref.split('#')[0];
        const hash = fileHash(root, file);
        insist(
          !Object.hasOwn(inputs, file) || inputs[file] === hash,
          'Stale binding decision ' + file,
        );
        inputs[file] = hash;
      }
    }
  }
}
