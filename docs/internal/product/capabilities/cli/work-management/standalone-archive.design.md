# Standalone work archival

<!-- mdcomposer:meta
title: "Standalone work archival"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-06
-->

## Scope and authority

Source: user request, 2026-12-06, native standalone IDEA/work archival and bounded adjacent lifecycle audit. This design is selected for implementation by that request; no independent approval or delivery permission is claimed. Work management owns the operation; capture, historical proof handling and the skill are consumers. Existing packet archive remains the delivery-packet operation.

`work archive --id ID --instruction SOURCE` selects an existing standalone record. Optional `--capability OWNER` disambiguates legacy capability/native owner identities. `--input FILE` accepts the same selection plus explicitly named companion paths and an optional replacement identity. Default output is a non-writing MigrationPlan; `--apply` applies it, `--apply --dry-run` preflights it, and `apply --plan FILE` applies a saved plan. Existing `migrate resume/rollback --journal` owns interruption recovery. JSON output exposes checked operations and hashes. No fabricated packet or second journal implementation is needed.

The effective configuration selects backend, owners, work paths, documentation vocabulary and archive root. Archive mirrors paths relative to the most specific documentation root, preserving typed filenames. Multiple roots with ambiguous destinations, collisions, unsafe/symlink paths, frozen historical targets, packet-backed authority and governance-authority moves refuse. Explicit companions are Markdown documents, never implicit siblings/directories or another work authority. A replacement must identify a distinct existing record; its bytes must remain unchanged or planning refuses.

Legacy JSON remains the authority for legacy work. Markdown-native records retain their native authority at the archived path, including when the archive root is outside the ordinary discovery roots. Physical placement is an `archive` fact and history event, separate from work status, phase, implementation status, acceptance, cancellation or supersession. Original capture blocks and source text remain intact; document lifecycle metadata changes to an allowed historical state without claiming implementation. Request-ID lookup follows rebased current pointers and discovers archived native identities.

Current links move under configured historical context; record/source/tracker pointers follow their targets. Historical source references retain exact proof identities, using existing reference-rebase events and retained-object/location mechanisms. Work-origin reference events identify the actual work ID, never an invented packet. Unsupported or stale proof graphs refuse before writes. Saved previews bind configuration, source bytes, discovery inventories and destination absence. Applied/recovered retries resolve the archived identity and produce no duplicate history. Changing replacement/companions on a retry requires a separate explicit operation.

`--performed-by agent` means agent-assisted semantic authorship, not agent invocation. Ordinary deterministic operations can be invoked by agents without that flag. Preserve the ordinary work-writer provenance refusal; archive uses the established generic checked-plan provenance and warning mechanism. The audit must identify whether a supported semantic repair command exists rather than pretending the SDK is a CLI workflow.

## Execution plan

Readiness: user has authorized design, implementation and verification; no material ownership choice remains. Governing contracts: CLI philosophy, work-management design, service test obligations and repository testing/colocation philosophy. No adoption, backend migration, release or Git delivery is in scope.

1. Implement standalone selection, guarded mapping, work history and shared historical reference integration with truthful work provenance. Preserve packet behavior.
2. Wire checked CLI preview/apply/saved-plan behavior, help, public contracts and skill/prompt routing. Keep modules cohesive and within selected lint limits.
3. Exercise actual built CLI processes for both backends, custom legacy paths/archive roots, preview zero writes, original identity/text, companions, replacements, references, retries, stale inputs, unsafe paths/collisions and interrupted application/recovery.
4. Audit adjacent lifecycle commands against actual implementation/tests. Record a coverage matrix with confirmed gaps, adequate commands and unverified limitations; implement only directly necessary archive integration.
5. Run focused tests, npm test and npm run check. Record actual results and remaining limitations. No claim that structural checks prove host behavior.

## Evidence and adjacent audit

Implementation results and the lifecycle coverage matrix will be recorded in the [archive verification record](standalone-archive.recon.md).

Implementation and verification are complete for the requested standalone archive scope; the linked record contains actual checks, scoped self-review, supported refusal boundaries and prioritized adjacent gaps. Design selection does not claim independent approval, a release or delivery authorization. Original capture sources can be explicit companions of a promoted task after identity verification; request retries resolve the archived current record and separately retain the original intent source. Repository-wide discovery is captured before reference rendering, with checked ignore controls and portable collision refusal.
