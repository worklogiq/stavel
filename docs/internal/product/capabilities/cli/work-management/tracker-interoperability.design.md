# Tracker interoperability

<!-- mdcomposer:meta
title: "Tracker interoperability"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-25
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

Extend that boundary with a small provider object injected into reusable operations.
Keep argument parsing, credential selection and rendering at the host boundary. Keep policy,
selection, comparison, checked native mutations and recovery shared by CLI and skill.

| Operation | Minimum contract |
| --- | --- |
| describe | Provider, instance, authenticated principal or unavailable, readable scope, visibility, capabilities for resolution, listing, query filters, creation, revision tokens and stable IDs. Distinguish unsupported, unknown and denied. |
| normalize and resolve | Parse scoped input offline. A separate read resolves an exact object, returns canonical URL, aliases, identity and typed availability. |
| list | Scope, explicit state set, supported filters and opaque continuation in. Bounded page of issue summaries, coverage, limitations and next cursor out. Search is optional acceleration. Reject unsupported filters or apply them locally over a complete listing. |
| read | Identity in. Current title, description, state, revision or selected field digest, allowlisted provider metadata and freshness out. No implicit comments, attachments or writes. |
| create | One authorized scope, reviewed title and body and operation key in. Verified identity and receipt or typed failure including unknown outcome out. No provider update, close or delete operation. |

Prefer a built-in Node HTTPS adapter for [GitHub Issues REST](https://docs.github.com/en/rest/issues/issues)
over requiring a separate tool or parsing formatted terminal output. Use repository issues
GET, single issue GET and repository issues POST with explicit host and repository. Filter
pull_request objects on every path including direct IDs. Follow validated same-scope pagination
links. Prefer repository enumeration plus local predicates over capped search for completeness.
Use [GitHub error guidance](https://docs.github.com/en/rest/using-the-rest-api/troubleshooting-the-rest-api)
for access ambiguity and throttling. Accept an explicitly selected host credential broker,
including an existing authenticated GitHub environment, or a scoped runtime token. No automatic
credential probing on help, capture or offline reads. Keep the injected transport for hosts.
External user stories, epics and tickets can remain references without native import.
Resolve external hierarchy as provider metadata only. Explicitly review any parent edges
between already resolved native items. Do not convert an epic to a fourth classification
or synthesize children. Future Azure DevOps or Jira adapters can supply organization, project, work item type, fields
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

## Comparison and review

```mermaid
flowchart LR
  N[Validated native sources] --> C[Compare identities and coverage]
  P[Authorized provider pages] --> C
  C --> R[Review individual decisions]
  R --> V[Revalidate selected rows]
  V --> L[Checked local link or import]
  V --> Q[Reserve creation]
  Q --> T[Create once]
  T --> E[Record confirmed identity]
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
   destination before any POST, including for expressly selected historical records.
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
   the verified project, visibility, title and full body including any opaque marker.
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

## Apply, interruption and trust

A reviewed manifest binds format, operation, target, project key, scope, principal, visibility,
policy and template hashes, inventory and current record hashes, remote evidence, exact payloads,
decisions, expiry and selected row IDs. Authorize the digest and selected effects through a
separate trusted invocation or host approval. An editable file with its own digest or confirmed
flag is insufficient. Reject extra rows, substitutions and stale authority. Support selected
rows or all reviewed actionable rows, never all future matches. Recheck access, identity,
visibility, duplicates and source revisions immediately before each effect. Stop on drift.
Serialize rows and account for the batch's own verified writes by advancing expected hashes
only from confirmed outcomes. Re-preview unexpected differences. Bind candidate IDs, revisions and coverage. Repeat the complete relevant duplicate
check immediately before POST. A new candidate, even from an earlier batch row, requires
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
mapping or hold uncertain earlier requests before allowing a new create.

| Boundary | Safe response |
| --- | --- |
| Link or import | Re-read under local writer exclusion. Derive a stable import request from target work namespace plus canonical external identity, independent of classification, query and batch. Bind the new capture, provenance and association in one checked local plan. On interruption recover the journal first, verify identity and return existing on repeat. Changed classification or source requires comparison, never a fresh ID. |
| Before create | Use one stable operation key per native identity and destination independent of workflow, branch, title, batch and promotion. Check earlier workflow-keyed receipts too. Serialize competing requests, reserve durably before sending, and bind exact draft separately. A pending reservation blocks changed drafts. Refuse creation if recovery state cannot be secured. |
| Timeout, lost response or crash after send | Keep pending. No automatic POST retry, including in the HTTP client. Inspect provider evidence for the reviewed opaque marker, account, project and payload. Zero, multiple or unverifiable matches remain held. Use checked receipt recovery only with verified evidence. A definitive rejection before creation can be released by reviewed recovery with proof. |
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
origins outside untrusted content, forbid POST redirects, reject unsafe read redirects and pagination destinations, bound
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
  Count actual transport calls and prove a second run issues no duplicate POST. Separate
  injected tests from any subsequently authorized live sandbox qualification.

Maintainer choices before delivery are whether to require the designated writer even for
team single-item creates (recommended), and whether to ship project label mappings immediately
(prefer explicit per-row classification and defer configurable mappings). Subsequent enhancements
can add provider adapters, optimized indexes or shared reservations when demonstrated necessary.
Defer continuous sync, remote lifecycle edits, enterprise workflow modeling and automatic
cross-project orchestration. No dependency on philosophy pack location or selection (#20,
#21), published mdcomposer adoption (#13), private sources or concurrent product work.
