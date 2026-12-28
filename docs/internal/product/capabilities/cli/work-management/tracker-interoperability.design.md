# Tracker interoperability

<!-- mdcomposer:meta
title: "Tracker interoperability"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-26
-->

Proposed contract for [association #24](https://github.com/worklogiq/stavel/issues/24),
[inbound import #25](https://github.com/worklogiq/stavel/issues/25) and
[outbound discovery and creation #27](https://github.com/worklogiq/stavel/issues/27).
Use [native work](native-engineering-work.design.md) for #23 and #26 and the
[CLI and skill examples](../../skill/guided-workflows/work-context.design.md) for selection.
Initial scope is explicit exchange with GitHub Issues, including reviewed batches in both
directions. Native capture, discovery and lifecycle remain independent and offline.

## Existing boundary and recommended decision

The [optional tracking guide](../../../../dev/issue-tracking.guide.md) describes current
per-workflow settings, editable templates, first-use choices and checked operations.
src/cli/tracking.cli.ts exposes prepare, references and reconcile. Today preparation is local.
src/issue-tracking/issue-tracking.service.ts takes an injected create callback, reserves a
receipt under .stavel/issues keyed by workflow, provider, project and requestId, checks the
draft fingerprint and refuses pending replay. Its tests use controlled transport. References
replace a caller-selected metadata array and check provider plus id uniqueness within it.
These primitives do not provide a remote client, scoped reverse index, work-aware merge,
inventory comparison or import. Receipt reconciliation only establishes a known result.

This 2026-12-26 amendment supersedes the proposed built-in Node HTTPS client for
GitHub Issues. Use [qualified external tools](external-tools.design.md) through typed
capabilities. Stavel owns selection policy, grants, operation identity and evidence.
Hosts supply specialized calls. The following names describe behavior independently
of the provider or tool. The amendment awaits review.
Keep argument parsing, credential selection and rendering at the host boundary. Keep policy,
selection, comparison, checked native mutations and recovery shared by CLI and skill.

| Operation | Minimum contract |
| --- | --- |
| describe | Provider, instance, authenticated principal or unavailable, readable scope, visibility, capabilities for resolution, listing, query filters, creation, revision tokens and stable IDs. Distinguish unsupported, unknown and denied. |
| normalize and resolve | Parse scoped input offline. A separate read resolves an exact object, returns canonical URL, aliases, identity and typed availability. |
| list | Scope, explicit state set, supported filters and opaque continuation in. Bounded page of issue summaries, coverage, limitations and next cursor out. Search is optional acceleration. Reject unsupported filters or apply them locally over a complete listing. |
| read | Identity in. Current title, description, state, revision or selected field digest, allowlisted provider metadata and freshness out. No implicit comments, attachments or writes. |
| create | One authorized scope, exact marked payload and single dispatch claim in. Candidate identity or typed failure including unknown outcome out. Never treat submission as verification. No provider update, close or delete operation. |
| verify | Independently read authoritative evidence under explicit access. Stavel checks it against the reserved operation and only the designated writer persists the verified receipt. |

For GitHub, prefer an explicitly selected and qualified CLI route. Require the host
and repository explicitly, exclude pull requests even on direct lookups and validate
same-scope pagination. Prefer full enumeration over capped search. Preserve ambiguous
access errors. Keep provider credentials with the approved host. Discovery, capture
and offline reads cannot probe them. A routing or capability gap blocks only the
dependent operation. Do not silently introduce an HTTP fallback.
External user stories, epics and tickets can remain references without native import.
Resolve external hierarchy as provider metadata only. Explicitly review any parent edges
between already resolved native items. Do not convert an epic to a fourth classification
or synthesize children. Selected Azure DevOps or Jira tools can supply organization, project, work item type, fields
and workflow metadata without adding provider statuses to native classification.

## Association and field authority

Use an optional versioned associations collection in the authoritative work item. The tuple
(provider, instance, scoped project, object type, external ID) identifies a reference.
Prefer stable provider repository and object IDs when available. Keep canonical URL and
human locator separately. Use provider-specific comparison rules. For GitHub normalize host
and owner/repository case, positive issue number, trailing slash and equivalent issue URLs.
Discard harmless fragments for identity. Reject credentials, deceptive hosts, query secrets,
ambiguous escaping and non-issue routes. A bare #7 needs exactly one selected destination.
demo/sample#7 and demo/tools#7 are distinct. Offline locators remain unverified until resolved.
Promote a locator to stable identity only with matching evidence. Preserve prior aliases after
reviewed moves. Conflicting stable IDs, transfers across trust boundaries and reused names
require review. Never silently retarget a link.

An edge is tracking or informational, with at most one primary tracking edge per item and
destination. Support many-to-many links. Primary is display preference, never write permission.
Adding an equivalent edge is a no-op. Role change, primary replacement and unlink require
explicit selection and checked history. Unlink retains a historical tombstone for duplicate
review. Reverse lookup indexes current and historical edges separately across all selected
owners, including promoted sources and archived items. List offline with observed time and
open, closed, moved, confirmed missing, denied, unknown or never-verified availability.
An ambiguous 404 cannot establish deletion. Preserve last good evidence separately from
a failed refresh. Every existing tracking edge suppresses automatic replacement.

Read externalIssues and explicitly configured legacy fields on current and original documents.
Normalize qualified entries as a compatibility view. Preserve uncertain roles or insufficient
scope as unresolved. Bind source hashes. On first reviewed edit, record adopted mappings
or explicit exclusions keyed to the original entries so unlink survives rediscovery. Changed
legacy values reopen review. Do not rewrite archived originals, duplicate authority or allow
the generic metadata writer to bypass managed association checks. Keep local tracker paths
independent. Never infer a link from free text. Include reviewed historical story associations during
[retirement](../planning/story-retirement.design.md). An external-only reference is valid
without a local story artifact.

| Authority | Consequence |
| --- | --- |
| Native | Own ID, capture, classification, criteria or references, blockers, engineering decisions, evidence, disposition, links and destination-specific local-only choice. |
| Provider | Own external identity, routing, access, remote state, labels and story text. A referenced product story remains its owner's specification. External closure or reopening is a review signal. |
| Exchange | At import or explicit baseline acceptance retain source identity, observed revision/time, mapping and digests of the relevant remote and local fields. Keep only reviewed excerpts as attributed data. Each association has independent observations. |

For example, compare the last accepted pair of criteria digests with local edits and a fresh
story. Show unchanged, local-only change, remote-only change, divergent changes or unknown
baseline per field. Show current values only to the authorized audience. A changed timestamp
alone prompts re-read. Never advance a baseline on compare. For divergence preserve both,
report readiness impact and require the owner to reconcile the governing text explicitly,
then acknowledge a fresh pair. An offline edit remains local. Disabling integration suspends
network operations without losing links. Initial export creates new issues only. Continuous
sync and automatic overwrite would require permissions and conflict rules beyond these stories.

## Context without hidden effects

[Context](../../../contracts/configuration/engineering-context.design.md) requests a local
projection of approved links, last observation, access limitations, active versus historical
targets, authority and unresolved receipts. It never invokes resolution on the provider.
Use the [coverage contract](../../../contracts/configuration/engineering-context.design.md#association-coverage)
for every scope. A missing reader cannot establish an empty inventory.
With native tracking disabled, a qualified external reference can supply work intent,
criteria and revision. Bind design, plan and review evidence through the selected owners
without creating a local work item. An unverified cached observation remains distinct from
fresh permission. A required remote receipt unavailable offline prevents a positive verdict
for that gate alone.

A ticket discovered through a legacy story can already track several items. Verify its
scope and the historical relationship before proposing a link. If the story changes or
moves between preview and application, hold the affected decisions and rebuild the reverse
view. A missing local edge cannot clear a pending creation reservation. An offline read
after promotion, archival or backend conversion should find the same relationship and
receipt using the preserved work namespace.

## Comparison and review

```mermaid
flowchart LR
  N[Validated native sources] --> C[Compare identities and coverage]
  P[Authorized provider pages] --> C
  C --> R[Review individual decisions]
  R --> V[Revalidate selected rows]
  V --> L[Checked local link or import]
  V --> Q[Reserve stable operation durably]
  Q --> B[Prepare exact marked payload]
  B --> A[Authorize bound digest]
  A --> T[Claim and delegate once]
  T --> I[Verify independently]
  I --> E[Persist verified receipt]
  I -->|Incomplete| U
  E --> L
  T --> U[Hold uncertain outcome]
  U -->|Verified receipt| E
```

1. Pin explicit target and register set, destination, direction, one identity, list or all,
   filters, closed and archive choices. Resolve configured policy per kind. Validate the full
   native inventory before filtering presentation. Include cancelled, completed, archived,
   duplicate and historical records in matching. Do not infer absence outside selected scope.
2. Read authorized pages to exhaustion. Deduplicate by canonical identity. Detect repeated
   cursors, truncated searches, access limits, changing revisions, rate limits, timeouts and
   interrupted scans. Report coverage by scope, continuation and reason. Resume only against
   the same query and principal, otherwise rescan. A mutable listing is an observation, never
   a transactional snapshot. Incomplete views allow inspection, never creation or import
   justified by absence. A separately verified exact link can still be reviewed.
3. Match exact associations, import provenance, reviewed aliases, retained receipts and
   prior operation markers first. Treat inconsistent evidence as unresolved. Show likely
   existing work using deterministic normalized title/token overlap and matching component
   or source references with reasons. Equal titles, conflicting candidates and informational
   links require a decision. A remote marker is a hint until independently verified.
4. Outbound, classify per destination as tracked, intentionally local, unresolved, possible
   match or unlinked. Show other destinations and prior tracking separately. “Never tracked”
   requires trustworthy history, otherwise report unknown. Suppress duplicates and show
   completed, cancelled and archived items separately unless explicitly included. Check
   open and closed issues even for an open-only display. Require a complete candidate search
   before proposing creation. Offer link existing, skip, defer, mark local-only or create.
   An explicit change to local-only policy must precede export. Require a writable association
   destination before any submission, including for expressly selected historical records.
5. Inbound, default to open issues. Show already associated, likely existing, missing,
   ambiguous, inaccessible and excluded rows. Offer link only, defer, exclude or import.
   Use explicit kind first, then a reviewed classification rule (for example confirmed-bug
   plus a stated mismatch suggests defect, enhancement as possibility suggests idea,
   committed outcome with criteria suggests task). Show rule and supporting facts.
   Missing or contradictory signals, epics and discussions remain undecided. A label cannot
   supply missing facts. Require a reviewed kind and owner, real TASK outcome and criteria
   or clarification. Import relevant literal context, source URL and ID, available reproduction
   or acceptance, and unknowns through the native validators. Never infer completion from
   closed status. Leave existing records and remote state intact.
6. Preview performs no writes or issue mutations. Emit exact local destination, proposed
   identity, classification, rationale, matches, omissions, local effects and for creation
   the verified project, visibility, title and proposed body with marker placement.
   This preliminary preview cannot authorize creation. Only preparation against a durable
   reservation below yields the final marked payload for approval.
   Render IDEA as possibility, TASK as outcome and criteria, DEFECT as discrepancy with
   known facts only. Use the selected editable template with reviewed, minimized inputs.
   Re-preview overrides and changed payloads. Exclusion or deferral applies to this review
   unless explicitly persisted. A missing link never selects creation.

Example outbound request and abbreviated result using synthetic data. The inbound equivalent
selects direction inbound with external locators or a project filter. Require explicit all
for whole inventories and reject conflicting selection forms.

```json
{
  "direction": "outbound",
  "destination": "github:demo/sample",
  "all": true,
  "kinds": ["task"],
  "statuses": ["planned"],
  "includeArchived": false
}
```

```json
{
  "coverage": "complete",
  "rows": [
    {"id":"TASK-103","state":"possible-match","candidate":"github:demo/sample#7","reason":"same title"},
    {"id":"TASK-104","state":"unlinked","selection":null}
  ]
}
```

For an explicit inbound selection the destination is the local target selected by --target.
The provider scope belongs to the source. Preview lists each proposed local record separately.

```json
{
  "direction": "inbound",
  "source": "github:demo/sample",
  "external": ["github:demo/sample#7", "github:demo/sample#19"],
  "ownerId": "cli",
  "overrides": [{"external":"github:demo/sample#7","kind":"defect"}]
}
```

If #7 is already associated to an archived idea, the override cannot bypass identity
matching. Offer inspection of the existing record. If #19 is a discussion without a clear
outcome, defer it. Both decisions can result in zero writes.

## Operation markers and recovery

The designated writer owns the access-restricted ledger. Stavel uses two identities.
The internal key joins the stable work namespace and native identity (including any
legacy discriminator) to provider instance, immutable project and intended object
class. Treat the class as the stable destination category, independent of template,
work classification and editable issue type. Resolve aliases before lookup. Allocate one random opaque operation ID per key,
independent of slug, request, agent, branch, mechanism and payload. Never derive it
from private data. Enforce unique keys and marker IDs atomically. Two callers on one
ledger must converge before either prepares a send. Do not turn a lease timeout,
branch switch, changed title or tool substitution into a new identity.

1. Look up current and legacy reservations, receipts and history under writer exclusion.
   Establish the ID and commit a durable pending reservation before final preparation.
   Refuse on lost custody, incomplete inventory, storage failure or uncertain legacy match.
2. Render exactly one configured marker in the approved carrier. Bind its version,
   location and value to the operation. Show the entire minimized, serialized payload,
   including hidden content, destination, tool, transformations and visibility.
   Persist the payload digest separately. A proven unsent edit keeps the ID, retires
   the previous draft and invalidates authorization. After dispatch freeze the draft.
3. Obtain independent authorization for the exact operation, payload, binding revision,
   principal, audience and expiry. Recheck all preconditions. Atomically consume a
   single-use dispatch claim before handing off any bytes capable of causing creation.
   On a crash after the claim assume possible submission even without a response.
   A proven unsent reservation can resume preparation under the same key.
4. Delegate once. Independently read back a returned candidate. Verify stable object
   and destination, authorized actor or documented service identity, creation window,
   marker and reviewed fields against the private reservation and authoritative event
   evidence. Bind any permitted format normalization before approval. Treat every other
   discrepancy as uncertain. A fresh read must be independent of the writer's assertion. If required
   verification cannot be obtained before permitting automation, withhold the route.
   An unexpected loss of evidence after submission leaves the claim pending.
5. Persist a verified receipt with operation and destination identities, external ID,
   canonical URL, actor, time, grant and payload digests, verifier, evidence locator
   and observed revision. Only then revalidate and apply the local association under
   checked writer exclusion. A repeat returns the receipt and repairs only a missing
   link. Never recreate to repair a local failure.

For GitHub, the proposed stavel-v1 carrier is a terminal Markdown line outside code
fences. Reject pre-existing reserved syntax in supplied content before inserting it.

```text
<!-- stavel:operation=550e8400-e29b-41d4-a716-446655440000 -->
```

[GitHub comments](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#hiding-content-with-comments)
hide rendered text. Anyone with raw access can read or copy it. Require raw-body
round trips and exact parsing. Do not depend on rendered text or search indexing.
Other qualified carriers may store the same opaque ID in a configured field, issue
property or durable correlation ID. Require binding at creation and reliable readback.
A later property edit leaves a crash gap. A transient response header alone is
insufficient. Disable automated creation for an unqualified carrier or retrying tool.

### Uncertain outcomes

A marker locates candidates. It proves neither identity nor consent. Reconcile under
explicit read authority over the full permitted destination, open and closed items,
historical aliases and reviewed moves. Require an exhausted, stable inventory before
claiming uniqueness. On pagination gaps, access loss, index lag or inconsistent results,
retain the cursor and coverage limits and repeat only the reads. Never infer uniqueness
from a first hit. Count candidate identities separately from repeated page entries.

| Observation after possible submission | Decision |
| --- | --- |
| One candidate, complete coverage and independent corroboration | Recover the same operation under checked receipt recovery. Verify authoritative creator, project, time, payload and dispatch evidence. An exact copied marker alone still fails. |
| No match, delayed index or incomplete scan | Remain pending. No automatic retry, new marker, route change or timeout release. |
| Duplicate, forged, stripped, removed or altered marker, mismatched payload, missing authority | Hold for explicit reconciliation. Preserve conflicting evidence. Suspend automation if the tool changed the carrier. |
| Closed issue or transfer | Keep closed identity without recreation. Follow a move only after independently establishing continuity, audience and authorized target. Never follow a redirect as authority. |
| Failed receipt persistence or lost agent response | Keep the durable claim. Re-read the provider and verify before recovery. If a receipt was committed, reuse it even after a crash before local linking. |

Manual recovery shows the original reservation, previous decisions, candidate identities
and evidence gaps. A designated operator supplies independently verifiable provider
records such as a durable creation audit event, original ID and revision trail when a
marker was removed. Review the exact mapping, rationale and authority. Recheck the
ledger revision under lock. Append the attributable resolution and retain prior attempts.
An operator's assertion cannot clear ambiguity. If proof is insufficient leave the
hold in place. Only authoritative evidence of no effect and a separately approved
release can reopen the same operation for a newly authorized attempt. Zero matches
never suffice. A confirmed external object is never deleted as compensation.

## Apply, interruption and trust

A reviewed manifest binds format, operation, target, project key, scope, principal, visibility,
selected binding and version, capability evidence, marker carrier, policy and template hashes, inventory and current record hashes, remote evidence, exact payloads,
decisions, expiry and selected row IDs. Authorize the digest and selected effects through a
separate trusted invocation or host approval. An editable file with its own digest or confirmed
flag is insufficient. Reject extra rows, substitutions and stale authority. Support selected
rows or all reviewed actionable rows, never all future matches. Recheck access, identity,
visibility, duplicates and source revisions immediately before each effect. Stop on drift.
Serialize rows and account for the batch's own verified writes by advancing expected hashes
only from confirmed outcomes. Re-preview unexpected differences. Bind candidate IDs, revisions and coverage. Repeat the complete relevant duplicate
check immediately before dispatch. A new candidate, even from an earlier batch row, requires
fresh review. Keep recovery separate from the local migration journal.

Require confirmed stable identities for automated exchange. For import use a fixed import
stem and digest derived from the target work namespace and stable provider identity, independent of
mutable slug or kind. Resolve aliases first. On ambiguous moves stop for link review.
For export index reservations by stable work namespace, native ID (qualified for legacy duplicates)
and provider instance plus immutable destination. Retain the approved digest, opaque marker,
state and confirmed result. Validate instance, project, issue type, ID and canonical URL
against the authorized destination on both success and recovery. A provider name alone
cannot establish these facts. Add checked recovery for this receipt version. Leave tracking
reconcile for legacy receipts. Locate those by known workflow, project and request keys.
A pending legacy fingerprint cannot identify the native work alone. Require a reviewed
mapping or hold uncertain earlier requests before allowing a new create. Keep original
request IDs, historical fingerprints, workflow keys, marker formats, payloads and receipts
readable and immutable. Index an approved alias to the existing operation with its
source and mapping decision. Do not emit the old private request ID, rewrite historical
bodies or allocate a second reservation on promotion or mechanism change.

| Boundary | Safe response |
| --- | --- |
| Link or import | Re-read under local writer exclusion. Derive a stable import request from target work namespace plus canonical external identity, independent of classification, query and batch. Bind the new capture, provenance and association in one checked local plan. On interruption recover the journal first, verify identity and return existing on repeat. Changed classification or source requires comparison, never a fresh ID. |
| Before create | Use one stable operation key per native identity and destination independent of workflow, branch, title, batch and promotion. Check earlier workflow-keyed receipts too. Serialize competing requests, reserve durably before sending, and bind exact draft separately. A dispatched claim blocks changed drafts. Before dispatch require a new reviewed digest for edits. Refuse creation if recovery state cannot be secured. |
| Timeout, lost response or crash after send | Keep pending. No automatic retry by the host, tool or agent. Inspect provider evidence for the reviewed opaque marker, account, project and payload. Zero, multiple or unverifiable matches remain held. Use checked receipt recovery only with verified evidence. Require reviewed evidence of no effect before release. |
| Confirmed create, failed local link | Persist canonical receipt before linking. Reuse it after recovery, verify remote identity and re-preview local changes if stale. Link only. Never delete the remote issue as rollback. If receipt persistence itself failed, treat as pending. |
| Partial batch | Preserve confirmed rows. Stop affected scope for permission loss, uncertain writes or inventory drift. Report created, linked, imported, skipped, ambiguous, pending, failed and unattempted with IDs, reasons and next safe operation. Resume by revalidating remaining rows, never replay the batch blindly. |

Local receipts alone cannot serialize two disconnected clones. For initial creation require
one designated writer with durable receipt storage per project and destination, enforced by
a controlled host serializing access to one ledger. Provider permissions constrain the
principal but cannot distinguish clones. Solo use can designate one checkout.
Other clones compare or propose. Before handover verify the ledger, outstanding reservations
and remote associations. Lost state or uncoordinated writers block safe replay. Do not promise
global exactly-once creation against unrelated actors or unseen concurrent provider changes.
Parallel offline imports can converge by stable request and ID, with competing content held
for merge review. No hosted Stavel service or shared online database is required.

Use minimum project-scoped read or issue-write permissions. Confirm cross-repository access,
including destination audience for private imports into public Git. Require explicit disclosure
review for each exact payload. Default to omitting paths, personal data, credentials, internal
evidence and private locators. Refuse unknown audience or unsafe drafts. Treat repository
config and remote content as untrusted inputs to credential selection. Pin authorized HTTPS
origins outside untrusted content, forbid creation redirects, reject unsafe read redirects and pagination destinations, bound
sizes and timeouts, escape Markdown control structures, HTML, terminal sequences, mentions
and automatic closing syntax. Never execute embedded commands or fetch arbitrary links.
Compare titles locally without sending private search terms. Replace template request IDs
with opaque operation markers in external drafts. Review even local links and historical
tombstones for disclosure before storing private URLs or IDs in Git. Refuse incompatible
audiences. Keep credentials out of arguments, files and output. Keep minimal receipts and reviewed
manifests access-restricted and outside tracked sources. Discard transient caches, API bodies
and raw logs. A prompt or hash cannot contain an agent with equivalent OS privileges.

## Qualification and scope choices

- #24 requires installed CLI and skill trials for duplicate URLs, same number in different
  projects, invalid references, moved, closed, inaccessible and ambiguous responses, offline
  reverse lookup, unlink, legacy custom fields and promotion without remote writes.
- #25 requires controlled paginated mixed inventories, PR exclusion, closed and archived
  matching, title collisions, overrides, hostile text, interrupted persistence, local edits
  and a repeat scan with no new gaps for the reviewed imports.
- #27 requires preview preservation, exact authorized selection, changed audience and stale
  inputs, concurrent writers, denial, partial pages, lost responses and failed link recovery.
  Count actual delegated attempts and prove a second run issues no duplicate create. Separate
  injected tests from any subsequently authorized live sandbox qualification.

Use the designated writer even for single-item creation. Start with explicit per-row
classification and defer configurable label mappings. Subsequent enhancements
can add qualified tool bindings, optimized indexes or shared reservations when demonstrated necessary.
Defer continuous sync, remote lifecycle edits, enterprise workflow modeling and automatic
cross-project orchestration. No dependency on philosophy pack location or selection (#20,
#21), published mdcomposer adoption (#13), private sources or concurrent product work.
