import { hash, compare, includes } from './release-data.service.js';
import {
  clauses,
  matches,
  needs,
  predecessors,
  semantics,
  type ReleaseCatalog,
  type ReleaseEntry,
  type ReleaseFacts,
} from './release-catalog.service.js';
import type { ReviewEvent } from './release-history.service.js';

export interface ReleaseEvidence {
  pinnedBaseline?: string;
  scope: string;
  origin: string | null;
  facts: Partial<ReleaseFacts>;
  events: ReviewEvent[];
  configured: Record<string, boolean | undefined>;
  blockers: Record<string, string[]>;
}
type Applicability = 'yes' | 'no' | 'unknown';
export function projectRelease(
  catalog: ReleaseCatalog,
  ordered: ReleaseEntry[],
  evidence: ReleaseEvidence,
) {
  const { scope, origin, facts, events } = evidence;
  const supported =
    origin && includes(catalog.supportedFrom, origin) && compare(origin, catalog.target) <= 0;
  const tips = new Map<string, ReviewEvent[]>();
  for (const ev of events)
    if (ev.tip && ev.scope === scope) {
      if (!tips.has(ev.item.id)) tips.set(ev.item.id, []);
      tips.get(ev.item.id)!.push(ev);
    }
  const meanings = new Map(ordered.map((e) => [e.id, semantics(e)]));
  const superseded = new Map<string, string>(),
    ready = new Set<string>();
  const rows = ordered.map((e) => {
    const tests = clauses(e);
    const results = tests.map((c) => matches(c, facts));
    const reasons: string[] = [],
      blockers = [...(evidence.blockers[e.id] ?? [])];
    let applicable: Applicability = results.includes('yes')
      ? 'yes'
      : results.includes('unknown')
        ? 'unknown'
        : 'no';
    if (!includes(e.targetRange, catalog.target)) {
      applicable = 'no';
      reasons.push('outside-target');
    }
    if (e.fromRange) {
      if (facts.setup === 'fresh' || (supported && !includes(e.fromRange, origin!))) {
        applicable = 'no';
        reasons.push('outside-origin');
      } else if (!supported && applicable !== 'no' && e.fromRange !== catalog.supportedFrom) {
        applicable = 'unknown';
        reasons.push('uncertain-origin');
      }
    }
    reasons.push(
      applicable === 'yes'
        ? 'selected-facts'
        : applicable === 'no'
          ? 'excluded'
          : 'incomplete-evidence',
    );
    if (applicable === 'yes') for (const old of predecessors(e)) superseded.set(old, e.id);
    const relevant = Object.fromEntries(
      [...new Set(tests.flatMap(Object.keys))].map((k) => {
        const v = facts[k as keyof ReleaseFacts];
        // Hash only the memberships consulted, never unrelated selected values.
        return [
          k,
          Array.isArray(v)
            ? v
                .filter((f) => tests.some((c) => [c[k as keyof ReleaseFacts]].flat().includes(f)))
                .sort()
            : (v ?? null),
        ];
      }),
    );
    const semantic = meanings.get(e.id)!;
    const prerequisites = needs(e).map((id) => ({ id, semantics: meanings.get(id) }));
    const basis = hash({ semantics: semantic, scope, facts: relevant, applicable, prerequisites });
    for (const id of needs(e)) if (!ready.has(id)) blockers.push('unresolved-prerequisite:' + id);
    if (applicable === 'unknown') blockers.push('inspect-applicability');
    if (e.action === 'required' && applicable !== 'no')
      blockers.push(e.migration ? 'migration-required' : 'owner-check-required');
    const current = tips.get(e.id) ?? [];
    const prior = current.length === 1 ? current[0].item : undefined;
    const revisit = prior?.revisit;
    const due =
      revisit &&
      ('fromVersion' in revisit
        ? compare(catalog.target, revisit.fromVersion) >= 0
        : matches(revisit, facts) !== 'no');
    const settled =
      !!prior &&
      prior.revision === e.revision &&
      prior.basis === basis &&
      !due &&
      e.action !== 'required';
    if (current.length > 1) blockers.push('conflicting-decisions');
    if (prior)
      reasons.push(
        settled
          ? 'settled'
          : due
            ? 'revisit'
            : e.action === 'required'
              ? 'required-safeguard'
              : 'changed-basis',
      );
    const configured = evidence.configured[e.id] ?? null;
    if (prior?.decision === 'adopt' && settled && !configured) blockers.push('adoption-unverified');
    // Only a verified forward pin of this exact profile discharges an old
    // baseline-only conversion. An unrelated exclusion is not completion.
    const priorPin =
      tests.length === 1 && Object.keys(tests[0]).length === 1 ? tests[0].baseline : undefined;
    if (
      e.action === 'required' &&
      e.migration?.transition === 'baseline.upgrade' &&
      typeof priorPin === 'string' &&
      evidence.pinnedBaseline &&
      evidence.pinnedBaseline === facts.baseline &&
      applicable === 'no' &&
      includes(e.targetRange, catalog.target) &&
      !reasons.includes('outside-origin')
    ) {
      const [profile, version] = priorPin.split('@');
      const [current, actual] = evidence.pinnedBaseline.split('@');
      if (
        profile === current &&
        Number.isSafeInteger(Number(actual)) &&
        Number(actual) > Number(version)
      )
        reasons.push('baseline-advanced');
    }
    if ((applicable === 'yes' || reasons.includes('baseline-advanced')) && !blockers.length)
      ready.add(e.id);
    return {
      ...e,
      source: catalog.source,
      scope,
      semantics: semantic,
      basis,
      facts: relevant,
      available: includes(e.targetRange, catalog.target),
      applicable,
      decision: prior?.decision ?? (current.length ? 'conflict' : 'unreviewed'),
      tips: current.map((t) => t.event).sort(),
      settled,
      reviewedOption: prior?.option,
      progress:
        prior?.decision !== 'adopt'
          ? 'not-requested'
          : !settled
            ? 'reassess'
            : configured
              ? 'configured-unverified'
              : 'intended',
      configured,
      activation: configured === false ? 'inactive' : 'unknown',
      verification: 'unknown',
      authority: 'separate-owner-approval',
      reasons,
      blockers,
      supersededBy: null as string | null,
      recommended: !!e.recommend && applicable === 'yes' && !settled,
      pending: applicable !== 'no' && (!settled || !!blockers.length),
    };
  });
  for (const row of rows) {
    const to = superseded.get(row.id);
    if (!to) continue;
    row.supersededBy = to;
    if (row.action !== 'required') {
      row.recommended = false;
      row.pending = false;
      row.reasons.push('superseded');
    } else row.reasons.push('retain-required-step');
  }
  return rows;
}
