import { checkScope } from '../philosophies/concept-policy.service.js';
import {
  bounds,
  compare,
  fields,
  hash,
  identifier,
  list,
  nonempty,
  requireData,
  revision,
  version,
} from './release-data.service.js';

export const releaseFile = 'config/changes.catalog.json';
export const publisher = '@worklogiq/stavel';
const routes = {
  configuration: ['config.explain', 'migrate.plan'],
  distribution: ['skills.inspect', 'changes'],
  markdown: ['docs.help', 'check'],
  navigation: ['navigation.check'],
  artifacts: ['artifacts.list'],
  philosophies: ['philosophies.resolve', 'philosophies.status'],
  work: ['work.list'],
  tracking: ['context.resolve', 'config.explain'],
  packet: ['packet.diagnose'],
  context: ['context.resolve'],
};
type Owner = keyof typeof routes;
export interface ReleaseFacts {
  scope: string;
  setup: 'legacy' | 'partial' | 'existing' | 'unknown' | 'fresh';
  use: 'engineering' | 'checks-only';
  baseline: string;
  schema: number;
  philosophies: boolean;
  packs: boolean;
  external: boolean;
  legacyLint: boolean;
  surface: string[];
}
export type Clause = Partial<{
  [K in keyof ReleaseFacts]: string | boolean | number | (string | boolean | number)[];
}>;
type Link = string | { id: string; revision: number };
export interface ReleaseEntry {
  id: string;
  revision: number;
  introduced: string;
  targetRange: string;
  fromRange?: string;
  kind:
    | 'capability'
    | 'decision'
    | 'behavior'
    | 'deprecation'
    | 'migration'
    | 'security'
    | 'distribution';
  title: string;
  why: string;
  before: string;
  after: string;
  cost: string;
  owner: Owner;
  affects: Owner[];
  when: Clause | Clause[];
  action: 'optional' | 'required' | 'information';
  compatibility: 'additive' | 'compatible' | 'breaking';
  docs: string[];
  questions?: string[];
  options?: { id: string; route: string }[];
  recommend?: string;
  requires?: Link[];
  supersedes?: Link[];
  replaces?: Link;
  enforcement?: 'configuration.reader' | 'migration.plan';
  migration?: {
    transition: 'baseline.upgrade';
    operation: 'apply';
    verify: 'verify';
    recover: 'rollback';
  } | null;
}
export interface ReleaseCatalog {
  schemaVersion: 1;
  source: string;
  revision: number;
  target: string;
  supportedFrom: string;
  changes: ReleaseEntry[];
}
export const linkId = (v: Link) => (typeof v === 'string' ? v : v.id);
export const clauses = (entry: ReleaseEntry) =>
  Array.isArray(entry.when) ? entry.when : [entry.when];
export const predecessors = (e: ReleaseEntry) =>
  [...(e.supersedes ?? []), ...(e.replaces ? [e.replaces] : [])].map(linkId);
export const needs = (e: ReleaseEntry) => (e.requires ?? []).map(linkId);
export function semantics(entry: ReleaseEntry) {
  const { title, why, before, after, cost, docs, ...meaning } = entry;
  return hash(meaning);
}
export function validateClause(c: Clause) {
  fields(c, 'scope setup use baseline schema philosophies packs external legacyLint surface');
  for (const [key, v] of Object.entries(c)) {
    const values = Array.isArray(v) ? v : [v];
    requireData(list(values) && values.length);
    for (const value of values) {
      if (key === 'scope') {
        requireData(nonempty(value));
        checkScope(value);
      } else if (key === 'setup')
        requireData(
          ['legacy', 'partial', 'existing', 'fresh'].includes(String(value)) &&
            typeof value === 'string',
        );
      else if (key === 'use') requireData(value === 'engineering' || value === 'checks-only');
      else if (key === 'schema') requireData(revision(value));
      else if (key === 'baseline')
        requireData(nonempty(value) && /^[a-z0-9.-]+@[1-9]\d*$/.test(value));
      else if (key === 'surface') requireData(identifier(value));
      else requireData(typeof value === 'boolean');
    }
  }
}
export function matches(c: Clause, facts: Partial<ReleaseFacts>) {
  let state: 'yes' | 'unknown' = 'yes';
  for (const [name, v] of Object.entries(c)) {
    const fact = facts[name as keyof ReleaseFacts];
    if (fact === undefined || fact === 'unknown') state = 'unknown';
    else if (
      !(Array.isArray(v) ? v : [v]).some((x) =>
        Array.isArray(fact) ? typeof x === 'string' && fact.includes(x) : x === fact,
      )
    )
      return 'no';
  }
  return state;
}
function links(refs: Link[], byId: Map<string, ReleaseEntry>) {
  requireData(list(refs));
  const result = refs.map((link) => {
    if (typeof link !== 'string') {
      fields(link, 'id revision');
      requireData(revision(link.revision));
    }
    const id = linkId(link),
      target = byId.get(id);
    requireData(
      target && (typeof link === 'string' || target.revision >= link.revision),
      'missing release prerequisite',
    );
    return id;
  });
  requireData(list(result));
  return result;
}
export interface CatalogReferences {
  target: string;
  docs: Set<string>;
  questions: Set<string>;
}
export function validateCatalog(
  data: ReleaseCatalog,
  refs: CatalogReferences,
  prior?: ReleaseCatalog,
) {
  fields(data, 'schemaVersion source revision target supportedFrom changes');
  requireData(
    data.schemaVersion === 1 &&
      data.source === publisher &&
      revision(data.revision) &&
      data.target === refs.target &&
      list(data.changes, 4096),
    'unsupported release catalog',
  );
  version(data.target);
  const range = bounds(data.supportedFrom);
  requireData(compare(range.start, data.target) <= 0);
  const byId = new Map<string, ReleaseEntry>();
  for (const e of data.changes) {
    fields(
      e,
      'id revision introduced targetRange fromRange kind title why before after cost owner affects ' +
        'when action compatibility docs questions options recommend requires supersedes replaces enforcement migration',
    );
    requireData(
      identifier(e.id) && !byId.has(e.id) && revision(e.revision),
      'duplicate or invalid release identity',
    );
    byId.set(e.id, e);
    requireData(
      compare(e.introduced, data.target) <= 0 &&
        compare(e.introduced, bounds(e.targetRange).end) < 0,
    );
    if (e.fromRange !== undefined) {
      const origin = bounds(e.fromRange);
      requireData(compare(origin.start, range.start) >= 0 && compare(origin.end, range.end) <= 0);
    }
    requireData(
      [
        'capability',
        'decision',
        'behavior',
        'deprecation',
        'migration',
        'security',
        'distribution',
      ].includes(e.kind) &&
        ['optional', 'required', 'information'].includes(e.action) &&
        ['additive', 'compatible', 'breaking'].includes(e.compatibility),
    );
    requireData([e.title, e.why, e.before, e.after, e.cost].every(nonempty));
    requireData(
      identifier(e.owner) &&
        Object.hasOwn(routes, e.owner) &&
        list(e.affects) &&
        e.affects.length &&
        e.affects.every((o) => identifier(o) && Object.hasOwn(routes, o)),
    );
    requireData(
      list(e.docs) && e.docs.length && e.docs.every((d) => refs.docs.has(d)),
      'missing packaged release reference',
    );
    requireData(
      e.questions === undefined ||
        (list(e.questions) && e.questions.every((q) => refs.questions.has(q))),
    );
    requireData(
      (e.requires === undefined || list(e.requires)) &&
        (e.supersedes === undefined || list(e.supersedes)),
    );
    const tests = clauses(e);
    requireData(list(tests) && tests.length);
    tests.forEach(validateClause);
    const ids = new Set<string>();
    requireData(e.options === undefined || list(e.options));
    for (const o of e.options ?? []) {
      fields(o, 'id route');
      requireData(
        identifier(o.id) &&
          !ids.has(o.id) &&
          routes[e.owner].includes(o.route) &&
          e.action !== 'information',
        'unsupported release route',
      );
      ids.add(o.id);
    }
    requireData(e.recommend === undefined || ids.has(e.recommend));
    if (e.migration != null) {
      fields(e.migration, 'transition operation verify recover');
      requireData(
        e.kind === 'migration' &&
          e.owner === 'configuration' &&
          e.migration.transition === 'baseline.upgrade' &&
          e.migration.operation === 'apply' &&
          e.migration.verify === 'verify' &&
          e.migration.recover === 'rollback' &&
          e.options?.some((o) => o.route === 'migrate.plan'),
      );
    }
    if (e.action === 'required') {
      requireData(
        e.owner === 'configuration' &&
          ((e.kind === 'migration' && e.enforcement === 'migration.plan' && e.migration) ||
            (e.kind === 'deprecation' &&
              e.enforcement === 'configuration.reader' &&
              tests.every((c) => c.legacyLint === true))),
        'no enforced owner rule',
      );
    } else requireData(!e.enforcement);
  }
  // Validate once, then reuse dependency order for every projection, including skipped releases.
  const consumers = new Map<string, string[]>(),
    counts = new Map<string, number>(),
    replaced = new Set<string>();
  for (const e of data.changes) {
    const old = links(
      [...(e.supersedes ?? []), ...(e.replaces !== undefined ? [e.replaces] : [])],
      byId,
    );
    for (const id of old) {
      requireData(
        !replaced.has(id) && compare(byId.get(id)!.introduced, e.introduced) <= 0,
        'conflicting replacement',
      );
      replaced.add(id);
    }
    const required = links(e.requires ?? [], byId);
    for (const id of required) {
      const dep = byId.get(id)!;
      requireData(
        compare(dep.introduced, e.introduced) <= 0,
        'release prerequisite is newer than its dependent',
      );
    }
    const deps = new Set([...old, ...required]);
    counts.set(e.id, deps.size);
    for (const id of deps) {
      if (!consumers.has(id)) consumers.set(id, []);
      consumers.get(id)!.push(e.id);
    }
  }
  const ordered = data.changes.filter((e) => !counts.get(e.id));
  for (let i = 0; i < ordered.length; i++)
    for (const id of consumers.get(ordered[i].id) ?? []) {
      const n = counts.get(id)! - 1;
      counts.set(id, n);
      if (!n) ordered.push(byId.get(id)!);
    }
  requireData(ordered.length === byId.size, 'cyclic release graph');
  if (prior) {
    requireData(
      prior.source === data.source &&
        data.revision >= prior.revision &&
        compare(data.target, prior.target) >= 0,
    );
    if (data.revision === prior.revision)
      requireData(
        data.changes.length === prior.changes.length && data.supportedFrom === prior.supportedFrom,
      );
    for (const old of prior.changes) {
      const current = byId.get(old.id);
      requireData(
        current &&
          current.revision >= old.revision &&
          (current.revision === old.revision
            ? semantics(current) === semantics(old)
            : data.revision > prior.revision),
        'conflicting or removed release revision',
      );
    }
  }
  return ordered;
}
