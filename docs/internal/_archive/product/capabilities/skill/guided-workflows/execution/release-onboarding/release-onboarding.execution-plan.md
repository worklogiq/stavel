# First-release public onboarding, diagram and verification: execution plan

<!-- mdcomposer:meta
title: "First-release public onboarding, diagram and verification: Execution plan"
kind: execution-plan
state: complete
audience: internal
owner: "repository-maintainer"
updated: 2026-11-30
-->

## Selected planning scope

The owner's PLAN instruction selects these source designs for packet preparation. Manifest review kind is design-selection; it is not accepted technical review or an exception. Current input hashes describe the uncommitted working tree, not a merge. This PLAN does not authorize EXECUTE or publication.

## Source designs

- [public-onboarding.design.md](<../../../../../../../product/capabilities/skill/guided-workflows/public-onboarding.design.md>); SHA-256: d1fc6d3a263318cb3918329e45d40b7efdcaa98b395ae24e6f8ecd478082e38f
- [first-npm-release.requirements.md](<../../../../../../../product/contracts/framework/first-npm-release.requirements.md>); SHA-256: 8449b99c8145eb2300c82d766253901d39a76a256c4fd1a6f7c01ce802e6591b
- [first-npm-release.test-plan.md](<../../../../../../../product/contracts/framework/first-npm-release.test-plan.md>); SHA-256: 852fac17d8ccfe18340230f9c1900ca2766c34edb30d1c935207ee61a665179d

## Canonical slices

| Slice | Coherent work | Local predecessor |
| --- | --- | --- |
| [onb-01](<./onb-01.execution-slice.md>) | Publish truthful onboarding for delivered CLI and workflow behavior | None locally |
| [onb-02](<./onb-02.execution-slice.md>) | Verify the selected README Mermaid workflow rendering | None locally |
| [onb-03](<./onb-03.execution-slice.md>) | Diagnose and resolve the hook-init full-suite timing failure | None locally |
| [onb-04](<./onb-04.execution-slice.md>) | Qualify managed-skill and init evidence before documenting future setup | None locally |
| [onb-05](<./onb-05.execution-slice.md>) | Integrate and verify public setup, update and recovery guidance | onb-01, onb-02, onb-03, onb-04 |

Slice files own complete objectives, endpoints, required mechanisms and checks. The [macro tracker](<./release-onboarding.macro-execution.md>) is derived from canonical machine blocks; all slices start planned.

## Readiness and future cross-packet requirements

- [onb-01](<./onb-01.execution-slice.md>): Independent scope for a future EXECUTE instruction. Verify the actual working-tree baseline and declared tool/source prerequisites before starting; no implementation is authorized by this PLAN.

- [onb-02](<./onb-02.execution-slice.md>): Independent scope for a future EXECUTE instruction. Verify the actual working-tree baseline and declared tool/source prerequisites before starting; no implementation is authorized by this PLAN.

- [onb-03](<./onb-03.execution-slice.md>): Independent scope for a future EXECUTE instruction. Verify the actual working-tree baseline and declared tool/source prerequisites before starting; no implementation is authorized by this PLAN.

- [onb-04](<./onb-04.execution-slice.md>): SEMANTICALLY BLOCKED: require actual completed/integrated managed-skill feature evidence and INIT-04 evidence plus selected product choices. The packet reader may list this local dependency-free gate as ready; that is only mechanical eligibility, not implementation readiness.

- [onb-05](<./onb-05.execution-slice.md>): DEPENDENT: require onb-01 through onb-04 complete with real evidence. Use a provisional integrated package for guide verification; do not wait on rel-03 final candidate or publication.

The [coordination plan](<../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/first-npm-release.execution-plan.md>) owns the intended external dependency graph and integration rules. No future sibling packet is supplied as completed prerequisite evidence. Qualify genuine results at local gates before any dependent execution.

## Compatibility and execution boundaries

Preserve accepted repository instructions, configuration/baseline pins, templates, source/capture identities and existing guard/refusal/recovery behavior. Keep the complete catalog-derived skill/runtime contract. No Git, external tracker, real host replacement or publication authority is created by PLAN.

The owner answered the PLAN story question: execution slices only. These four packets contain no local stories. This task-scoped answer leaves standing ask configuration unchanged and supplies no external issue authority.

## Closure and next action

Use packet read to verify current source hashes and local states. Before executing, resolve the named material design choices and actual integrated prerequisites; implement only a separately authorized ready scope. Preserve prior failures and unavailable host/CI checks. Complete a slice only with real result/check/review sources through supported packet operations. Archive only after the whole packet closes; this PLAN closes no implementation.

## Planning detail

Owning surfaces are README.md, CONTRIBUTING.md, docs/public/index.md and typed public guides. Reuse canonical public CLI/configuration/workflow/guard owners. Include CONTRIBUTING.md in the actual npm archive when README links it, and explicitly reconcile its conventional filename exception. Timeout diagnosis belongs beside src/stavel.cli.test.ts and the actual init/guard implementation; retain both the failed full run and isolated pass. Current-feature docs and diagram/source verification are independent of the installer. Final installer/init documentation qualifies genuine upstream evidence and uses a provisional package, preserving truthful support/publication limits.
