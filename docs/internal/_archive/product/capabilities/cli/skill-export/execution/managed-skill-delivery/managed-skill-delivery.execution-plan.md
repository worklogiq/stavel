# Managed skill installation, refresh and verification: execution plan

<!-- mdcomposer:meta
title: "Managed skill installation, refresh and verification: Execution plan"
kind: execution-plan
state: complete
audience: internal
owner: "repository-maintainer"
updated: 2026-11-30
-->

## Selected planning scope

The owner's PLAN instruction selects these source designs for packet preparation. Manifest review kind is design-selection; it is not accepted technical review or an exception. Current input hashes describe the uncommitted working tree, not a merge. This PLAN does not authorize EXECUTE or publication.

## Source designs

- [managed-skill-installation.design.md](<../../../../../../../product/capabilities/cli/skill-export/managed-skill-installation.design.md>); SHA-256: 5ac24cdd8cb9b11f7e224f49a06d40f6c84e4ef8d3db8ec1047a133aad77d211
- [first-npm-release.requirements.md](<../../../../../../../product/contracts/framework/first-npm-release.requirements.md>); SHA-256: 8449b99c8145eb2300c82d766253901d39a76a256c4fd1a6f7c01ce802e6591b
- [first-npm-release.test-plan.md](<../../../../../../../product/contracts/framework/first-npm-release.test-plan.md>); SHA-256: 852fac17d8ccfe18340230f9c1900ca2766c34edb30d1c935207ee61a665179d
- [global-installation-and-skill-availability.recon.md](<../../../../../../../product/capabilities/skill/guided-workflows/global-installation-and-skill-availability.recon.md>); SHA-256: f3f7077f8afb9129c712e1da78e3935d0612a8e4751368c0be3e944d47047f88

## Canonical slices

| Slice | Coherent work | Local predecessor |
| --- | --- | --- |
| [skill-01-baseline](<./skill-01-baseline.execution-slice.md>) | Select the managed skill contract and compatibility baseline | None locally |
| [skill-02-managed-core](<./skill-02-managed-core.execution-slice.md>) | Deliver reusable managed export plans, receipts and recovery | skill-01-baseline |
| [skill-03-host-entrypoints](<./skill-03-host-entrypoints.execution-slice.md>) | Deliver selected host adapters and pre-adoption skill setup | skill-02-managed-core |
| [skill-04-refresh-removal](<./skill-04-refresh-removal.execution-slice.md>) | Deliver content-aware refresh and preserving managed removal | skill-03-host-entrypoints |
| [skill-05-release-evidence](<./skill-05-release-evidence.execution-slice.md>) | Verify packed multi-repository and supported-host skill delivery | skill-04-refresh-removal |

Slice files own complete objectives, endpoints, required mechanisms and checks. The [macro tracker](<./managed-skill-delivery.macro-execution.md>) is derived from canonical machine blocks; all slices start planned.

## Readiness and future cross-packet requirements

- [skill-01-baseline](<./skill-01-baseline.execution-slice.md>): DECISION WORK ONLY: resolve material host/scope/setup/refresh/compatibility choices and the scoped accepted-contract amendment. Planning-file presence is not acceptance. Routine reversible internal choices can be selected with rationale under the eventual task; do not create a ceremonial questionnaire.

- [skill-02-managed-core](<./skill-02-managed-core.execution-slice.md>): NOT YET IMPLEMENTATION-READY: require the named local predecessor complete and integrated, and the actual selected skill-01 contract. No future unmerged safety repair may be needed to make this endpoint coherent.

- [skill-03-host-entrypoints](<./skill-03-host-entrypoints.execution-slice.md>): NOT YET IMPLEMENTATION-READY: require the named local predecessor complete and integrated, and the actual selected skill-01 contract. No future unmerged safety repair may be needed to make this endpoint coherent.

- [skill-04-refresh-removal](<./skill-04-refresh-removal.execution-slice.md>): NOT YET IMPLEMENTATION-READY: require the named local predecessor complete and integrated, and the actual selected skill-01 contract. No future unmerged safety repair may be needed to make this endpoint coherent.

- [skill-05-release-evidence](<./skill-05-release-evidence.execution-slice.md>): DEPENDENT: require prior local slices integrated and actual feature/host evidence. Consume the onb-03 full-suite finding resolution where necessary. This verifies a provisional feature artifact, not the final rel-03 release candidate.

The [coordination plan](<../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/first-npm-release.execution-plan.md>) owns the intended external dependency graph and integration rules. No future sibling packet is supplied as completed prerequisite evidence. Qualify genuine results at local gates before any dependent execution.

## Compatibility and execution boundaries

Preserve accepted repository instructions, configuration/baseline pins, templates, source/capture identities and existing guard/refusal/recovery behavior. Keep the complete catalog-derived skill/runtime contract. No Git, external tracker, real host replacement or publication authority is created by PLAN.

The owner answered the PLAN story question: execution slices only. These four packets contain no local stories. This task-scoped answer leaves standing ask configuration unchanged and supplies no external issue authority.

## Closure and next action

Use packet read to verify current source hashes and local states. Before executing, resolve the named material design choices and actual integrated prerequisites; implement only a separately authorized ready scope. Preserve prior failures and unavailable host/CI checks. Complete a slice only with real result/check/review sources through supported packet operations. Archive only after the whole packet closes; this PLAN closes no implementation.

## Planning detail

CLI skill-export owns reusable managed export/ownership/receipt operations; CLI adapters own parsing/output/exits and host adapters own discovery paths/metadata/reload. Keep one shared schema owner and meaningful colocated service tests, API integration beside src/index.ts and package checks beside package.json. Preserve export-skill refusal and complete catalog-derived matching runtime/assets/notices. Hashes establish byte relationships, not publisher or semantic correctness. Skill setup works before adoption and does not depend on init. Resolve material support/effect policy and record routine reversible details without inventing a mandatory questionnaire.


## Continued execution: verified mechanics before host acceptance

The reviewed refresh-implementation-order decision separates implementation verification from host acceptance. Original schedule history and every required check remain intact. skill-04 now requires completed skill-02 and completed release-init-integration/INIT-00; skill-05 requires both skill-04 and the still-incomplete skill-03 host endpoint. This does not mark host acceptance complete.
