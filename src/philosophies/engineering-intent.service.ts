import fs from 'node:fs';
import path from 'node:path';
import {
  Refused,
  assertNoLinks,
  contained,
  digest,
  jsonText,
  repositoryFiles,
  targetRoot,
} from '../filesystem/filesystem.service.js';
import { validateCapabilityOwners } from '../artifact/capability-declaration.service.js';
import type { ResolvedRepositoryConfiguration } from '../configuration/configuration.types.js';
import { globToRegExp } from '../rules/shared.service.js';
import { checkScope, fields, insist, list, stringValue } from './concept-policy.service.js';
import type {
  ConceptOptions,
  ConceptPolicy,
  EngineeringIntent,
  SurfaceTrigger,
} from './concept.types.js';

function bounded(name: string) {
  assertNoLinks(name);
  insist(fs.existsSync(name), 'Missing intent or package record');
  const stat = fs.statSync(name);
  insist(stat.isFile() && stat.size <= 1024 * 1024, 'Expected a bounded intent or package record');
  return fs.readFileSync(name);
}

function decoded(bytes: Buffer) {
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const value = JSON.parse(text);
    const keys = (s: string) => s.replace(/"(?:[^"\\]|\\.)*"/g, '').split(':').length;
    if (keys(text) !== keys(JSON.stringify(value))) throw new Error();
    return value;
  } catch {
    throw new Refused('Invalid or ambiguous JSON input');
  }
}

function normalize(record: EngineeringIntent) {
  fields(
    record,
    [
      'schemaVersion',
      'id',
      'revision',
      'supersedes',
      'project',
      'scope',
      'owner',
      'source',
      'issuer',
      'outcome',
      'proposedSurfaces',
    ],
    'intent',
  );
  const {
    id,
    revision,
    supersedes,
    project,
    scope,
    owner,
    source,
    issuer,
    outcome,
    proposedSurfaces,
  } = record;
  insist(
    record.schemaVersion === 1 &&
      Number.isSafeInteger(revision) &&
      revision >= 1 &&
      (revision === 1 ? supersedes === undefined : supersedes === revision - 1) &&
      [id, project, scope, owner, source, issuer, outcome].every(stringValue) &&
      list(proposedSurfaces, 'intent surfaces').length &&
      proposedSurfaces.every((x) => stringValue(x) && /^[a-z][a-z0-9.-]*$/.test(x)) &&
      new Set(proposedSurfaces).size === proposedSurfaces.length,
    'Invalid or incomplete engineering intent',
  );
  checkScope(scope);
  return { ...record, proposedSurfaces: [...proposedSurfaces].sort() };
}

// Only the runner selects request history, never a request, candidate
// configuration or a display filter. A file is an assertion to compare.
export function readEngineeringIntent(
  root: string,
  options: Pick<ConceptOptions, 'intent' | 'intentRef' | 'scope'>,
) {
  if (options.intent === undefined && options.intentRef === undefined) return;
  insist(
    options.intent === undefined || options.intentRef === undefined,
    'Choose one intent file or reference',
  );
  const authority = process.env.STAVEL_INTENT_AUTHORITY;
  insist(
    authority && path.isAbsolute(authority),
    'Current request needs an external STAVEL_INTENT_AUTHORITY',
  );
  const repository = targetRoot(root);
  const file = contained(targetRoot(path.dirname(authority)), path.basename(authority));
  const relation = path.relative(repository, file);
  insist(
    path.isAbsolute(relation) || relation.startsWith('..' + path.sep),
    'Candidate cannot supply intent authority',
  );
  const store = decoded(bounded(file));
  fields(store, ['schemaVersion', 'repository', 'records'], 'intent authority');
  insist(
    store.schemaVersion === 1 && store.repository === repository,
    'Wrong intent authority repository or version',
  );
  const records = list<EngineeringIntent>(store.records, 'intent history').map(normalize);
  const asserted =
    options.intent === undefined
      ? undefined
      : normalize(decoded(bounded(path.resolve(options.intent))));
  const source = asserted?.source ?? options.intentRef;
  const selected = records.filter((r) => r.source === source);
  insist(selected.length === 1, 'Missing or ambiguous trusted intent reference');
  const intent = selected[0];
  const history = records.filter((r) => r.id === intent.id).sort((a, b) => a.revision - b.revision);
  insist(
    history.at(-1) === intent &&
      history.every(
        (r, i) =>
          r.revision === i + 1 &&
          r.project === intent.project &&
          r.scope === intent.scope &&
          r.owner === intent.owner,
      ),
    'Stale or discontinuous request revision',
  );
  insist(
    !asserted || jsonText(asserted) === jsonText(intent),
    'Intent differs from authoritative request or surface classification',
  );
  insist(!options.scope || intent.scope === options.scope, 'Intent outside requested scope');
  return { intent, historyDigest: digest(jsonText(history)) };
}

export function scopeApplies(owner: string, scope: string) {
  return (
    owner === scope ||
    owner === 'org' ||
    (owner === 'repository' && scope !== 'org') ||
    scope.startsWith(owner + '/')
  );
}

export function engineeringSurfaces(
  config: ResolvedRepositoryConfiguration,
  policy: ConceptPolicy,
  scope: string,
  intent?: EngineeringIntent,
) {
  const { root } = config;
  const surfaces: SurfaceTrigger[] = [];
  function add(
    surface: string,
    origin: SurfaceTrigger['origin'],
    source: string,
    revision: string,
  ) {
    surfaces.push({ surface, origin, source, revision });
  }
  if (intent)
    for (const surface of intent.proposedSurfaces)
      add(surface, 'proposed', intent.source, digest(jsonText(intent)));
  for (const [owner, values] of Object.entries(policy.surfaces ?? {})) {
    if (scopeApplies(owner, scope))
      for (const surface of values)
        add(surface, 'configured', owner, digest(jsonText([...values].sort())));
  }
  const repository = scope === 'repository' || scope === 'org';
  const files = repositoryFiles(root, repository ? undefined : [scope], true);
  for (const name of files) {
    if (/(?:^|\/)(?:_archive|examples|fixtures|node_modules|vendor|templates)\//.test(name))
      continue;
    if (/\.(?:jsx|tsx|vue|svelte|html)$/i.test(name))
      add('browser-ui', 'observed', name, digest(bounded(contained(root, name))));
    if (path.posix.basename(name) === 'package.json') {
      const bytes = bounded(contained(root, name));
      const parsed = decoded(bytes);
      insist(
        parsed && typeof parsed === 'object' && !Array.isArray(parsed),
        'Invalid package observation',
      );
      const revision = digest(bytes);
      if (parsed.bin) add('cli', 'observed', name, revision);
      const packages = Object.keys(parsed.dependencies ?? {});
      if (
        parsed.browser ||
        packages.some((x) => ['react-dom', 'vue', 'svelte', '@angular/core'].includes(x))
      )
        add('browser-ui', 'observed', name, revision);
      if (packages.some((x) => ['express', 'fastify', '@nestjs/core'].includes(x)))
        add('service-api', 'observed', name, revision);
    }
  }
  const owners =
    config.kind === 'absent'
      ? []
      : validateCapabilityOwners(root, config.owners, config.config, { ...config.inputs });
  for (const owner of owners) {
    const d = owner.declaration;
    if (!d || d.maturity !== 'active') continue;
    const applicable =
      repository ||
      owner.id === intent?.owner ||
      owner.id === scope ||
      scopeApplies(owner.path, scope) ||
      scopeApplies(scope, owner.path) ||
      d.owns?.some((pattern) => {
        const matches = globToRegExp(pattern);
        return (
          pattern === scope ||
          scopeApplies(scope, pattern) ||
          scopeApplies(pattern, scope) ||
          files.some((f) => matches.test(f))
        );
      });
    if (applicable)
      for (const surface of d.surfaces ?? []) add(surface, 'declared', owner.id, owner.revision);
  }
  return surfaces.sort((a, b) => jsonText(a).localeCompare(jsonText(b), 'en'));
}
