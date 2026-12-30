# Delivery evidence and policy continuity

<!-- mdcomposer:meta
title: "Delivery evidence and policy continuity"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-26
-->

Proposed shared service contract for packet operations, standalone work, context, check and
[guided transitions](../../skill/guided-workflows/work-context.design.md). Use the effective
repository resolver and existing plan, journal and evidence stores. The capability declaration
binds owners and obligations. It cannot certify a delivery or supersede a packet.

## Why one passing hash is insufficient

At a2a1348, src/lifecycle/packet-reading.service.ts validates the manifest, gets the version 2
graph from the plan, then verifies each slice before walking designs, review and prerequisites.
execution-evidence.service.ts verifies completed result, check and review sources.
source-reference.service.ts already supports exact Git blobs, retained objects and bounded
UTF-8 evidence. File-based legacy pins can depend on checkout bytes. A first refusal can hide
a second problem. packet-migration.service.ts converts explicitly mapped provisional material.
It cannot safely replace an existing governed packet with newly computed proof.

An independent read of an audited snapshot reproduced both patterns below. The public example
uses synthetic names. Representation differences do not disprove a run. Exact historical
results also cannot establish that today's design still has the tested behavior.

| Observation | Interpretation and action |
| --- | --- |
| F01, six completed proof files | Three match. Two hashes match only with one extra final LF and one only with CRLF. Keep all three mismatches open. Diagnose transport and recover the original bytes. |
| F02, seven design inputs | Three match, including the primary. Four differ, including a changed behavior and a link edit. Independently assess all four and trace their consumers before resuming. |

## Read all safe evidence

Keep strict packet read and mutation refusal. Add a read-only diagnostic projection, for example
`stavel packet read --input packet.manifest.json --diagnose`. Feed the same findings to
context and check. Every traversal is confined to the selected authority, without network
access. Validate supported schema, graph location, IDs, paths, sizes and containment before
following edges. Stop at unsafe, cyclic or malformed boundaries. Report which areas could
not be checked. Continue independent safe branches, including design pins after a bad result.
Never derive ready slices from a partial graph.

Collect each unique source once with all referring packet, slice, design, criterion and check
identities. Compare manifest and plan inputs, state and source hashes, original locations,
review, exception, external prerequisites and their proof, and current applicable revisions.
Distinguish historical integrity from present applicability. Show absent, unreadable, unsafe,
unsupported, different, verified or unknown with expected and observed digest, algorithm,
reference type, producer, impacted IDs and safe next step. Order by packet, role, locator and
consumer. Page by bound inventory with counts across pages. Do not emit raw secrets or evidence
bodies. A diagnostic run with broken pins returns failure with structured results. Missing
Git history in a shallow checkout means unavailable until verified fallback or authorized
retrieval. Never substitute today's similarly named file.

### Byte contract and recovery

- Keep version 1 whole-file SHA-256 and existing version 2 source reference semantics, including
  exact selected section bodies and declared prerequisite execution-state digests. Use the
  original serializer for a versioned state digest. Never reinterpret an old digest as text.
- For new proof specify `bytes-v1` (SHA-256 over the exact byte stream with recorded length).
  Use immutable commit, path and blob identity only after byte equality. Retain an exact
  content-addressed binary fallback where history may disappear, including offline delivery.
  Check object integrity, portability and disclosure before storage. Protect retained objects
  from line-ending and clean filters. Preserve section identity and marker rules, including
  the final newline within the selected body. Reject nested, duplicate or self-attesting regions.
- For newly generated text explicitly select a writer version, for example `utf8-lf-v1`
  means valid UTF-8, no BOM, LF only and exactly one terminal LF. Serialize before review and
  pin those actual bytes. Preserve existing authored bytes and binary evidence. A text comparison
  may report likely BOM, CRLF or terminal newline differences on a bounded in-memory copy.
  It never satisfies an exact pin. Do not globally normalize or change Git settings.
- Recover by comparing independently retained original output, a verified archive or Git blob
  against the original checksum and provenance. With authority, preview and bind a verified
  historical location through the preserving reference mechanism. Avoid overwriting changed
  source. If the old schema cannot represent that binding, keep it immutable and use an explicit
  successor with the recovery reference. If no original survives, mark unavailable and run a
  fresh authorized verification. Never claim that a new run restores the old one.

### Governing revision impact

Use the scoped [governing result](../../../contracts/configuration/engineering-context.design.md#governing-context)
in existing guidance and policy digests. Re-resolve on handoff, before effects and
against the reviewed candidate. Compare the entire chain even if the leaf file
is unchanged. A scope move, previously absent binding, revised ancestor, changed
decision or broken source invalidates cached alignment for affected descendants.
Reject stale cursors and dependent readiness until impact is assessed. Show old
and new source references, affected owners, reason and next action.

Trace affected design, plan, consent, verification, review and closure evidence.
Re-evaluate impacted mechanisms and tests, obtain new decisions for changed
subjects and never transfer an approval across a mismatched digest. Preserve
original observations. A reviewer may justify reuse of unchanged proof for an
editorial change with both revisions and rationale. Require fresh alignment and
any newly bound confirmations. Unaffected siblings keep their evidence. If impact
is unclear, hold the dependent claim and seek owner review. Do not rewrite pins
or create a second evidence store.

## Successor decision

Review each old/new pair with the owner. Classify as representation, editorial, changed contract,
changed mechanism, changed trust boundary or unresolved. Check actual link targets and applicable
section meaning even for a navigation edit. A dismissed difference needs evidence and rationale.
Trace transitive dependents including other packets. With no trustworthy mapping treat every
consumer of the changed input as affected. Block affected work and dependent acceptance.
A broken packet remains ineligible for ordinary mutation. Independently valid work may continue.

For example, a link moving to an equivalent test oracle can retain coverage after a reviewer
checks both targets. A switch from local validation to remote validation invalidates the old
failure tests, the affected decision and its downstream integration checks. Show both in one
preview. Preserve old completion as a dated claim. A newly reviewed successor names the original
manifest and plan digests, replaces the active selection for the same work ID and maps old slice
identities to retained, superseded, pending or requalification-required outcomes. Carry verified
unaffected proof by immutable reference only. Record reviewed impact, new dependencies, current
design pins, unsatisfied checks and fresh plan confirmation where required. Do not copy an old
approval, edit the old graph, reuse a packet ID or equate supersession with closure.

Preview the complete successor and pointer update together. Recheck scope, current inventory,
source hashes, policy, journal state and destination absence under writer exclusion. Apply using
checked effects, keeping the predecessor active until the successor validates. A pending journal
blocks competing writers and a clean status. Recover with the owning resume or rollback operation
against recorded preconditions. Refuse changed inputs and preserve intervening edits. Verify one
active selection after recovery. An identical retry returns that result. An AI-selected mapping
needs a visible warning and actual source before proposal and in the retained evidence.

## Proposal origin and confirmation authority

Use the same verifier infrastructure for a separate `plan-confirmation` decision.
A review exception can never satisfy it. Bind each proposal to its originating workflow
when first recorded, independently of how execution is later requested. Resolve the
stable project, owner, proposal ID and predecessor chain through the existing planning
authority. For VIBE retain `origin: vibe` and `confirmationPolicy: requester-per-revision`
on the original and every revision. Preserve the requirement across copies, imports,
renames and tracker changes. Never infer exemption from a missing field or a new ID.

The plan carries a reference to its origin record. Check it against the authoritative
request and revision history selected by trusted pre-change configuration or an explicit
requester handoff outside the candidate. A local requester may keep this history and
decisions together in a protected local store outside the checkout. An existing trusted
external planning system can supply the same facts. No native work record is required.
Resolve by subject even if the candidate dropped the reference. Conflicting origin,
missing lineage or an unavailable authority means unknown. Require trusted recovery or
fresh explicit establishment of the current subject and confirmation before execution.
A verified independent non-VIBE plan follows its own applicable gates.

Before direct EXECUTE, VIBE execution, resume and every affected continuation:

1. Resolve the current proposal and request revision. Recompute the subject from project,
   proposal ID, origin, required policy, plan body digest, design, acceptance criteria,
   intent, effective policy, owner, scope, mechanisms, risks and permitted effects.
   Exclude receipts and derived status from the plan body. Check actual affected surfaces.
2. Resolve the decision by that subject at the configured authority. Only the authenticated
   requester or a delegate explicitly authorized for this decision by protected policy
   may confirm. Verify issuer, delegation, decision type, affirmative result, complete
   subject match, issue time, validity window and current revocation and supersession
   state. Require an authenticated authority response or independently verifiable issuer
   evidence against pre-established trust. An editable file, digest or agent assertion
   cannot establish who consented.
3. Recheck immediately before effects and after interruption. A changed source, expired
   decision, revoked delegation, newer denial or material drift stops affected execution.
   Report the specific reason and required recovery. Keep earlier receipts as history.
   A valid decision satisfies only confirmation. Evaluate execution authority, sufficient
   planning, review policy, safety and all remaining gates independently.

Offline, a requester-controlled local authority can issue and revoke decisions through
a separate user interaction. Read its current protected history directly. This requires
real write isolation from the agent. A shared writable account without that isolation
cannot attest durable consent. A remote receipt is usable offline only if its authenticity
and current validity, including revocation, can be established under the trusted policy.
An unreachable source or stale copy leaves the gate unresolved. Never contact a service
implicitly. CI must have independently verifiable evidence or refuse.

A live requester may confirm the exact displayed subject directly to the acting skill
for that uninterrupted interaction. Check the latest instruction before effects. This
supports local use without a service. It cannot produce a reusable receipt by assertion.
A standalone process without trusted live interaction must verify its own evidence.
On handoff ask again when proof is unavailable. Unattended callers stop before writes.

## Shared policy verifier

F05 concerns the design-review exception. The configuration schema accepts
`workflow.review.allowTaskException`. At the audited revision packet-planning.service.ts
checks substantial scope and review kind, while packet-sources.service.ts can accept a user
or chat reference for a task exception. Neither consults that switch. The corresponding tests
cover settings and review selection separately. This establishes a missing guard, without
establishing an unauthorized execution.

Use one deterministic verifier at planning, source preparation, saved application, migration,
resume, execution start and update, review, PR readiness and closure. Read and archive operations
show historical validity separately from current eligibility. Integrity and authorization still
apply to preservation. A prohibition on new reliance does not erase old evidence or preclude
safe rollback. Direct library callers, CLI and installed agents must reach the same decision.

1. Resolve protected policy and scope, requester, operation, work authority, actual impact,
   mandatory controls, policy version and approved grants. A caller's small-change flag cannot
   suppress triggered substantial review. Unknown scope cannot prove exemption. Evaluate an
   actual design review separately from selection and from a later implementation REVIEW.
2. For a requested task exception require explicit effective true, a verified TASK identity,
   a permitted design-review requirement, an eligible grantor and retrievable approval. Bind
   repository, owner, task, stage, rule, design digest, exact scope, justification, compensating
   safeguards, grantor, source, validity interval, revocation status and policy digest. Bind
   plan revision where already selected. Resolve a trusted approval receipt or authorized
   external decision through its configured authority. A URL, editable Boolean or claim in
   generated prose is insufficient. Never persist private transcripts in a public repository.
3. Apply only to that obligation. Revalidate on every use including changed scope and time.
   Return rule, disposition, matched grant identity, provenance, blockers and next action.
   Retain a prior valid grant as history when stale. No implicit waiver of plan confirmation,
   actual verification, final REVIEW, provider authority, publication or host protection.

| Effective input | Decision on new reliance |
| --- | --- |
| Explicit false, absent permission or unsupported policy | Refuse the exception. Use actual review, or resolve policy through its owner. Unrelated operations remain available. |
| True with absent, unverifiable, expired, revoked, wrong-subject or stale evidence | Refuse. Request the actual scoped decision or satisfy review normally. |
| True with verified in-scope grant | Record the narrow exception with reason and residual risk. Do not label the design reviewed or accepted. |
| IDEA, DEFECT, untyped or unresolved external item | No task exception. Use normal review. A mapped external TASK needs the same verified subject and permission. |
| Historical packet valid under an earlier rule | Preserve original evidence, report current ineligibility and require requalification before further reliance. |

A task-local exception cannot edit its own policy. For shared-branch enforcement, a trusted
runner loads the verifier, mandatory settings and approval authorities from the protected base
or separately controlled distribution. Inspect the proposed tree as data, including changes
to workflows, locks, scopes, manifests, exemptions and verifier code. Apply base obligations
plus new applicable requirements. Report attempted relaxation and require separate authorized
policy maintenance, evaluated under the prior policy, before future reliance. Do not execute
untrusted project setup with privileged credentials. If trusted inputs are unavailable, report
unverified and withhold enforced progression. Hooks and a local CLI cannot constrain an agent
with equivalent operating-system access. A trusted service must verify host controls independently.

## Independent acceptance

Extend packet reading, source reference, planning, migration and archive tests with the two
simultaneous failure sets above. Compare raw bytes before and after diagnostics on Windows and
Linux, with LF, CRLF, BOM, omitted terminal newline, binary, missing blobs and corrupt fallback.
Assert all seven discrepancies despite early proof failures and no readiness or writes. Exercise
a hostile path beside a safe discrepancy, a stale preview after a concurrent edit, interrupted
activation, repeat recovery and old readers encountering an unsupported successor.

For every verifier row compare installed CLI, direct service, skill and trusted CI decisions.
Change a policy to false between preview and apply. Try authorizing the change from the same
branch by replacing the verifier, narrowing the scope or deleting the requirement. Expect a
protected-policy refusal with original inputs intact. Verify that a separate policy change
under the old authority applies only after activation. These are proposed acceptance cases.
They do not attest to any current branch protection or consumer repair.
