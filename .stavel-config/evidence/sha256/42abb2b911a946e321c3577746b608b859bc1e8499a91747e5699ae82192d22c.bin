# Native engineering work

<!-- mdcomposer:meta
title: "Native engineering work"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-26
-->

This proposal connects [defect registration](https://github.com/worklogiq/stavel/issues/23)
and [promotion](https://github.com/worklogiq/stavel/issues/26) to the
[association and exchange contract](tracker-interoperability.design.md) for #24, #25 and #27.
[Guided workflows](../../skill/guided-workflows/work-context.design.md) owns conversational
selection and mode boundaries. These external stories supply requirements directly. No delivery
authorization, review acceptance or change to shipped commands follows from this draft.

## What the current product can do

At a2a1348 the [work contract](work-management.design.md),
[actionable capture](../idea-capture/actionable-capture.design.md) and
[archive contract](standalone-archive.design.md) give us one reader and checked changes across
two authorities. The checkout itself uses the pointer registry and capability status records.
A Markdown adopter can start on demand under an actual configured grouping.

| Surface | Evidence and limit |
| --- | --- |
| Capture | src/cli/capture.cli.ts sends idea and task to shared idea planning. Capture writes by default, with preview and dry-run options. TASK needs outcome and nonempty acceptance. Source, request ID and intent fingerprint support preserving retries and conflict refusal. Both start planned and not-started, with exploration or planning phase. |
| Discovery | work list returns source-backed records. status groups open ideas separately and can group tasks with initiatives. Neither provides a dedicated defect register. src/work/work.schema.ts checks identity syntax, configured vocabulary, fields and history. Extensible item fields do not enforce defect semantics. DEFECT is absent from default modes. |
| Authority | src/work/markdown-reader.service.ts projects one bounded versioned work table per accountable document, includes archive roots, validates references and derives execution facts from packets. Legacy status files point to knowledge. A rendered capture alone is insufficient evidence of registration. |
| Transition | src/task/promotion.service.ts selects an open idea by capabilityId and itemId, binds source bytes, renders the TASK template and composes one work update. Legacy keeps the original document. Markdown transfers the table and leaves a pointer, preserving the literal capture rather than identical whole-file bytes. |
| Evidence | src/task/task.service.test.ts and src/idea/native-capture.service.test.ts exercise both representations. External-looking source text in a test does not establish structured link continuity. The installed TASK prompt requires preserving promotion but names generic task capture. |

Reproduce on an isolated initialized Git fixture for each backend. Configure owner cli, settle
external capture as disabled, then run the installed 0.4.0 command below. For the linked variant
first apply tracking references to the returned recordPath with a synthetic github reference
for demo/sample#7. Run the same promotion through the installed skill bundle's scripts/stavel.cli.cjs.
Use the actual returned ID if the fixture already contains that name.

```text
stavel idea "Offline documentation" --owner cli --request-id demo-1 --instruction user:synthetic
stavel task promote --input promote.json
stavel task promote --input promote.json --apply
stavel work list
```

```json
{
  "capabilityId": "cli",
  "itemId": "idea-offline-documentation-6b01c344dbe5",
  "outcome": "Read offline",
  "acceptance": ["Works disconnected"],
  "source": "user:synthetic"
}
```

Observed with equivalent IDEA JSON input, plain via global CLI and linked via skill runtime on
both backends. Discovery returned one task with the same ID and sourceIdea. Repeat application
refused an already promoted item (exit 1). The reference survived in original metadata but
was absent from the task document and work list. This verifies executable routing separately
from natural-language selection. A nested fixture ignored by its parent Git inventory also
demonstrated why a successful capture inside an ignored tree cannot prove discovery.

## Proposed register contract

The [engineering foundation](../../../contracts/framework/engineering-foundation.design.md)
defines document authority and [story retirement](../planning/story-retirement.design.md)
preserves legacy artifacts. **IDEA, TASK and DEFECT are the complete native vocabulary.**
Require exactly one supported workType for new native items. Reject other
values through generic create, update/add, capture, import and projected validation.
Reject generic changes between valid types too. Only checked IDEA promotion changes a
current classification. Handle legacy mappings separately through reviewed migration.
A defect gets remediation links, never conversion to TASK. BUG can be an external label. Story, ticket and epic remain external
concepts. An initiative is a coordination view or packet representation, never an additional
classification. Keep workType separate from mode, document kind and recordType. Existing
schema validation checks configured mode, phase and status but does not enforce this enum
or semantic agreement with implementationStatus.

Keep one item, one lifecycle authority and one immutable capture per identity. Put optional
versioned work details on that item in either backend. Keep original words, attribution,
discovery context and timestamp in the existing capture and source document. Use typed recon
documents under configured naming, editable templates and owner routes. Keep narrative,
requirements and execution evidence at their sources. A register is a filtered view, never
an editable rollup. Read older untyped, initiative and custom records without coercion.
Surface them as legacy until reviewed mapping is available. Preserve packet operations and
historical proofs without offering legacy types for new capture.

| Proposed workType | Required intent | Other information |
| --- | --- | --- |
| idea | Thought and actual source, inferred title allowed | No approval, deadline, delivery or acceptance requirement |
| task | Actionable outcome, source and at least one checkable acceptance statement or specific criterion reference | Link external story, requirements, design, decisions, plan and slices where present. A short local criterion identifies what must hold without copying an entire specification. |
| defect | Summary, source, observed and expected fields, each value or explicit unknown | Require some concrete mismatch in summary or observations. Allow unknown reproduction, version, impact, severity, component, workaround and durable evidence references. Preserve reporter uncertainty. |

For example the following **partial** work projection omits common capture and history fields.
Use null for explicitly unknown observations, omit optional uncollected details and never
synthesize steps. A discovery source can identify a review or test without embedding its log.

```json
{
  "id": "defect-empty-export-6ee806029c38",
  "workType": "defect",
  "title": "Empty export loses the header",
  "status": "planned",
  "phase": "exploration",
  "mode": "EXPLORE",
  "capture": {"source": "user:sample-report"},
  "details": {
    "version": 1,
    "observed": "Zero bytes",
    "expected": "Header row",
    "affectedVersions": ["2.1"],
    "reproduction": null
  }
}
```

Use the common capture source as authority (the example projects it for display).
Keep raw screenshots, logs and transient investigation output in ignored run storage.
Only durable, reviewed evidence belongs in closure references.

### Identity and edges

A work namespace identifies one configured authority within a project. Its stable key
combines project and authority identity, independent of kind, view, owner path, folder,
branch or storage backend. Preserve it across promotion, relocation and backend migration.
Use the full immutable item ID within that namespace. Capture currently derives
kind, a normalized title slug and 12 hex characters from a request digest or random UUID,
then suffixes observed collisions. Preserve old IDs including numeric names. For new allocation
retain that grammar with a full compact UUID or 128 bits of request digest after checking
path budgets and shortening the slug. A short suffix or title is a display selector only.
Resolve exactly first, then require an unambiguous candidate across owners and history.
Never infer type from spelling. A sequential allocator or a second mutable alias ledger
adds coordination to offline branches without improving historical references.

Within a target qualify legacy duplicates by owner. Across projects use the work
namespace and ID, plus the original owner discriminator for legacy duplicates. Preserve
that discriminator through owner moves. Use a selected, shared project
key before cross-project exchange, with checkout locations mapped separately. Moves retain the
key, independent forks choose a new one before exchange. Do not derive it from an absolute path,
current remote or branch. A local-only checkout needs no project registry. Unknown foreign
targets remain unresolved references with no implicit checkout or traversal.

Validate folded IDs, request fingerprints and destination paths before writing and after merges.
Same request and intent returns the existing identity including archived captures. Divergent
request reuse, duplicate authorities or incompatible branch edits stop writes. Compare original
sources and histories. Coalesce only proven identical retries by reviewed repair. For unrelated
collisions preserve established references, explicitly reidentify the incoming item and rebind
affected edges with provenance and checked recovery. Never renumber on read or guess from titles.

Preserve this identity through [delegated exchange](tracker-interoperability.design.md#operation-markers-and-recovery).
A tool, workflow or label change cannot allocate a new operation for the same work and
destination. Local requests remain private. Use [association coverage](../../../contracts/configuration/engineering-context.design.md#association-coverage)
on both backends. Missing sources cannot justify an unlinked classification or automatic
creation. A pending reservation survives promotion, archival and unlink. Restore ledger
custody before any future exchange. Local capture and unrelated work remain available.

Store directed typed references once on the declaring item. Derive reverse views during discovery.

- A child stores one optional parent reference to an existing item in the same work namespace.
  Derive children, ancestors and open descendants by identity. Permit mixed kinds and
  multiple levels. Refuse self-reference, cycles, unresolved parents or ambiguous moves
  on write. Reparent explicitly with history. Promotion preserves the edge. Archiving
  preserves traversal with disposition visible. Use related-to for other groupings.
  Neither parentage nor external epic membership implies a dependency, inherited approval,
  completion or cancellation. Review open descendants against scope before closing.
- Reuse dependencies and derived blockedBy for depends-on and inverse blocks.
  Retain Markdown checks for unknown or repeated IDs, cycles and incomplete dependencies
  at completion. Extend these checks to qualified legacy work. Foreign references are
  contextual. Remediation stays independent so reopening cannot invalidate a completed fix.
- remediates goes from TASK to DEFECT, many in both directions. duplicate-of points directly
  to a distinct canonical defect, without chains or deletion.
- related-to provides symmetric context. Use it also for split outcomes with a short reason.
- Derive promoted-from from sourceIdea and history, discovered-during from source context,
  implemented-through from document and packet locators, and externally-tracked-by from
  associations. No general graph engine or mirrored edge files.

### Transitions

Reuse configured status, phase, implementation facts and history. DEFECT is a skill posture
and workType. Use existing exploration mode for initial investigation context without starting
an investigation. Default mappings below require explicit compatible vocabulary. Refuse
unsupported writes with the missing mapping. Never silently extend a pinned profile.

| Kind | Permitted paths and safeguards |
| --- | --- |
| IDEA | planned to active consideration or paused deferral, resume to active, cancel with decline reason. Selection is intent recorded in history. Promote an open standalone idea in place. |
| TASK | planned to active, block or pause and resume, cancel with reason, complete only through existing evidence rules. Phase conveys review readiness. Packet state continues to own slice progress and closure. |
| DEFECT | planned means reported. Activate for investigation, optionally record confirmation and impact. Pause or block with reason, resume to active. Remediation progress derives from related tasks. Active verification phase signals readiness. Resolve to completed only with checked verification. Cancel as duplicate with canonical target or unable to reproduce with attempts and conditions. Reopen either disposition to active exploration with new observation and reason. |

The shared transition validator governs capture, generic create, add and update, promotion, archive interaction
and import, including projected reads and manual edits. Extend archive selection,
companion protection and request replay to DEFECT capture blocks. Protect identity,
capture and history. Legacy generic updates need explicit capture protection and bound
defect closure references equivalent to Markdown. Historical paths alone are insufficient.
Append actor/source, time, prior and resulting state and reason with every material change.
A defect stays standalone even when a task owns a packet. Require the expected outcome,
tested version/environment, reproduction or justified substitute, passing result and bound
durable closure reference for the current defect revision. Invalidate readiness after relevant
edits. Reopen before changing a resolved claim, retain earlier evidence and require fresh
verification. Neither tracker closure nor completing any set of tasks satisfies this rule.
Archive stays orthogonal. Refuse mutation of frozen history and require reviewed restoration
before reopening an immutable record.

For #26 keep task promote. Unlike scoped capture the current planner resolves without scope.
Pass the same selected scope throughout or refuse. Require a resolved owner, outcome, acceptance and actual source.
Preserve blockers, associations, original capture and history with one checked transfer. Index
original metadata via sourceIdea even after transfer. Return existing on identical promotion
retry by comparing recorded outcome, acceptance and promotion source in the event, even
after later edits. Preserve safe refusal when older events lack those facts. Changed intent demands
explicit TASK update. Reject collisions, archived or packet-owned transitions and missing sources
before writing. Recover an interrupted journal before retry. For multiple independent outcomes
promote once and capture explicitly selected additional related tasks, or keep an exploratory
parent and link distinct tasks without marking it promoted. Never auto-create a ticket.

## Work reconciliation contract

Run one shared assessment at entry, before material transitions and at handoff. Reuse
work list and status as sources. Add a proposed read-only work review operation and a
selected check using the same assessment. Scope it by target, owner and identity, with
explicit whole-register review available. The CLI and skill consume the same report.
A report cannot change state.

1. Read effective configuration, authority and evidence. Resolve exact work and aliases,
   original request, links, historical records and packet ownership before suggesting new
   capture. On ambiguity show candidates and request selection. A valid external-only
   engagement may have no native item. Report participation disabled, missing setup,
   partial discovery and unresolved identity distinctly. Never silently create a duplicate.
2. Compare current criteria and their amendment history with governing requirements,
   selected design and review state, plan, slice progress, evidence revisions and actual
   blockers. Store repository-relative typed locators with source revision where relevant.
   Derive packet facts via the packet reader. If a Markdown table transfers to a plan,
   the table still represents the same work item. The surrounding plan owns sequencing.
   Legacy status authority remains intact. Keep the original capture immutable.
3. Return identity, owner, source hashes, observed and derived facts, outstanding criteria,
   conflicts, severity and next supported action. Invalid identities, conflicting writable
   owners, impossible packet state, missing required proof and stale bound inputs prevent
   the affected mutation or completion. An incomplete inventory prevents a clean report.
   An old timestamp, commit, title match, checklist, closed ticket or narrative alone is
   advisory. Show the evidence and require assessment before claiming readiness.
4. For each applicable criterion retain a stable reference, open, satisfied, blocked or
   superseded disposition, current evidence and any authorized amendment. Keep existing
   text arrays readable. Record amendments separately from literal intent. Reopen before
   materially changing closed acceptance, preserving previous proof. A change to governed
   inputs makes affected satisfaction stale until reassessed. Do not automatically rewrite
   historical observations. Verify against the actual candidate, environment and scope.
5. Use work update and checked WorkPlan application for standalone changes. Use supported
   packet transitions for derived fields and checked coordination updates for the remaining
   work facts. Bind revisions and inventory, re-read after writing and compare the projected
   result. Existing legacy completion accepts evidence paths and does not verify their
   meaning. Require the stronger closure rules for every new completion. If an operation is
   unavailable, stale, unauthorized or refused, preserve the record, report the unresolved
   difference and recover through its owning mechanism. Never claim synchronized delivery.

| Material event | Required reconciliation when a native record applies |
| --- | --- |
| EXPLORE or DESIGN establishes scope | Record the actual phase, selected references, changed intent and next decision. Product implementation may legitimately remain not-started. |
| PLAN selects an existing or new plan | Link governing design, plan and applicable slices. Record prerequisites and readiness without claiming execution. |
| Execution starts or reaches a meaningful endpoint | Record active implementation, partial or complete evidence and remaining acceptance through the authoritative writer. Checkpoint before changing scope, pausing or handing off. |
| Verification fails or a dependency intervenes | Retain the failed observation, affected revision, reason and next safe step. Implementation can be complete while delivery remains open. |
| REVIEW or CLOSE | Re-read source state and outstanding obligations. Require evidence for each in-scope criterion, authorized exceptions and applicable packet closure. Distinguish engineering handoff, external tracking discrepancies and publication authority. |

Source-backed contradictions such as completed required slices paired with a stale standalone
not-started projection must be explained or repaired before a clean handoff. The existing
lifecycle-consistency rule examines document metadata and visible checklists, with recon
outside its usual selection. Extend validation against work sources independently of that
rule. Check mechanically declared facts and consistency. An agent or reviewer must determine
whether actual engineering occurred, whether evidence is sufficient and whether work was
omitted entirely. No validator can infer all work from Git.

Use a concise update for a small change. Do not require a separate diary or an update per
tool call. For a release, distinguish qualification from publication. If only qualification
is in scope, verified qualification may close while publication remains a separately selected
action. If publication is an accepted outstanding criterion, keep the item open even when
local checks pass. A missing optional tracker does not block local closure. Required external
receipts or unresolved mandatory tracking must remain visible and prevent a complete claim.

### Scope and authority under partial delivery

Resolve a declaration's workRefs through [capability bindings](../../../contracts/framework/capability-declarations.design.md)
and compare them to current work owners before claiming coverage. The current legacy
reference validator checks record and tracker paths. Arbitrary extension fields such as
designs are not independently validated today. Bind each typed reference to its declared
base, exact heading and source revision. Report contradictions between an index, profile
and current record. Maintain existing pointers until the owner reviews any correction.

For a broad infrastructure TASK, accepted design satisfies the design obligation only.
If package tests cover one interface, mark just that criterion satisfied at its revision.
Keep the other interfaces and deployment blocked or pending with actual reasons. A design
document can remain draft while a bounded decision inside it has separately sourced
acceptance. Preserve the decision ID, section, approving authority, revision and conditions.
Do not extend its disposition to other sections.

Suppose a runtime change and a presentation change were qualified on different tips.
Both edit a lockfile and a public API description. Record distinct base, head, environment
and evidence for each. A synthetic feasibility result stays conditional on its fixture.
Flag the intersecting outputs before integration. Resolve both effects under an approved
candidate, regenerate through the owning tool and recheck affected contracts and tests
against that candidate. Retain both branch receipts. Neither a clean Git merge nor two
passing branch runs can establish integrated readiness, activation or publication.
Use [evidence continuity](evidence-continuity.design.md) for invalidation and successors.

## Storage and compatibility

Resolve config explain, selected scope, work backend, templates and owners before discovery.
For Markdown scan configured roots plus archive through the ignore-aware inventory. For legacy
follow only registered status pointers. Build transient indexes by ID, request and association
once, sort by namespace, owner and ID, then page the view. Detect ignored projected destinations,
missing tracked paths, sparse checkout, inaccessible owners, invalid sections, overlapping
authorities and unresolved merge conflicts. Return coverage findings and refuse absence-based
changes on incomplete input. Separate explicit target roots in multi-project workspaces.
Bind inputs, inventory, configuration, evidence and absent destinations to checked operations.

No defects means an empty view on valid sources. Missing setup remains distinct. Fresh init
offers the defect template and the shared dev/defects home within discovery roots, created
on first capture. Honor explicit owner-relative overrides. Existing installations use explicit checked template
and policy alignment when missing. Respect disabled participation, custom roots and edited
templates. Keep legacy schema 1 readable with its required explicit upgrade to 2 before writes.
Use optional versioned details only on selected records. Reject unsupported detail versions
on mutation. Qualify old readers for preservation before mixed-version writes, otherwise
require upgraded writers. Never make backend migration a condition of adding defects.
Package refresh and managed skill update alone do not migrate policy or data.

## Recommended scope and choices

Deliver the common register and defect verification rules on both backends, existing
promotion with scoped lookup and link continuity, and the explicit exchange described in
the companion design. Prefer query views over separate register files and a classification
filter over extra list aliases. A dedicated defect view must expose summary, disposition,
impact, remediation and verification without counting a report as a delivery initiative.
Retain unfiltered output contracts. Qualify longer suffixes against path and consumer limits. Preserve
existing IDs. Start triage with history and existing phases.

## Acceptance boundary

For #23 exercise both fresh and upgraded projects, empty views, unknown fields, invalid
duplicates, multiple fixes, task completion without verification, stale proof, resolution,
reopen and archive discovery. For #26 compare both installed paths above plus real agent
selection, ambiguous names, linked and plain captures, invalid input, destination conflicts,
interrupted transfer and repeat. Assert bytes outside governed sections, historical references,
one active identity, no external effect and no implementation. Include two-branch collision,
relocation, custom vocabulary, ignored and partial checkout refusals. Keep service, real CLI,
packed skill and agent evidence distinct under the [service test obligations](../service-verification.test-plan.md).
