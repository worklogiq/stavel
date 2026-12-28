import { placeholder } from '../artifact/role-observation.service.js';
import {
  Refused,
  fileBytes,
  digest,
  jsonText,
  relativeName,
} from '../filesystem/filesystem.service.js';
import { referenceCollector } from '../planning/legacy-references.service.js';
import { plain } from '../work/work.schema.js';
import type {
  AssociationObservation,
  ExternalIntent,
  Locator,
  StoredAssociation,
} from './associations.types.js';

export function requireKeys(v: unknown, keys: string[]): asserts v is Record<string, unknown> {
  if (!plain(v) || Object.keys(v).some((k) => !keys.includes(k)))
    throw new Refused('unsupported association input fields');
}
export function required(v: unknown): asserts v is string {
  if (
    typeof v !== 'string' ||
    !v.trim() ||
    placeholder(v) ||
    /[\0-\x1f]/.test(v) ||
    v.length > 1024 ||
    /^(?:unknown|todo|pending|placeholder|tbd)$/i.test(v.trim())
  )
    throw new Refused('association requires explicit reviewed values');
}

const fields = ['provider', 'instance', 'project', 'objectType', 'id', 'url'];
export function normalizeReference(value: unknown, destinations: string[] = []): Locator {
  let ref = value;
  if (typeof ref === 'string') {
    const parts = /^(?:([a-z0-9_.-]+\/[a-z0-9_.-]+))?#([1-9]\d*)$/i.exec(ref);
    if (parts) {
      if (!parts[1] && destinations.length !== 1)
        throw new Refused('bare issue number requires exactly one selected destination');
      ref = 'https://github.com/' + (parts[1] ?? destinations[0]) + '/issues/' + parts[2];
    }
  } else requireKeys(ref, fields);
  const issues = referenceCollector([], []);
  issues.issue({ from: 'input', field: 'reference', schema: 'association-v1' }, ref, true);
  const row = issues.issues.values().next().value;
  if (!row) throw new Refused('unsafe, unscoped or contradictory association reference');
  const { locations, ...identity } = row;
  const locator = locations[0].raw;
  const url =
    identity.provider === 'github'
      ? identity.instance + '/' + identity.project + '/issues/' + identity.id
      : locator.split('#')[0];
  return { ...identity, locator, url };
}

const observationFields = [
  'source',
  'sha256',
  'availability',
  'observedAt',
  'revision',
  'repositoryId',
  'objectId',
];
export const good = (o: AssociationObservation) =>
  ['open', 'closed', 'moved'].includes(o.availability);
export function checkEvidence(
  root: string,
  pin: AssociationObservation | ExternalIntent,
  identity: Locator,
  inputs: Record<string, string | null>,
  intent = false,
) {
  if (!plain(pin) || intent !== 'criteria' in pin)
    throw new Refused('wrong association evidence kind');
  const external = 'criteria' in pin;
  requireKeys(
    pin,
    external ? ['source', 'sha256', 'reference', 'revision', 'criteria'] : observationFields,
  );
  const { source, sha256, ...value } = pin;
  const path = relativeName(source);
  if (/^(\.verification|\.stavel)\//i.test(path) || !path.endsWith('.json'))
    throw new Refused('use durable local JSON observation evidence');
  const bytes = fileBytes(root, path);
  if (!bytes || digest(bytes) !== sha256)
    throw new Refused('missing or stale association evidence');
  inputs[path] = sha256;
  const data: unknown = JSON.parse(bytes.toString('utf8'));
  if (!plain(data) || !bytes.equals(Buffer.from(bytes.toString('utf8'))))
    throw new Refused('invalid cached observation');
  const { reference, ...received } = data;
  const { reference: _ref, ...expected } = value as Record<string, unknown>;
  const original = normalizeReference(reference);
  if (
    original.key !== identity.key ||
    original.url !== identity.url ||
    jsonText(received) !== jsonText(expected)
  )
    throw new Refused('cached observation does not match selected values or identity');
  if (external) {
    required(pin.revision);
    if (!Array.isArray(pin.criteria) || !pin.criteria.length)
      throw new Refused('external-only intent needs cached criteria');
    pin.criteria.forEach(required);
  } else {
    if (
      !['open', 'closed', 'moved', 'confirmed-missing', 'denied', 'unknown'].includes(
        pin.availability,
      ) ||
      typeof pin.observedAt !== 'string' ||
      !Number.isFinite(Date.parse(pin.observedAt)) ||
      new Date(pin.observedAt).toISOString() !==
        pin.observedAt.replace(/(?<!\.\d{3})Z$/, '.000Z') ||
      Date.parse(pin.observedAt) > Date.now()
    )
      throw new Refused('invalid cached availability or observation time');
    if (pin.revision !== undefined || good(pin) || pin.availability === 'confirmed-missing')
      required(pin.revision);
    if (pin.repositoryId !== undefined || pin.objectId !== undefined) {
      required(pin.repositoryId);
      required(pin.objectId);
    }
  }
}

export function checkStored(edge: unknown): asserts edge is StoredAssociation {
  requireKeys(edge, [
    ...fields,
    'key',
    'locator',
    'schemaVersion',
    'role',
    'primary',
    'retired',
    'aliases',
    'observation',
    'lastGood',
  ]);
  if (
    edge.schemaVersion !== 1 ||
    typeof edge.retired !== 'boolean' ||
    typeof edge.primary !== 'boolean' ||
    typeof edge.role !== 'string' ||
    !['tracking', 'informational'].includes(edge.role) ||
    (edge.primary && edge.role !== 'tracking') ||
    !Array.isArray(edge.aliases)
  )
    throw new Refused('unsupported association schema or role');
  for (const entry of [edge, ...edge.aliases]) {
    if (!plain(entry)) throw new Refused('invalid association alias');
    const locator = normalizeReference(Object.fromEntries(fields.map((key) => [key, entry[key]])));
    if (
      entry.key !== locator.key ||
      entry.url !== locator.url ||
      typeof entry.locator !== 'string' ||
      normalizeReference({ ...locatorInput(locator), url: entry.locator }).key !== locator.key
    )
      throw new Refused('association identity mismatch');
  }
}
export function locatorInput(value: Locator) {
  return Object.fromEntries(fields.map((key) => [key, value[key as keyof Locator]]));
}
export function validateEdges(edges: StoredAssociation[]) {
  const keys = new Set<string>(),
    primary = new Set<string>(),
    stable = new Map<string, string>(),
    urls = new Map<string, string>();
  for (const edge of edges) {
    checkStored(edge);
    const destination = jsonText([edge.provider, edge.instance, edge.project]);
    if (edge.primary && !edge.retired) {
      if (primary.has(destination)) throw new Refused('conflicting primary association');
      primary.add(destination);
    }
    for (const target of [edge, ...edge.aliases]) {
      if (keys.has(target.key) || urls.has(target.url))
        throw new Refused('ambiguous or reused association identity');
      keys.add(target.key);
      urls.set(target.url, target.key);
    }
    if (edge.lastGood?.objectId) {
      const key = jsonText([
        edge.instance,
        edge.provider,
        edge.lastGood.repositoryId,
        edge.objectType,
        edge.lastGood.objectId,
      ]);
      if (stable.has(key)) throw new Refused('stable object has conflicting locators; review move');
      stable.set(key, edge.key);
    }
  }
}
