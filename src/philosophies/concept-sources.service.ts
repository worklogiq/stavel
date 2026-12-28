import { placeholder } from '../artifact/role-observation.service.js';
import { headings } from '@worklogiq/mdcomposer';
import { digest, jsonText, Refused } from '../filesystem/filesystem.service.js';
import type { Distribution } from '../framework.types.js';
import { readAcceptedPhilosophyCache } from './philosophy-cache.service.js';
import { philosophyEnvelope, philosophyIncludeTarget } from './philosophy-composition.service.js';
import { readPhilosophyLock, requiredPhilosophyBytes, pinFor } from './philosophy-lock.service.js';
import { insist } from './concept-policy.service.js';
import type {
  ConceptBinding,
  ConceptSegment,
  ConceptSubject,
  GoverningResult,
  PhilosophySource,
} from './concept.types.js';

export function passage(root: string, ref: string, sha256?: string) {
  const [name, anchor] = ref.split('#');
  insist(
    !name.split('/').some((p) => p.startsWith('.') && p !== '.github'),
    'Restricted philosophy path',
  );
  const bytes = requiredPhilosophyBytes(root, name, sha256);
  const body = bytes.toString('utf8');
  let text = body;
  if (anchor) {
    const all = headings(body);
    const matches = all.filter((h) => headings(body.slice(h.start, h.end))[0]?.slug === anchor);
    insist(
      matches.length === 1 && matches[0].slug === anchor,
      'Missing or ambiguous philosophy heading: ' + ref,
    );
    const target = matches[0];
    const end = all.find((h) => h.start > target.start && h.depth <= target.depth)?.start;
    text = body.slice(target.start, end);
  }
  insist(!placeholder(text), 'Empty philosophy source: ' + ref);
  return { path: name, text, contentHash: digest(text), revision: digest(bytes) };
}

function read(root: string, distribution: Distribution, source: PhilosophySource) {
  if (source.kind === 'pack') {
    const pack = readPhilosophyLock(root).packs.find((p) => p.id === source.lock);
    insist(
      pack && pinFor(pack, source.subject).source.revision === source.revision,
      'Missing pack or stale revision',
    );
    const pin = pinFor(pack, source.subject);
    const selected = pack.selections.find((s) => s.id === source.subject);
    insist(selected, 'Pack subject is not selected');
    const { manifest } = readAcceptedPhilosophyCache(root, pack);
    const doc = manifest.documents.find((d) => d.id === selected.id)!;
    const result = passage(root, selected.target, source.sha256);
    const include = philosophyIncludeTarget(selected.target, pin.cachePath + '/' + doc.path);
    insist(
      philosophyEnvelope(result.text, include).sha256 === selected.managedSha256,
      'Selected pack region has changed',
    );
    return {
      ...result,
      revision: digest(jsonText([pin.source, pin.manifestSha256, selected, result.revision])),
    };
  }
  if (source.kind === 'framework') {
    const name = source.ref.split('#')[0];
    insist(
      name.endsWith('.philosophy.md') && distribution.catalog.assets.some((a) => a.source === name),
      'Framework guidance is not delivered by this distribution',
    );
    return passage(distribution.root, source.ref, source.sha256);
  }
  return passage(root, source.ref, source.sha256);
}

function segment(
  root: string,
  distribution: Distribution,
  binding: ConceptBinding,
): ConceptSegment {
  const { id, scope, relation, parent, source, decision } = binding;
  if (binding.role === 'governing' || relation === 'replace') {
    insist(decision, 'Missing reviewed binding decision');
    if (source && source.kind !== 'pack') insist(source.sha256, 'Missing source revision');
    if (relation === 'refine' || relation === 'replace')
      insist(decision.compatibility, 'Missing compatibility review');
  }
  if (decision) passage(root, decision.ref, decision.sha256);
  const selected = source ? read(root, distribution, source) : undefined;
  const revision = digest(jsonText({ binding, sourceRevision: selected?.revision }));
  return { id, scope, relation, parent, source, decision, ...selected, revision };
}

const specificity = (s: string) =>
  s === 'org' ? -1 : s === 'repository' ? 0 : s.split('/').length;
export function orderBindings(a: ConceptBinding, b: ConceptBinding) {
  return specificity(a.scope) - specificity(b.scope) || a.id.localeCompare(b.id, 'en');
}

export function resolveGoverning(
  root: string,
  distribution: Distribution,
  bindings: ConceptBinding[],
  scope: string,
): GoverningResult {
  const candidates = bindings.filter((b) => b.role === 'governing');
  const accepted = candidates.filter((b) => b.disposition !== 'proposed');
  const result: GoverningResult = {
    state: 'unconfigured',
    head: null,
    revision: null,
    lineage: [],
    candidates,
    findings: [],
  };
  if (!accepted.length) return result;
  let parent: ConceptBinding | undefined;
  let conflict = false;
  for (const entry of accepted) {
    if (
      parent?.scope === entry.scope ||
      entry.parent !== parent?.id ||
      entry.decision?.compatibility === 'conflicting'
    ) {
      conflict = true;
      result.findings.push(
        'Resolve competing or incompatible governing bindings with the owners: ' + entry.id,
      );
    }
    try {
      result.lineage.push(segment(root, distribution, entry));
    } catch (error) {
      result.findings.push(
        entry.id + ': ' + (error instanceof Refused ? error.message : 'Source unavailable'),
      );
    }
    parent = entry;
  }
  if (result.findings.length) result.state = conflict ? 'conflicting' : 'unavailable';
  else {
    result.state = 'effective';
    result.head = parent!.id;
    result.revision = digest(jsonText([scope, result.lineage.map((s) => s.revision)]));
  }
  return result;
}

export function resolveSubject(
  root: string,
  distribution: Distribution,
  governing: GoverningResult,
  id: string,
  bindings: ConceptBinding[],
  triggers: string[],
  omitted: boolean,
): ConceptSubject {
  const subject: ConceptSubject = {
    id,
    state: omitted ? 'omitted' : 'unavailable',
    revision: null,
    governedBy: governing.head,
    governingRevision: governing.revision,
    sources: [],
    triggers,
    findings: [],
  };
  if (omitted) {
    subject.findings.push('Explicit omission conflicts with a required concept');
    return subject;
  }
  if (!bindings.length) subject.findings.push('Missing specialist guidance for ' + id);
  let parent: ConceptBinding | undefined;
  // A supplement can follow another section at the same scope.
  // Use explicit source edges, never lexical order, to form the chain.
  const pending = bindings.slice();
  while (pending.length) {
    const index = pending.findIndex((b) => b.scope === pending[0].scope && b.parent === parent?.id);
    const [entry] = pending.splice(Math.max(0, index), 1);
    if (
      entry.parent !== parent?.id ||
      entry.decision?.compatibility === 'conflicting' ||
      (entry.relation === 'replace' && entry.scope === parent?.scope)
    ) {
      subject.state = 'conflicting';
      subject.findings.push('Resolve competing normative sources: ' + entry.id);
    }
    try {
      const current = segment(root, distribution, entry);
      if (entry.relation === 'replace')
        for (const source of subject.sources) source.displaced = true;
      subject.sources.push(current);
    } catch (error) {
      subject.findings.push(
        entry.id + ': ' + (error instanceof Refused ? error.message : 'Source unavailable'),
      );
    }
    parent = entry;
  }
  if (!subject.findings.length) {
    subject.state = 'verified';
    subject.revision = digest(jsonText(subject.sources.map((s) => s.revision)));
  }
  return subject;
}
