# Philosophy pack lifecycle requirements

<!-- mdcomposer:meta
title: "Philosophy pack lifecycle requirements"
kind: requirements
state: accepted
audience: internal
owner: repository-maintainer
updated: 2026-12-07
acceptance: "user:2026-12-07:worklogiq-maintainer-alignment"
-->

## Source and scope

Source: the December 7 WorkLogiq cross-repository DESIGN/PLAN alignment, followed by the maintainer's supplied alignment decisions and instruction to continue M1–M8. The existing [captured IDEA](../../../../ideas/idea-repository-hosted-shareable-philosophy-packs-962691e1a359.recon.md) retains its original identity. This feature implements M2; composition mechanics are M1 and private source extraction/adoption are separate dependent delivery slices.

The maintainer selected private GitHub Releases with immutable packed artifacts for initial private delivery, integrity-verified local acquisition and repeatable consumer upgrades. Public npm publication is separate and unapproved. Individual stories are not required for this initiative; the standing story-generation policy is unchanged.

## Required outcomes

| ID | Requirement |
| --- | --- |
| PP-01 | Read one small declarative `philosophy-pack.json` with versioned schema, stable pack identity, semantic version, ownership/license reference and stable document identities, relative Markdown paths, subjects, applicability and supporting-document references. Applicability is validated data; no scripts, predicates, dependency installation or source-repository code execution. |
| PP-02 | Pin explicit repository/source identity, selected ref and immutable revision. Preserve manifest/content hashes, selected identities, canonical local targets and last accepted generated-region identity in one compact consumer lock. Keep the complete selected source/support closure locally available outside the canonical reading hierarchy. |
| PP-03 | Use the existing mdcomposer engine for inherited content and canonical local link mapping. Preserve all authored bytes outside managed regions, including BOM and CRLF/LF where present. Preserve local metadata, navigation, additions and accepted exceptions. |
| PP-04 | Before replacement, verify cached source integrity and the last accepted generated-region identity. Unexpected managed edits, malformed markers, ambiguous ownership or stale inputs refuse before maintained writes. An upstream source hash alone does not prove the local generated body is unchanged. |
| PP-05 | The composed local philosophy is the canonical policy surface. Additions elaborate guidance; an explicit exception identifies the inherited obligation, scope, rationale and actual acceptance source. Upstream text cannot silently repeal accepted local requirements. |
| PP-06 | First adoption compares existing policy with proposed output and exposes semantic reconciliation. A textual diff cannot establish which statements are obsolete or exceptions. Changes affecting inherited documents with exceptions conservatively require semantic review. |
| PP-07 | Inspect/status and ordinary checks work offline from pinned local inputs and never follow an upstream branch. Only explicit acquisition/update operations contact a selected source. No ambient credentials enter lockfiles, plans, diagnostics or public artifacts. |
| PP-08 | Adoption/update support read-only preview, saved checked plans and no-write dry-run. Reuse existing preconditions, containment, writer coordination, snapshots, journals, resume and rollback. Distinguish intentional downgrade selection from interruption recovery. |
| PP-09 | Stable IDs survive source path renames. Remove/reselect/rename behavior must preserve authored additions and exceptions; removal cannot silently delete local content. Duplicate IDs/targets, unsupported metadata and unsafe paths/archives refuse. |
| PP-10 | Bound acquisition by file count, size, depth and closure. Reject traversal, case collisions, symlink/junction escapes and unsafe archives. Do not copy an arbitrary repository tree. External documents are untrusted inputs and cannot grant authority. |
| PP-11 | Initialization delegates to the same adopter after whole-request readiness checks. Existing `stavel update` and `stavel skills update` continue to refresh managed skills only. Do not reset an adopter's pinned baseline or accepted configuration. |
| PP-12 | PHILOSOPHY routes local additions, scoped exceptions and upstream proposals explicitly. No automatic upstream propagation. Preserve detailed normative content, examples, technology applicability and concise provenance; do not replace them with generic summaries. |
| PP-13 | Generic tools and exports must not contain private pack text, snapshots, product fixtures or private source closure. Private intra-organization extraction does not assign an open-source license. Verify npm tarballs and relocated skill exports as well as source allowlists. |

## Acceptance boundaries

The [test plan](philosophy-packs.test-plan.md) supplies required observable cases. Passing structural checks does not prove semantic policy fidelity. The primary coordinator owns final shared interface/schema choices, version pins, manifests, lockfiles and release sequencing. The feature remains incomplete until real commands, recovery, offline operation and packed/relocated runtime consumption pass independent review.
