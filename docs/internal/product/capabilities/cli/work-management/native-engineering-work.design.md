# Native engineering work

<!-- mdcomposer:meta
title: "Native engineering work"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-25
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

Keep one item, one lifecycle authority and one immutable capture per identity. Put optional
versioned work details on that item in either backend. Keep original words, attribution,
discovery context and timestamp in the existing capture and source document. Use typed recon
documents under configured naming, editable templates and owner routes. Keep narrative,
requirements and execution evidence at their sources. A register is a filtered view, never
an editable rollup. Preserve unrelated initiatives and unknown historical kinds.

| Current workType | Required intent | Other information |
| --- | --- | --- |
| idea | Thought and actual source, inferred title allowed | No approval, deadline, delivery or acceptance requirement |
| task | Actionable outcome, source and at least one checkable acceptance statement or specific criterion reference | Link governing story, requirements, design, decisions, plan and slices where present. A short local criterion identifies what must hold without copying an entire specification. |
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

Reuse the full immutable item ID as the machine key within a register. Capture currently derives
kind, a normalized title slug and 12 hex characters from a request digest or random UUID,
then suffixes observed collisions. Preserve old IDs including numeric names. For new allocation
retain that grammar with a full compact UUID or 128 bits of request digest after checking
path budgets and shortening the slug. A short suffix or title is a display selector only.
Resolve exactly first, then require an unambiguous candidate across owners and history.
Never infer type from spelling. A sequential allocator or a second mutable alias ledger
adds coordination to offline branches without improving historical references.

Within a target qualify legacy duplicates by owner. Across independent registers use an explicit
stable project key plus register and ID, and owner where required. Use a selected, shared project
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

Store directed typed references once on the declaring item. Derive reverse views during discovery.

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

## Storage and compatibility

Resolve config explain, selected scope, work backend, templates and owners before discovery.
For Markdown scan configured roots plus archive through the ignore-aware inventory. For legacy
follow only registered status pointers. Build transient indexes by ID, request and association
once, sort by register, owner and ID, then page the view. Detect ignored projected destinations,
missing tracked paths, sparse checkout, inaccessible owners, invalid sections, overlapping
authorities and unresolved merge conflicts. Return coverage findings and refuse absence-based
changes on incomplete input. Separate explicit target roots in multi-project workspaces.
Bind inputs, inventory, configuration, evidence and absent destinations to checked operations.

No defects means an empty view on valid sources. Missing setup remains distinct. Fresh init
offers the defect template and discoverable optional owner-relative defects directory within
work roots, created on first capture. Existing installations use explicit checked template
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
Retain unfiltered output contracts. The maintainer should confirm whether new IDs may use
longer suffixes (recommended after path and consumer checks) and whether a team needs
additional triage vocabulary (recommend using history and existing phases first).

## Acceptance boundary

For #23 exercise both fresh and upgraded projects, empty views, unknown fields, invalid
duplicates, multiple fixes, task completion without verification, stale proof, resolution,
reopen and archive discovery. For #26 compare both installed paths above plus real agent
selection, ambiguous names, linked and plain captures, invalid input, destination conflicts,
interrupted transfer and repeat. Assert bytes outside governed sections, historical references,
one active identity, no external effect and no implementation. Include two-branch collision,
relocation, custom vocabulary, ignored and partial checkout refusals. Keep service, real CLI,
packed skill and agent evidence distinct under the [service test obligations](../service-verification.test-plan.md).
