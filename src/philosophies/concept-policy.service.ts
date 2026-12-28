import { Refused, relativeName } from '../filesystem/filesystem.service.js';
import type { ConceptDefinition, ConceptPolicy } from './concept.types.js';

function concept(
  id: string,
  question: string,
  surface?: string,
  requires: string[] = [],
): ConceptDefinition {
  return { id, version: 1, question, ...(surface ? { when: { surface } } : {}), requires };
}

// IDs describe questions. A trigger or a publisher's related link never
// selects a document, changes enforcement, or supplies its own approval.
const catalog: ConceptDefinition[] = [
  concept('ownership', 'Which boundary owns the change?', 'capability'),
  concept('product.intent', 'Which product outcome must remain true?', 'product'),
  concept('architecture', 'Which mechanisms, invariants and dependencies must be preserved?'),
  concept('naming', 'Which source and documentation conventions apply?'),
  concept('code.standards', 'Which stack-specific conventions govern this implementation?'),
  concept('code.quality', 'What makes the result maintainable?'),
  {
    ...concept(
      'backend.api',
      'Which service contract and failure behavior must callers rely on?',
      'service-api',
      ['architecture', 'testing'],
    ),
    aliases: ['api.backend'],
    recommends: ['observability'],
    related: ['ui.frontend'],
  },
  concept('data.persistence', 'How are data changes verified and reversed?', 'persistence', [
    'testing',
  ]),
  concept('security', 'Which trust boundaries need protection?', 'security'),
  concept('security.authorization', 'Where are access and denial verified?', 'protected-endpoint', [
    'security',
    'testing',
  ]),
  concept('privacy', 'What may be retained, logged or disclosed?', 'personal-data'),
  concept('verification', 'Which observations establish the claim?', 'verification'),
  concept('testing', 'Which independent checks cover the actual behavior?', 'testing'),
  concept('accessibility', 'Can people use the interface with assistive technology?', 'browser-ui'),
  concept('ui.frontend', 'What interaction and failure states are required?', 'browser-ui', [
    'accessibility',
  ]),
  concept('cli', 'Which command, output and service contracts apply?', 'cli', ['testing']),
  concept('documentation', 'Which audiences and guidance are affected?', 'documentation'),
  concept('observability', 'How are failures diagnosed safely?', 'service'),
  concept('tooling', 'Which qualified existing tool can satisfy this need?', 'tooling'),
  concept('collaboration', 'Which collaboration and review obligations apply?', 'collaboration'),
  concept('infrastructure', 'What must be reproducible and reversible?', 'infrastructure'),
  concept('distribution', 'Which dependencies and rights accompany delivery?', 'distribution'),
  concept('release', 'What evidence qualifies the exact candidate?', 'release', ['distribution']),
];

export function insist(value: unknown, message: string): asserts value {
  if (!value) throw new Refused(message);
}
export function fields(value: unknown, allowed: string[], label: string) {
  insist(
    value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      Object.keys(value).every((k) => allowed.includes(k)),
    'Unsupported ' + label + ' fields',
  );
}
export function stringValue(x: unknown): x is string {
  return typeof x === 'string' && !!x.trim() && x.length <= 4096 && !/[\x00-\x1f]/.test(x);
}
export function list<T>(x: T[] | undefined, label: string): T[] {
  if (x === undefined) return [];
  insist(Array.isArray(x) && x.length <= 512, 'Invalid or excessive ' + label);
  return x;
}
function id(x: unknown) {
  insist(
    stringValue(x) && /^[a-z][a-z0-9-]*(?:\.[a-z][a-z0-9-]*)*$/.test(x),
    'Invalid concept identity or version',
  );
}
export function checkScope(x: string) {
  insist(stringValue(x) && relativeName(x) === x && !/[?#*]/.test(x), 'Invalid philosophy scope');
  return x;
}
function pin(value: unknown) {
  insist(typeof value === 'string' && /^[0-9a-f]{64}$/.test(value), 'Expected exact SHA-256');
}
function locator(ref: string) {
  insist(
    stringValue(ref) && /^[^#?]+\.md(?:#[^#?]+)?$/i.test(ref),
    'Expected a Markdown source or section',
  );
  const name = ref.split('#')[0];
  insist(relativeName(name) === name, 'Invalid philosophy locator');
}

export function conceptCatalog(policy: ConceptPolicy) {
  const definitions = new Map<string, ConceptDefinition>();
  const aliases = new Map<string, string>();
  const extra = list(policy.extensions, 'concept extensions');
  for (const d of [...catalog, ...extra]) {
    fields(
      d,
      [
        'id',
        'version',
        'question',
        'owner',
        'aliases',
        'when',
        'requires',
        'recommends',
        'related',
      ],
      'concept',
    );
    id(d.id);
    if (extra.includes(d))
      insist(
        /^custom\.[^.]+\..+/.test(d.id) && stringValue(d.owner),
        'Custom concept requires publisher and owner',
      );
    insist(d.version === 1 && stringValue(d.question), 'Unsupported concept version or question');
    if (d.when !== undefined) {
      fields(d.when, ['surface'], 'trigger');
      id(d.when.surface);
    }
    for (const name of [d.id, ...list(d.aliases, 'concept aliases')]) {
      id(name);
      insist(!aliases.has(name), 'Duplicate or shadowed concept identity: ' + name);
      aliases.set(name, d.id);
    }
    definitions.set(d.id, d);
  }
  const canonical = (key: string) => {
    const resolved = aliases.get(key);
    if (!resolved) throw new Refused('Unknown concept or incompatible version: ' + key);
    return resolved;
  };
  const seen = new Set<string>();
  const visit = (key: string, stack: string[]) => {
    const name = canonical(key);
    if (seen.has(name)) return;
    insist(!stack.includes(name), 'Mandatory concept cycle: ' + [...stack, name].join(' -> '));
    const d = definitions.get(name)!;
    for (const dep of list(d.requires, 'prerequisites')) visit(dep, [...stack, name]);
    for (const dep of [...list(d.related, 'related'), ...list(d.recommends, 'recommendations')])
      canonical(dep);
    seen.add(name);
  };
  for (const name of definitions.keys()) visit(name, []);
  return { definitions, canonical };
}

export function validateConceptPolicy(value: unknown): asserts value is ConceptPolicy {
  fields(
    value,
    [
      'schemaVersion',
      'project',
      'mode',
      'extensions',
      'baseline',
      'surfaces',
      'bindings',
      'omissions',
      'findings',
    ],
    'concept policy',
  );
  const p = value as ConceptPolicy;
  insist(
    p.schemaVersion === 1 && (p.mode === undefined || p.mode === 'warn' || p.mode === 'enforce'),
    'Unsupported concept policy',
  );
  if (p.project !== undefined) insist(stringValue(p.project), 'Invalid concept project');
  const { canonical } = conceptCatalog(p);
  for (const name of list(p.baseline, 'baseline')) canonical(name);
  if (p.surfaces !== undefined) {
    insist(
      p.surfaces && typeof p.surfaces === 'object' && !Array.isArray(p.surfaces),
      'Invalid scoped surfaces',
    );
    for (const [scope, names] of Object.entries(p.surfaces)) {
      checkScope(scope);
      for (const name of list(names, 'surfaces')) id(name);
    }
  }
  const ids = new Set<string>();
  for (const entry of list(p.bindings, 'bindings')) {
    fields(
      entry,
      [
        'schemaVersion',
        'id',
        'role',
        'scope',
        'concept',
        'relation',
        'parent',
        'source',
        'decision',
        'disposition',
      ],
      'philosophy binding',
    );
    insist(
      entry.schemaVersion === undefined || entry.schemaVersion === 1,
      'Unsupported binding version',
    );
    id(entry.id);
    checkScope(entry.scope);
    insist(!ids.has(entry.id), 'Duplicate binding identity: ' + entry.id);
    ids.add(entry.id);
    insist(
      entry.disposition === undefined ||
        entry.disposition === 'proposed' ||
        entry.disposition === 'accepted',
      'Invalid binding disposition',
    );
    const governing = entry.role === 'governing';
    if (governing)
      insist(
        entry.concept === undefined && ['bind', 'inherit', 'refine'].includes(entry.relation),
        'Unsupported governing relation',
      );
    else {
      insist(
        entry.role === 'subject' &&
          entry.concept &&
          ['bind', 'replace', 'supplement'].includes(entry.relation),
        'Invalid subject binding',
      );
      canonical(entry.concept);
    }
    if (entry.relation !== 'bind') id(entry.parent);
    else insist(entry.parent === undefined, 'Root binding cannot name a parent');
    const src = entry.source;
    if (entry.relation === 'inherit')
      insist(src === undefined, 'Inheritance cannot replace its source');
    else {
      insist(src, 'Missing philosophy source');
      if (src.kind === 'pack') {
        fields(src, ['kind', 'lock', 'subject', 'revision', 'sha256'], 'pack source');
        insist(
          stringValue(src.lock) &&
            stringValue(src.subject) &&
            typeof src.revision === 'string' &&
            /^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(src.revision),
          'Pack source requires an immutable revision',
        );
      } else {
        fields(src, ['kind', 'ref', 'sha256'], 'philosophy source');
        insist(src.kind === 'local' || src.kind === 'framework', 'Unknown philosophy source');
        locator(src.ref);
      }
      if (src.sha256 !== undefined) pin(src.sha256);
    }
    if (entry.decision !== undefined) {
      fields(entry.decision, ['ref', 'sha256', 'compatibility'], 'philosophy decision');
      locator(entry.decision.ref);
      pin(entry.decision.sha256);
      if (entry.decision.compatibility !== undefined)
        insist(
          ['compatible', 'conflicting'].includes(entry.decision.compatibility),
          'Unknown compatibility decision',
        );
    }
  }
  for (const omit of list(p.omissions, 'omissions')) {
    fields(omit, ['id', 'scope', 'reason', 'concepts'], 'omission');
    id(omit.id);
    checkScope(omit.scope);
    insist(
      stringValue(omit.reason) && list(omit.concepts, 'omitted concepts').length,
      'Require attributable omission',
    );
    omit.concepts.forEach(canonical);
  }
  for (const f of list(p.findings, 'findings')) {
    fields(
      f,
      [
        'scope',
        'subject',
        'subjectRevision',
        'governingRevision',
        'subjectResult',
        'observation',
        'evidence',
        'nextAction',
      ],
      'alignment finding',
    );
    checkScope(f.scope);
    canonical(f.subject);
    pin(f.subjectRevision);
    pin(f.governingRevision);
    fields(f.evidence, ['ref', 'sha256'], 'alignment evidence');
    locator(f.evidence.ref);
    pin(f.evidence.sha256);
    insist(
      ['met', 'unmet', 'unknown'].includes(f.subjectResult) &&
        stringValue(f.observation) &&
        stringValue(f.nextAction),
      'Invalid alignment evidence',
    );
  }
}
