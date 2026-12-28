# Release evolution and adoption continuity

<!-- mdcomposer:meta
title: "Release evolution and adoption continuity"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-26
-->

Proposed amendment to the [engineering foundation](../framework/engineering-foundation.design.md).
Independent review and acceptance pending. Commands, schema additions and versions below
are examples for qualification. No current release, writer compatibility or enforcement
claim follows. [Acceptance cases and PLAN impact](../framework/foundation-qualification.test-plan.md#release-evolution-qualification)
remain separate from publication.

## What already answers each question

At 3de7a68, start with the actual executable and target. Resolve the committed entrypoint
before defaults. Preserve the constitution, applicable policy hierarchy, scoped choices,
mandatory safeguards and operation-specific authority. Neither guidance nor review
history is an input layer that can override them.

| Question | Evidence and extension point |
| --- | --- |
| What is running? | In src/distribution, locateDistribution validates assets, reads default.profile and decisions and prefers VERSION over package.json with a legacy fallback. A label alone, especially a fallback, cannot prove origin. Use [exact artifact and host comparisons](operational-safeguards.design.md). Report runtime version, source kind, distribution content digest and trust independently of declared package, installed skill version and bytes, observed loaded session identity and freshness. Relocation changes lookup, never proves a reload. |
| What was installed? | planning/adoption-manifest.service records .stavel.json format 2/3, framework_version, profile_version, track and hashes. Inspection and initializationReadiness distinguish partial setup and drift. Init can coordinate repository alignment and skills. Current update refreshes saved managed skills. Use skills inspect and the managed plan and recovery routes. None establishes repository review. |
| Which rules apply? | configuration/repository-configuration.service resolves pinned or packaged baseline, provenance and baselineUpgrade. Keep selected profile revision and digest, effective scoped overrides, config schema and reader support separate. Compare upgrade candidates without switching. Only explicit baseline migration can replace a pin. |
| What is missing? | [Alignment](../configuration/engineering-context.design.md#configuration-alignment) extends inspection, v1 decisions.catalog, answer applicability, config explain and doctor diagnostics. Report effective catalog version and digest plus question semantics independently of package and baseline. artifacts.catalog owns document responsibilities and assets.catalog owns portable delivery. Neither describes release transitions. |
| What principles apply? | [Concept resolution](../../capabilities/cli/philosophies/concept-resolution.design.md) owns effective lineage. Manifest validation, scoped profile selection and philosophy-lock own source, revisions, omissions and composition. A release can point there without becoming an authority. |
| What actually happened? | Use migrate plan, checked applyPlan, verifyPlan, writer locks, snapshots, journal, resume and rollback, or the specialized skill, pack and work equivalents. Doctor diagnoses and offers repair preview. Use existing work and [evidence continuity](../../capabilities/cli/work-management/evidence-continuity.design.md) references where present. No native work prerequisite for external-only use. |
| What changed for users? | [0.4.0](../../../../public/release-0-4-0.overview.md) and [qualification](npm-release.design.md) distinguish release narrative from artifact evidence. A changelog cannot answer applicability. Comparing only question versions misses behavioral changes without questions. A service polling releases would add connectivity, privacy and availability costs. |

## Distribution contract

Add one versioned data asset alongside the packaged definitions. Include it by explicit
asset and packaging selection wherever the evaluator runs. No adopter copy, per-feature
detector, independent capability clock or new registry of current configuration.
The publisher owns supported source ranges, cumulative transitions and reader compatibility.
The existing release comparison must check each supported origin against the candidate,
including intervening releases and supported maintenance lines.

```json
{
  "schemaVersion":1,"source":"@worklogiq/stavel","revision":7,
  "target":"0.8.0","supportedFrom":">=0.4.0 <0.9.0",
  "changes":[{
    "id":"philosophy.governing","revision":1,"introduced":"0.7.0",
    "targetRange":">=0.7.0 <0.9.0","kind":"capability",
    "title":"Use an existing engineering charter",
    "why":"Review tradeoffs against a single applicable intent.",
    "before":"Independent subject guidance","after":"Optional governing lineage",
    "owner":"philosophies","affects":["philosophies"],
    "when":{"selected":"philosophies","scope":"repository"},
    "requires":[],"questions":["philosophies.governing"],
    "action":"optional","recommend":"bind",
    "options":[{"id":"bind","route":"config.edit"}],
    "compatibility":"additive","migration":null,"supersedes":[],
    "docs":["guides/governing"],"verify":"context.resolve","recover":"config.restore"
  }]
}
```

Illustrative future question, document and route IDs require real packaged targets
before shipment. Envelope target is the producing version. Use canonical SemVer
comparisons, inclusive lower and exclusive upper bounds, explicit prerelease support
only. supportedFrom covers **origin** versions for this target. Optional fromRange
narrows it per transition. targetRange selects applicable destination versions.
Current use and stored schema can require action even on the same version.
Use capability (including enhancements, workflow, docs, philosophy and integration),
decision, behavior (including defaults), deprecation, migration, security and
distribution. Represent breaking impact with compatibility, optional replacement
with replaces, and obsolete guidance with supersedes. Affected setting paths and
subjects are references. Description and recommendation never select a value.

* Key by stable publisher lineage, id and positive integer semantic revision. Never
  recycle ids. Increment the catalog revision for changed membership or semantics.
  Revise an entry when obligation, options, impact, applicability, dependencies,
  route guarantees or meaning change. Editorial corrections change exact bytes only.
  Compare normalized semantic fields and independently review prose against retained
  releases. Reject conflicting same-revision semantics, regressions on a line and
  ambiguous cross-line revisions. A publisher name alone cannot establish provenance.
* Only allow closed, typed data. Require identity, range, kind, title, why, before,
  after, owner, impacts, when, action, compatibility and docs. Empty dependencies,
  questions, options and relations mean none. Require verifiable preconditions,
  verification and recovery references for effects. A required migration must name
  the supported transition and affected operation. Required action needs an
  independently enforced owner rule. Reject unknown references, duplicate keys,
  invalid scopes, impossible ranges, relation or prerequisite cycles, conflicting
  replacements and unresolved routes. Resolve requires and supersedes within source
  to stable ids with optional minimum revision. Validate retired ids via retained
  summaries. Do not infer dependency from prose.
* Match only enumerated owner facts (selection, scope, baseline, schema, use,
  surface, question, subject or control state) by equality or bounded membership,
  conjunctively. Alternatives use a flat list of clauses. Missing evidence yields
  unknown unless a known false condition excludes the clause. Any true clause wins.
  Never evaluate supplied expressions, paths, URLs, commands, plugins or prompts.
  Built-in routes resolve to supported owner operations with fixed input types and
  separate authorization. Treat text as untrusted, escape rendering and redact output.
* Initial qualification limits per assessment are 4 MiB aggregate declarations,
  4096 entries, depth 12, 32 references or clauses per list and 4096 UTF-8 bytes
  per string. Bound parsing before allocation, graph traversal by unique nodes and
  edges, and repository reads by context budgets. On overflow or unsupported input
  report incomplete with source and recovery. No truncation into a successful review.
  Missing optional guidance cannot suppress owner compatibility checks.

## Resolve a review

1. Inspect local sources, target identity, scope and supported reader and writer
   matrix. Distinguish installation origin from latest evaluated and reviewed sets.
   Use actual schema and use evidence ahead of version hints. If origin or coverage
   is uncertain, compare all plausible supported paths. Report uncertainty where
   outcomes differ, block dependent writes and offer inspection or a supported
   bridge. Missing history never implies either fresh setup or blanket acceptance.
2. Compare current material keys with explicit decisions. For each applicable scope
   resolve replacements first, showing their predecessors in history. Suppress an
   obsolete recommendation only where its successor covers the obligation. Carry
   unresolved prerequisites forward, including every mandatory intermediate data
   conversion. Order those via existing migration plans. Refuse ambiguous or missing
   paths. A direct supported conversion can skip obsolete instructions. A new
   identity does not inherit adoption. A pinned baseline can leave an option
   available but blocked pending explicit baseline change.
3. Join [configuration status](../configuration/engineering-context.design.md#configuration-alignment)
   with actual capability evidence, scoped pre-edit intent and current surfaces.
   Re-evaluate on changed facts even without a package change. Report capability,
   applicability (yes, no, unknown), recommendation, obligation, review decision,
   configuration, activation, verification and blockers independently. Include
   reason codes, source references, required authority, outstanding steps and evidence
   freshness. Derived inapplicable, superseded, migration-required or blocked states
   cannot erase intent. Verified requires a current owner check of actual behavior.
4. New bootstrap uses current definitions and ordinary setup choices. In its checked
   preview identify precisely which current entries were presented, settled by
   explicit answers or left pending. Record only authorized coverage. Suppress
   historical deltas for proven new installations. Keep optional current choices
   discoverable. Partial initialization resumes from actual evidence. For a legacy
   repository offer one current alignment review with unknown prior coverage.
   Never synthesize decisions from the installed version.

## Shared decisions and local observations

Use the resolved decisions topic, with a checked opt-in schema 2 retaining the
existing decisions array and scoped question metadata. Give it one optional
`reviewRef` to a contained, unique repository-relative configuration document
(the example below), resolved by the same ownership and path checks. This is
the lazy history of that topic, with no policy overlay or separate registry.
For example, a v2 decisions topic may reference `change-reviews.config.json`
relative to the configuration root. Validate that path even without loading
the target. Introduce the reference and its target in one checked migration on
first authorized review preservation. Question metadata alone needs no history.
Keep its path stable. Ordinary writers preserve the reference and history.
Read and validate history only for discovery, review and operations that consume
or could replace it. Missing or corrupt history means unknown review, never a
policy reset. Refuse affected writes and recover the original from trusted evidence.
This extra file avoids imposing a growing log on every startup. At this revision
repository-configuration.service eagerly reads every topic and
configuration-serialization.service reconstructs the decisions array.
Existing strict schema readers reject unknown keys.
First prove that supported writers preserve the extension or refuse before touching
it, including init, repair, work and downgrade paths. Otherwise keep discovery read-only,
require compatible tooling or an explicit supported conversion. Leave legacy bytes
alone until authorized. For unsupported storage or checks-only use allow read-only
comparison and export a preview to the caller. Do not start a hidden local authority.

```json
{
  "schemaVersion":1,"changeReviews":[{
    "digest":"H7",
    "source":"@worklogiq/stavel","scope":"repository","target":"0.8.0",
    "catalog":7,"distribution":"D8","catalogDigest":"C7","assessment":"A7",
    "authority":"decision:42","items":[
      {"id":"philosophy.governing","revision":1,"semantics":"S1","basis":"B1",
       "parents":[],"decision":"decline","reason":"Keep independent guidance"}
    ]
  }]
}
```

Digest symbols abbreviate SHA-256. One append per authorized material selection,
stored with existing decision provenance. Use existing canonical serialization and
content references. A7 binds the pre-write scoped evaluation excluding the prospective event, including exact input identities,
selected keys, assessment outcome and evidence refs. It excludes the resulting
review batch. A checked preview binds the requested disposition separately. Keep the reproducible inputs or existing
immutable comparison references for durable claims. S1 identifies normalized entry
meaning alone. A mismatch at identical revision blocks adoption pending trusted
source correction, even offline. B1 hashes only the normalized
entry semantics, relevant selected scope facts, applicability and prerequisite
meanings. Exclude clocks, paths of installations, unrelated settings, current
progress of the adoption itself and editorial bytes. Do not hash secrets. Use
non-sensitive revision references. A changed proof can revoke verification without
reopening the choice.

Store H7 over the canonical batch excluding its digest. Derive each event id
from H7 and item id (unique per batch). Verify referenced authority independently.
Bind review bytes for stale writes, exclude review-only metadata from effective
policy, consent and activation subjects. Never relax exact historical pins.
Parents reference previous event ids for the same source, scope and change across
revisions. Each item binds one revision and basis. Keep previous events. No writes
on view, recheck or exact replay. A matching disposition, option and revisit terms
on the same basis at one settled tip is a no-op. Joining competing tips is material
even if the selected disposition matches an existing one. Compare exact
existing event before retrying a stale request. Explicit review may record
`evaluate` alone for a material unresolved assessment, or `acknowledge`,
`adopt`, `decline` or `defer`. Require a short non-sensitive reason for
decline or deferral. Optional `revisit` is a single scoped fact comparison or
a `fromVersion` threshold on that source. Adoption specifies an offered
`option` id. An information-only item cannot be adopted. The owner retains the actual
answers. Evaluation cites observed tips but never becomes a decision parent or
resolves divergence. Keep incomparable evaluations visible together. Latest evaluated means
the live result in this invocation or last recorded evaluation per key. Last
successfully reviewed means the last committed explicit disposition per key.
A failed or interrupted review advances neither. Report mixed coverage by item,
never a global version watermark for a partial group. Derive a release summary only
when every applicable key has matching coverage, with unknowns and conflicts absent.
Reuse unchanged decisions across releases without claiming that a later artifact
was reviewed.

Suppress settled optional prompts on matching basis until explicit reconsideration,
revisit trigger or material change. Preserve prior context when reopening. Required
safety, migration and compatibility findings remain visible and enforceable even
after acknowledgment. Reject decline as a waiver. Distinguish intended adoption
from incomplete work. Link durable outcomes through owner records and evidence,
including failures and rollback. No mirroring of journals or issue ledgers.

Before writing, re-resolve authority, source, scopes, evidence and all prior tips,
bind preview to exact input bytes and expected output, then use checked single-writer
replacement and recovery. Reject stale or partial groups before any effect. Merge
by validated batch union independent of file order. Compare both trusted branch
inputs when available, refuse missing or rewritten batches and recover originals
before reconciliation. A digest without trusted ancestry cannot detect deliberate
replacement or deletion on a clone. Report that limit and require independent
proof for any authority claim. Collapse exact duplicates,
reject unknown parents, cycles, altered identity and malformed records. Divergent
tips require explicit reconciliation referencing all tips, even after a textual
merge. Never settle by timestamp. A clone inherits decisions, never machine proof.
Bound history reads under the same byte and entry ceilings, refuse before exceeding
them and require a reviewed preserving schema migration for additional capacity.

No extra adoption ceremony is required for independently authorized owner work.
A single presentation can show review and owner previews with separate permissions.
After a committed intention, revalidate and authorize each owner step separately.
On interruption inspect actual bytes and pending journals first. Resume or restore
only the verified operation under its recovery contract. Preserve unrelated edits,
refuse ambiguous targets, verify restored state and retain history. A rollback of
configuration can leave adoption intended but inactive. Downgrades preserve newer
records, show only understood history with incomplete coverage, never regress a
revision or overwrite newer meanings. If lossless reverse migration is unavailable,
return to a compatible distribution. Older unaware binaries cannot be made safe by
new metadata. Qualify their actual refusal or exclude mixed writers explicitly.

## Startup and explicit CLI

Use one optional hint after a successful allowlisted, repository-aware human read
with interactive stdout and stderr. Select by actual human renderer, for example
human status. Exclude today's JSON-only config explain even on a terminal. Reuse already resolved
root and header facts. Compare embedded source, target, catalog and question
semantic revisions against existing comparable scoped coverage if cheaply available, including a complete
small review document or a previously resolved session result. For example, compare
a bounded embedded list of material ids and revisions for selected capabilities
to covered keys. Skip unknown scopes. For example, a verified 0.4.0 setup with
philosophies selected and no prior review support can see the 0.7.0 capability
hint on human status without a session. Require evidence of that transition,
not merely a missing history file. Never infer outstanding items from an editorial digest or unrelated revision alone.
At most two additional bounded local header reads totaling 64 KiB, independent of
repository size. No directory walk, distribution rehash, pack acquisition, host
probe, repository inspection, network, credentials, lock, write or prompt.
Benchmark cold and warm overhead against the same command without the hint on
small and large trees, including a maximum-size history. Refuse to ship a size-dependent scan.

A known relevant new entry or confirmed legacy setup may yield one line on stderr,
“Stavel release changes may apply. Run stavel changes.” Never count applicable
changes or certify alignment here. Skip on insufficient cheap data. Suppress
settled items and avoid repeat generic notices by keying a best-effort session
hint to root, source and semantic revisions in an already available host session.
A stateless CLI emits only for a known outstanding delta from cheap inputs.
Otherwise rely on explicit discovery. Honor an explicit quiet flag, session or
user preference and repository opt-out. Any suppression wins for optional hints.
Keep local preferences outside shared decisions. Keep observed binary paths,
host details and temporary diagnostics in memory or explicit private captures. No shared acknowledgment. No unsolicited output
for help, version, JSON, pipelines, CI, agents, noninteractive use, quiet mode or
outside initialized repositories. Preserve streams and exit codes. Required checks
run at their owning operations regardless of notification mode.

Proposed command spelling follows existing noun, operation and explicit input
conventions. Use the same library projection, target, scope, intent, redaction,
pagination and 0/1/2 query semantics as [context](../configuration/engineering-context.design.md#one-read-only-context-contract).
A complete query can report a blocked operation. Failed mutations never return
success. Keep existing command contracts.

```text
stavel changes
stavel changes --view all --json
stavel changes --view recommended --scope packages/api
stavel changes explain --id philosophy.governing
stavel changes history --decision decline
stavel changes review --input review.json --preview
stavel changes review --input reviewed.json --apply
stavel changes adopt --id philosophy.governing --preview
stavel config status --json
```

Default full local assessment shows outstanding applicable and uncertain changes,
including all uncovered revisions since review, and independent alignment gaps.
All includes settled, superseded and excluded rows with reasons. Recommended filters
optional rows only. History joins retained decisions with authorized migration and
verification references. Require source and scope disambiguation on collisions.
Explain shows the supporting facts, old and proposed behavior, costs, evidence gaps
and route. Review input selects one or more items in the batch shape above without
derived fields. For example, select source, scope and the id, revision, basis
and disposition from explain. The evaluator supplies digests and current tips. Preview returns exact enriched selection and stale-write
preconditions. Apply accepts only that reviewed result plus current authority.
Reconsider by explicitly selecting a settled item. No separate check or disposition
verbs. Adopt is a read-only route preview for one id or all applicable entries
with `--all`, ordered by prerequisites with unresolved choices left open.
Record a shared decision only if requested. Route the actual choice through
checked owner commands, then rerun assessment and the named verifier. Never execute catalog content.

For instance, the initial human summary could read “One optional capability.
Governing guidance can reference your existing charter. All required answers
are supported.” After a reviewed decline, default discovery reports no pending
choice. The all view still explains why. Here is its abbreviated result.

```json
{
  "version":1,"distribution":"D8","runtime":"0.8.0","catalog":7,
  "questionCatalog":{"version":2,"digest":"Q2"},"alignment":"complete",
  "unresolved":[],"items":[
    {"source":"@worklogiq/stavel","scope":"repository","id":"philosophy.governing",
     "revision":1,"basis":"B1","available":true,"applicable":"yes",
     "decision":"decline","action":"optional","recommended":false,
     "configured":false,"activation":"inactive","verification":"unknown",
     "reasons":["selected-philosophies","settled"],"blockers":[]}
  ]
}
```

## Agent and pack boundaries

The skill requests structured changes for summaries or recommendations, history
and explain for prior choices, status and context for a complete review, config
edit for maintenance and adopt preview for one or all. Inspect scoped sources,
local conventions and evidence first. For example, “Your existing Principles
section covers engineering tradeoffs. Referencing it avoids a second charter.
Edits to that section would reopen affected reviews. Preview the binding?”
Only ask on material uncertainty. Show a scoped reference and preservation diff,
then obtain the applicable authorization for each reviewed effect. If declined,
do not ask again on editorial refresh. A CLI-only operator gets the same facts.
An unsupported CLI or unobserved active skill is a limitation to report, never
grounds to simulate consent.

For a selected pack, compare each accepted subject or profile pin to an explicitly
supplied local candidate through the same resolver. Derive publisher lineage from
verified distribution kind or bound provider instance, repository, directory and
pack identity. Reject conflicts with self-declared source. The example source
abbreviates a verified package lineage. Current strict v1 manifests require a
versioned extension with qualified readers before embedding guidance. A publisher may include the same declaration
shape in validated manifest content under its own lineage, target and revision.
Otherwise derive a labeled comparison from manifest and content differences,
without inventing publisher history. Restrict routes to known pack and configuration
owners. Compare governing lineage even under subject filters. Explain added or
deprecated subjects, profiles, naming and control changes against selections,
explicit omissions, overrides and supplements. Keep omitted additions suppressed
unless they create a real requirement conflict. Preserve independent pins and
require explicit selection, lock preview, checked update and evidence refresh.
Conflict returns to the owning authority. No implicit pack fetch, adoption or
enforcement. Shared public WorkLogiq guidance may travel with the pack. Each
repository resolves it independently. Private mappings, administration and local
evidence stay private. No organization or governing role is required.

## Development and release ownership

Stavel's change owner carries a single impact determination through existing work.
DESIGN compares old and new adopter behavior, compatibility, action, configuration
and ongoing cost. PLAN names affected entries, docs, CLI and skills, defines
upgrade, downgrade, recovery and acceptance checks. EXECUTE STRICT maintains
declarations with implementation and owner definitions. Independent REVIEW compares
the actual diff and packaged surfaces to coverage, challenges omissions, obsolete
routes, incorrect applicability, unsupported effectiveness and notification cost.
CLOSE checks the disposition and evidence, including a short existing-record
reason for no material impact. No entry per commit. Release, publication and
rollout remain independently outstanding.

At [release qualification](npm-release.design.md) compare prior and candidate
commands, schemas, defaults, questions, assets, migrations and behavior to
declarations and justified exclusions. Fail unresolved gaps. Validate the bounded
graph, references and route availability in the actual candidate package and
standalone export. Exercise clean setup, supported origins, skipped releases,
mixed writers, negative controls, recovery, installed CLI and loaded versus stale
skill on isolated targets. Retain exact candidate, commands, fixture inputs, results
and independent verifier references under existing evidence policy. Recheck after
rebuild. Generate public summaries, upgrade guidance and agent projections from
the same reviewed public entries. Keep explanatory narrative and restricted
security material with their owners. Offline security information covers only
the inspected sources, never proof of current advisory coverage. No release
qualification grants publication or repository access.
