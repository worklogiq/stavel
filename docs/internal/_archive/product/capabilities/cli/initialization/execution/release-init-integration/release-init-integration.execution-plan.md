# First-release initialization and managed-skill integration: execution plan

<!-- mdcomposer:meta
title: "First-release initialization and managed-skill integration: Execution plan"
kind: execution-plan
state: complete
audience: internal
owner: "repository-maintainer"
updated: 2026-11-30
-->

## Selected planning scope

The owner's PLAN instruction selects these source designs for packet preparation. Manifest review kind is design-selection; it is not accepted technical review or an exception. Current input hashes describe the uncommitted working tree, not a merge. This PLAN does not authorize EXECUTE or publication.

## Source designs

- [first-release-initialization.design.md](<../../../../../../../product/capabilities/cli/initialization/first-release-initialization.design.md>); SHA-256: 0d09ba896914872076529ce5eb8c1be88f790b8dbf70a630680abd6f9dfb9a6b
- [managed-skill-installation.design.md](<../../../../../../../product/capabilities/cli/skill-export/managed-skill-installation.design.md>); SHA-256: 5ac24cdd8cb9b11f7e224f49a06d40f6c84e4ef8d3db8ec1047a133aad77d211
- [first-npm-release.requirements.md](<../../../../../../../product/contracts/framework/first-npm-release.requirements.md>); SHA-256: 8449b99c8145eb2300c82d766253901d39a76a256c4fd1a6f7c01ce802e6591b
- [first-npm-release.test-plan.md](<../../../../../../../product/contracts/framework/first-npm-release.test-plan.md>); SHA-256: 852fac17d8ccfe18340230f9c1900ca2766c34edb30d1c935207ee61a665179d

## Canonical slices

| Slice | Coherent work | Local predecessor |
| --- | --- | --- |
| [INIT-01](<./init-01.execution-slice.md>) | Verify the shared installer prerequisite and select the init orchestration baseline | None locally |
| [INIT-02](<./init-02.execution-slice.md>) | Deliver coherent selected-skill readiness on every initialization route | INIT-01 |
| [INIT-03](<./init-03.execution-slice.md>) | Verify adversarial multi-destination initialization and compatibility | INIT-02 |
| [INIT-04](<./init-04.execution-slice.md>) | Verify the packed init experience and reconcile public handoff | INIT-03 |

Slice files own complete objectives, endpoints, required mechanisms and checks. The [macro tracker](<./release-init-integration.macro-execution.md>) is derived from canonical machine blocks; all slices start planned.

## Readiness and future cross-packet requirements

- [INIT-01](<./init-01.execution-slice.md>): SEMANTICALLY BLOCKED: require the completed/integrated managed-skill-delivery endpoint, actual reusable API/receipts/recovery evidence and selected choices. No such future proof is entered as prerequisiteEvidence. Mechanical readiness alone does not satisfy this gate.

- [INIT-02](<./init-02.execution-slice.md>): DEPENDENT: require the named local predecessor complete/integrated with actual checks. INIT-04 verifies a provisional packed integration artifact; final candidate acceptance belongs to rel-03. General non-guard reconstruction remains out of scope.

- [INIT-03](<./init-03.execution-slice.md>): DEPENDENT: require the named local predecessor complete/integrated with actual checks. INIT-04 verifies a provisional packed integration artifact; final candidate acceptance belongs to rel-03. General non-guard reconstruction remains out of scope.

- [INIT-04](<./init-04.execution-slice.md>): DEPENDENT: require the named local predecessor complete/integrated with actual checks. INIT-04 verifies a provisional packed integration artifact; final candidate acceptance belongs to rel-03. General non-guard reconstruction remains out of scope.

The [coordination plan](<../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/first-npm-release.execution-plan.md>) owns the intended external dependency graph and integration rules. No future sibling packet is supplied as completed prerequisite evidence. Qualify genuine results at local gates before any dependent execution.

## Compatibility and execution boundaries

Preserve accepted repository instructions, configuration/baseline pins, templates, source/capture identities and existing guard/refusal/recovery behavior. Keep the complete catalog-derived skill/runtime contract. No Git, external tracker, real host replacement or publication authority is created by PLAN.

The owner answered the PLAN story question: execution slices only. These four packets contain no local stories. This task-scoped answer leaves standing ask configuration unchanged and supplies no external issue authority.

## Closure and next action

Use packet read to verify current source hashes and local states. Before executing, resolve the named material design choices and actual integrated prerequisites; implement only a separately authorized ready scope. Preserve prior failures and unavailable host/CI checks. Complete a slice only with real result/check/review sources through supported packet operations. Archive only after the whole packet closes; this PLAN closes no implementation.

## Planning detail

Reuse src/guided.service.ts, src/initialization.service.ts and src/stavel.cli.ts with their actual tests; doctor changes remain bounded to its allowlisted shared readiness/repair contract. Init consumes the real managed installer instead of duplicating export/ownership/receipt logic. Preserve both guided and explicit name-plus-answers routes, manual adoption, exact pinned completion, guards and separate-root recovery. Existing repeat-initialization remains a separate active work item for general non-guard reconstruction. Only actual integrated managed-skill evidence satisfies INIT-01; local file presence and design hashes do not establish a merge.


## Explicit scheduling amendment, 2026-12-01

The [reviewed scheduling decision](../../../../../../../product/capabilities/skill/guided-workflows/release-implementation-scheduling.decision.md) separates implementation qualification from final host/release acceptance. The original table and gate text above are retained as the original schedule; the current canonical manifest applies the following explicit amendment. No existing required check or pinned design digest is removed or weakened.

- New INIT-00 qualifies the actual completed managed core and demonstrated CLI mechanics. Only managed-skill-delivery/skill-02-managed-core is recorded as its completed external prerequisite.
- INIT-02 now depends on INIT-00. INIT-03 continues to depend on INIT-02.
- INIT-04 requires both INIT-03 and original INIT-01, preserving full upstream host/release qualification before final init artifact acceptance.
- Original INIT-01 remains incomplete under every original check. Its host/release obligations, skill-03/05 acceptance and release/publication boundaries remain unchanged.

The new gate must pass real source-backed checks and review before INIT-02 starts. No implementation or acceptance is completed by this scheduling amendment. The existing machine blocks remain byte-identical; only the new gate is factory-generated.
