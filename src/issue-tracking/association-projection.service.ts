import { packagedConfigurationDefinitions } from '../configuration/configuration-definitions.service.js';
import { resolveRepositoryConfiguration } from '../configuration/repository-configuration.service.js';
import { locateDistribution } from '../distribution/distribution.service.js';
import {
  digest,
  jsonText,
  targetRoot,
  fileBytes,
  Refused,
} from '../filesystem/filesystem.service.js';
import { documentText, resolveDocumentMetadata } from '../markdown/document-metadata.service.js';
import { inspectLegacyReferences } from '../planning/legacy-inventory.service.js';
import type { LegacyInventory } from '../planning/legacy-inventory.types.js';
import { workOptionsForConfiguration } from '../work/configuration.service.js';
import { readWork } from '../work/reader.service.js';
import { ownerReference } from '../work/references.service.js';
import { archived } from '../work/query.service.js';
import { plain, identity } from '../work/work.schema.js';
import type {
  AssociationOptions,
  AssociationReport,
  AssociationRow,
  AssociationPolicy,
  StoredAssociation,
} from './associations.types.js';
import {
  checkEvidence,
  normalizeReference,
  validateEdges,
  requireKeys,
} from './association-identity.service.js';
import type { IssuePolicy, IssueClassPolicy } from '../configuration/issue-policy.types.js';

const sha = (value: unknown) => digest(jsonText(value));
const authority = {
  native: [
    'id',
    'capture',
    'criteria',
    'blockers',
    'engineering decisions',
    'evidence',
    'disposition',
    'links',
    'local-only',
  ],
  provider: ['external identity', 'routing', 'access', 'state', 'labels', 'story text'],
  exchange: ['observed revision', 'mapping', 'field digests'],
};

export function associationContext(options: AssociationOptions) {
  const root = targetRoot(options.root),
    distribution = locateDistribution(options.sourceRoot);
  const resolution = resolveRepositoryConfiguration({
    root,
    scope: options.scope,
    packagedBaseline: distribution.config,
    packagedDefinitions: packagedConfigurationDefinitions(distribution),
  });
  const workflow = resolution.config.workflow;
  const policy: AssociationPolicy =
    (workflow as { associations?: AssociationPolicy })?.associations ?? {};
  const track = workflow?.issueTracking as IssuePolicy | undefined;
  const projects = (p: IssueClassPolicy | undefined) =>
    p?.enabled === true
      ? [p, ...(p.destinations ?? []).map((id) => track?.destinations?.[id])].flatMap((d) =>
          d?.provider === 'github' &&
          (!('instance' in d) || d.instance === 'github.com') &&
          typeof d.project === 'string' &&
          /^[a-z0-9_.-]+\/[a-z0-9_.-]+$/i.test(d.project)
            ? [d.project.toLowerCase()]
            : [],
        )
      : [];
  const destinations = [...new Set([track?.idea, track?.task, track?.defect].flatMap(projects))];
  const fields = [...new Set(['externalIssues', ...(policy.legacyFields ?? [])])];
  const work = workOptionsForConfiguration(root, resolution.config);
  return { root, work, fields, destinations, resolution, policy };
}

export function projectAssociations(options: AssociationOptions) {
  const context = associationContext(options);
  const { root, work, fields, policy, resolution, destinations } = context;
  const { owner, workId, external } = options;
  if (owner !== undefined) identity(owner, 'owner');
  if (workId !== undefined) identity(workId, 'workId');
  const selected =
    options.reference === undefined
      ? undefined
      : normalizeReference(options.reference, destinations);
  const inputs: AssociationReport['inputs'] = { ...resolution.inputs };
  const reason: string[] = [],
    items: AssociationRow[] = [],
    historical: AssociationRow[] = [];
  const managedSources = new Set<string>();
  const disabled = work.disabled || policy.enabled === false;
  const native = readWork(work);
  let unavailable = false;
  let inventory: LegacyInventory | undefined;
  const files = new Map<string, Record<string, unknown>>();
  const bind = (name: string, hash: string | null) => {
    if (Object.hasOwn(inputs, name) && inputs[name] !== hash)
      throw new Refused('association inventory changed during inspection');
    inputs[name] = hash;
  };
  for (const source of native.sources) bind(source.path, source.sha256);
  if (disabled)
    reason.push(work.disabled ? 'native storage disabled' : 'local association reader disabled');
  else {
    if (!['ready', 'empty'].includes(native.state)) {
      reason.push(...native.issues);
      unavailable = !native.items.length;
    }
    try {
      inventory = inspectLegacyReferences({
        root,
        scope: options.scope,
        sourceRoot: options.sourceRoot,
      });
      for (const [name, hash] of Object.entries(inventory.inputs)) bind(name, hash);
      reason.push(...inventory.findings);
    } catch (error) {
      reason.push('incomplete legacy association coverage: ' + (error as Error).message);
      unavailable = !native.items.length;
    }
  }
  const receipts = inventory?.receipts ?? [];
  const documents = (name: string) => {
    if (!files.has(name)) {
      const bytes = fileBytes(root, name);
      if (!bytes) throw new Refused('missing association document ' + name);
      bind(name, digest(bytes));
      const info = resolveDocumentMetadata(
        documentText(bytes, name),
        name,
        resolution.config.documentation,
      );
      if (info.issues.length && fields.some((key) => Object.hasOwn(info.data, key)))
        reason.push(name + ': ambiguous association metadata');
      files.set(name, info.data);
    }
    return files.get(name)!;
  };
  const known = new Map<string, string>();
  const register = (key: string, url: string) => {
    if ((known.has(key) && known.get(key) !== url) || (known.has(url) && known.get(url) !== key))
      reason.push('conflicting association identity');
    known.set(key, url);
    known.set(url, key);
  };
  for (const entry of native.items) {
    const { item, capabilityId: owner, sourceFile } = entry,
      workId = item.id;
    const archivedItem = archived(work, entry);
    const prefix = owner + ':' + workId;
    const seen = new Set<string>();
    const review = item.associationReview;
    if (review !== undefined) {
      if (
        !plain(review) ||
        !Array.isArray(review.adopted) ||
        review.adopted.some((id) => typeof id !== 'string' || !/^[a-f0-9]{64}$/.test(id)) ||
        !plain(review.disclosure) ||
        review.disclosure.approved !== true
      ) {
        reason.push(prefix + ': unsupported association review');
        unavailable = true;
        continue;
      }
      for (const id of review.adopted) seen.add(id);
    }
    const sources = new Map<string, boolean>([
      [ownerReference(root, sourceFile, item.record), false],
    ]);
    if (typeof item.sourceIdea === 'string')
      sources.set(ownerReference(root, sourceFile, item.sourceIdea), false);
    for (const group of inventory?.groups ?? [])
      if (group.workIds.includes(workId) && group.classification !== 'external')
        sources.set(group.source, group.archived);
    for (const name of sources.keys()) managedSources.add(name);
    const legacy = (value: unknown, location: string, field: string, prior = false) => {
      if (value === undefined) return;
      if (!Array.isArray(value)) {
        reason.push(prefix + ': malformed ' + field);
        return;
      }
      for (const [index, raw] of value.entries()) {
        try {
          const association: Record<string, unknown> = plain(raw) ? raw : { url: raw };
          const { relationship, role, primary, ...pointer } = association;
          const target = normalizeReference(pointer, destinations);
          register(target.key, target.url);
          const fingerprint = sha({ field, index, raw, workId, owner, location });
          const selectedRole = relationship ?? role;
          const resolved =
            typeof selectedRole === 'string' && ['tracks', 'tracking'].includes(selectedRole)
              ? 'tracking'
              : selectedRole === 'informational'
                ? 'informational'
                : 'unresolved';
          const old = prior || archivedItem || seen.has(fingerprint);
          if (!old && review) reason.push(prefix + ': legacy review required ' + fingerprint);
          if (!old && resolved === 'unresolved')
            reason.push(prefix + ': unresolved legacy role ' + fingerprint);
          if (
            primary !== undefined &&
            (typeof primary !== 'boolean' || (primary && resolved !== 'tracking'))
          )
            reason.push(prefix + ': ambiguous legacy primary');
          (old ? historical : items).push({
            ...target,
            location,
            owner,
            workId,
            origin: prior ? 'history' : 'legacy',
            fingerprint,
            role: resolved,
            primary: primary === true,
            availability: 'never-verified',
          });
        } catch {
          reason.push(prefix + ': unresolved ' + location + ' ' + field + '[' + index + ']');
        }
      }
    };
    for (const group of inventory?.groups ?? [])
      if (
        group.workIds.includes(workId) &&
        group.classification === 'external' &&
        group.issueKeys.length
      )
        legacy([group.source], group.source, 'externalStory');
    if (item.associations !== undefined) {
      if (!Array.isArray(item.associations)) {
        unavailable = true;
        reason.push(prefix + ': unsupported association schema');
        continue;
      }
      if (
        !review &&
        !item.associations.some((edge) => plain(edge) && Object.hasOwn(edge, 'schemaVersion'))
      )
        legacy(item.associations, sourceFile, 'associations');
      else
        try {
          if (!review) throw new Refused('unreviewed association rows');
          const event = item.history
            ?.slice()
            .reverse()
            .find(
              (row: unknown) => plain(row) && plain(row.changes) && row.changes.associationReview,
            );
          if (
            !plain(event) ||
            !plain(event.changes) ||
            jsonText(event.changes.associationReview) !== jsonText(review) ||
            jsonText(event.changes.associations) !== jsonText(item.associations)
          )
            throw new Refused('association projection conflicts with checked history');
          const stored = item.associations as StoredAssociation[];
          validateEdges(stored);
          for (const edge of stored) {
            for (const locator of [edge, ...edge.aliases]) register(locator.key, locator.url);
            const old = archivedItem || edge.retired;
            const row: AssociationRow = {
              ...edge,
              owner,
              workId,
              location: sourceFile,
              role: edge.role,
              origin: 'managed',
              availability: edge.observation?.availability ?? 'never-verified',
            };
            (old ? historical : items).push(row);
            for (const alias of edge.aliases)
              historical.push({
                ...alias,
                owner,
                workId,
                location: sourceFile,
                role: edge.role,
                primary: false,
                origin: 'history',
                availability: 'moved',
              });
            for (const pin of [edge.observation, edge.lastGood])
              if (pin)
                try {
                  checkEvidence(root, pin, edge, inputs);
                } catch {
                  reason.push(prefix + ': stale association observation');
                  row.availability = 'unknown';
                }
          }
        } catch (error) {
          unavailable = true;
          reason.push(prefix + ': ' + (error as Error).message);
        }
    }
    if (disabled) continue;
    for (const [file, prior] of sources) {
      try {
        const data = documents(file);
        for (const field of fields) legacy(data[field], file, field, prior);
      } catch (error) {
        reason.push(prefix + ': ' + (error as Error).message);
      }
    }
    for (const field of fields) legacy(item[field], sourceFile, field);
    legacy(item.tombstones, sourceFile, 'tombstones', true);
    for (const event of item.history ?? [])
      if (plain(event)) {
        for (const record of [event, event.changes])
          if (plain(record)) {
            for (const field of [...fields, 'tombstones'])
              legacy(record[field], sourceFile, field, true);
            if (!record.associationReview)
              legacy(record.associations, sourceFile, 'associations', true);
            else if (
              plain(record.associationReview) &&
              Array.isArray(record.associationReview.legacyRows)
            ) {
              for (const row of record.associationReview.legacyRows) {
                if (
                  !plain(row) ||
                  row.workId !== workId ||
                  row.owner !== owner ||
                  !seen.has(String(row.fingerprint))
                ) {
                  reason.push(prefix + ': malformed retained association');
                  continue;
                }
                if (!historical.some((prior) => prior.fingerprint === row.fingerprint)) {
                  try {
                    const target = normalizeReference({
                      provider: row.provider,
                      instance: row.instance,
                      id: row.id,
                      project: row.project,
                      objectType: row.objectType,
                      url: row.url,
                    });
                    historical.push({
                      ...target,
                      owner,
                      workId,
                      origin: 'history',
                      availability: 'never-verified',
                      location: sourceFile,
                      primary: false,
                      role: 'unresolved',
                      fingerprint: String(row.fingerprint),
                    });
                  } catch {
                    reason.push(prefix + ': malformed retained association');
                  }
                }
              }
            }
          }
      }
  }
  for (const receipt of receipts) {
    if (receipt.state !== 'complete') continue;
    try {
      const value = JSON.parse(fileBytes(root, receipt.path)!.toString('utf8'));
      const ref = normalizeReference(
        value.reference &&
          Object.fromEntries(Object.entries(value.reference).filter(([k]) => k !== 'relationship')),
      );
      register(ref.key, ref.url);
      historical.push({
        ...ref,
        owner: '',
        workId: '',
        role: 'unresolved',
        primary: false,
        location: receipt.path,
        origin: 'receipt',
        availability: 'never-verified',
      });
    } catch {
      reason.push('unresolved receipt ' + receipt.path);
    }
  }
  const primary = new Map<string, string>();
  for (const row of items)
    if (row.primary) {
      const dest = sha([row.owner, row.workId, row.provider, row.instance, row.project]);
      if (primary.has(dest) && primary.get(dest) !== row.key)
        reason.push('contradictory primary associations');
      primary.set(dest, row.key);
    }
  if (external) {
    const target = normalizeReference(external.reference, destinations);
    if (selected && selected.key !== target.key)
      throw new Refused('conflicting external-only reference');
    checkEvidence(root, external, target, inputs, true);
  }
  const matches = (row: AssociationRow) =>
    (!owner || row.owner === owner) &&
    (!workId || row.workId === workId) &&
    (!selected ||
      row.key === selected.key ||
      row.aliases?.some((alias) => alias.key === selected.key));
  const filtered = items.filter(matches),
    prior = historical.filter(matches);
  const coverage = disabled
    ? 'disabled'
    : unavailable
      ? 'unavailable'
      : reason.length
        ? 'partial'
        : 'complete';
  const revision = sha({
    root,
    scope: options.scope,
    coverage,
    reason,
    inputs,
    items,
    historical,
    receipts,
    external,
  });
  const report: AssociationReport = {
    coverage,
    scope: {
      owner,
      workId,
      projectId: work.projectId,
      authorityId: work.authorityId,
      reference: selected?.key,
    },
    items: disabled || unavailable ? null : filtered,
    historical: prior,
    reason: [...new Set(reason)],
    receipts,
    authority,
    inputs,
    evidenceRevision: sha(inputs),
    digest: revision,
    remoteFreshness: 'unknown',
    external,
    absenceEstablished:
      coverage === 'complete' && !filtered.length && !prior.length && !receipts.length && !external,
  };
  return { context, native, report, managedSources, all: items, prior: historical };
}

export function inspectAssociations(options: AssociationOptions): AssociationReport {
  requireKeys(options, ['root', 'scope', 'sourceRoot', 'owner', 'workId', 'reference', 'external']);
  return projectAssociations(options).report;
}
