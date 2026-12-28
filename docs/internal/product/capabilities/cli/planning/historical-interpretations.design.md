# Resolving a legacy reference or owner without changing history

<!-- mdcomposer:meta
title: "Record-scoped historical interpretations"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-27
-->

## Decision requested

Amend only the interpretation step of [story retirement](story-retirement.design.md).
The existing [association workflow](../work-management/tracker-interoperability.design.md)
remains responsible for issue roles. No conversion, global aliases, new work
backend, automatic path selection, remote lookup or acceptance change.

**AI-assisted interpretation warning.** This proposal uses the maintainer's
2026-12-27 continuation instruction, sections 1 and 2, attachment
9d52d0b9-5793-4530-8bcd-ff0c23957539. The maintainer supplied the meanings.
The proposed storage and behavior still require DESIGN approval.

## Reproduced boundary

In a disposable copy of the 1,240 visible files from working set
aa0f3feacdebf22dac90da441299424d75f4cba4124759083e96387b8004b08e,
use the 0.4.0 archive b5e9dcc43f20454246cb5be45538d369c0e7049100c3029c98fa0a683671eb40.
Inspect work legacy-inventory. Select the deferred adapter group with the
current digest, every incoming ID, original work ID and a repository
decision reference and hash. The reader reports two unresolved edges
and three ownership conflicts. The preview rejects the report before
examining that decision. Even a successful mapping preview retains the
source in place and has no interpretation writer.

Query work associations for the skill TASK ending 90e9e26d94d4. For each
issue 23 through 27 supply its current fingerprint, scoped digest, local
disclosure approval, tracking role and primary false to planAssociation.
All five refuse because the remaining reasons are outside role review.
Packaged and relocated work legacy-preview, associate --preview and
associate --dry-run for issue 23 returned 1. No apply attempted.
Temporarily appending one LF in the disposable story invalidated the
inventory digest. Restoring it recovered the original digest. Sorted JSON
path and SHA-256 pairs before and after matched
8fedfdabcc18d5018195c54476dd03d07e9ec01e892019c70b8430d9b36e487e.
No selected input, original text or history was rewritten in the checkout.

The collector reads a base from the pointer or adjacent storyBase. The
inventory compares the document owner to the capability ID or capability
owner. Neither admits a reviewed, narrowly scoped interpretation of an
otherwise ambiguous original value. Resolving the path by existence,
changing a capability owner or ignoring non-role findings is unsafe.

## Smallest proposed change

Extend the existing legacy inventory and mapping operation with an explicit
interpretation mode. Keep ordinary preview read-only and strict. Use one
existing repository decision document as the authoritative source. Add a
versioned, machine-readable section to that decision and reference its exact
path, section and content digest from the applicable existing work record
through the checked work writer. Reuse existing evidence retention, work
history and recovery. Store no second copy of the interpreted facts. Reuse
one decision for several items with separate target bindings. A read-only
or archived item must not be reopened to attach proof. Allow a selected
active coordinating record in the same work inventory to carry the reference
when it names the affected identity and has explicit authority for that scope.
Without a writable authorized carrier, keep the result unavailable.

- Bind each occurrence to scope, representation, work ID, original file,
  field including history position, raw pointer and edge fingerprint. Select
  exactly one safe base. Recompute its target and anchor, verify target hash
  and reject escapes, aliases, collisions or multiple identities.
- Bind each ownership judgment to one document path and hash, its observed
  owner, the exact native identity and capability. Permit only reconciliation
  with the existing native owner. Preserve both observed and interpreted facts.
  A reassignment is a different operation.
- Require a current inventory digest at preview and apply, attributable
  maintainer instruction, validated decision content and exact reviewed diff.
  Project the tentative interpretations through normal validation before any
  write. Permit only the named ambiguities to resolve. Report every residual
  finding. Refuse inconsistent or duplicate decisions, stale proofs, unsafe
  targets, unrelated edits and new ambiguity. Never bless a bad inventory.
- After application validate the selected input fields and target bytes
  independently of the carrier's whole-file hash. An unrelated status update
  must not invalidate its own evidence. A changed field, target, owner,
  authority or decision reopens the affected finding. An old reader must
  continue to report uncertainty or refuse, never infer approval.
- Use the current work plan preflight, dry-run, checked application and
  journal recovery for both stores. Repeat identical current interpretations
  without writes. Supersession requires explicit review and retains the
  earlier decision. A policy document or CLI flag alone cannot grant authority.

## First acceptance case after approval

The current and retained typed-adapter story pointers are repository-relative.
Deferred API adapter enforcement and version alias belong to cli. Configuration
profile ecosystem cutover belongs to skill. Preserve their task and IDEA IDs,
original labels, references, historical states and acceptance arrays.

Prove one partial resolution leaves four findings and the full set leaves
none in an isolated copy. Change each binding separately, test stale decisions,
cross-item reuse, interrupted apply, revoked recovery, exact rollback and replay.
Compare original history byte values, archive hashes and all criterion IDs.
Repeat independently before applying to the checkout.

Only then reread associations and use fresh previews for the five approved
tracking links. Keep each non-primary and local. Verify fingerprints after
each step, no duplicate edge, no provider calls, unchanged acceptance,
independent review and a fresh engineering-context assessment. Any remaining
uncertainty still blocks dependent operations. No release or CLOSE follows
from interpreting a historical reference.
