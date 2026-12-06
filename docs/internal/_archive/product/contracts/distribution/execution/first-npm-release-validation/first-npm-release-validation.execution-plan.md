# First npm release candidate preparation and acceptance: execution plan

<!-- mdcomposer:meta
title: "First npm release candidate preparation and acceptance: Execution plan"
kind: execution-plan
state: complete
audience: internal
owner: "repository-maintainer"
updated: 2026-11-30
-->

## Selected planning scope

The owner's PLAN instruction selects these source designs for packet preparation. Manifest review kind is design-selection; it is not accepted technical review or an exception. Current input hashes describe the uncommitted working tree, not a merge. This PLAN does not authorize EXECUTE or publication.

## Source designs

- [npm-release.design.md](<../../../../../../product/contracts/distribution/npm-release.design.md>); SHA-256: 87f6329a538ee6669ce7c548eac7a4979b798f6463ef7b163fcceec81a0144fc
- [first-npm-release.requirements.md](<../../../../../../product/contracts/framework/first-npm-release.requirements.md>); SHA-256: 8449b99c8145eb2300c82d766253901d39a76a256c4fd1a6f7c01ce802e6591b
- [first-npm-release.test-plan.md](<../../../../../../product/contracts/framework/first-npm-release.test-plan.md>); SHA-256: 852fac17d8ccfe18340230f9c1900ca2766c34edb30d1c935207ee61a665179d

## Canonical slices

| Slice | Coherent work | Local predecessor |
| --- | --- | --- |
| [rel-01](<./rel-01.execution-slice.md>) | Prepare the artifact and publication preflight procedure | None locally |
| [rel-02](<./rel-02.execution-slice.md>) | Qualify integrated prerequisite evidence and freeze the candidate inputs | rel-01 |
| [rel-03](<./rel-03.execution-slice.md>) | Build and accept the exact release candidate | rel-02 |
| [rel-04](<./rel-04.execution-slice.md>) | Perform separately authorized publication and clean registry verification | rel-03 |

Slice files own complete objectives, endpoints, required mechanisms and checks. The [macro tracker](<./first-npm-release-validation.macro-execution.md>) is derived from canonical machine blocks; all slices start planned.

## Readiness and future cross-packet requirements

- [rel-01](<./rel-01.execution-slice.md>): PREPARATION ONLY: inventory current artifact/procedure and record open inputs. Actual version/support/dependency/access facts must be selected/proven before later candidate or publication steps; this slice grants no external write.

- [rel-02](<./rel-02.execution-slice.md>): SEMANTICALLY BLOCKED: require genuine integrated managed-skill, init and final-onboarding closure/results, diagram rendering and the full-suite finding resolution. Inspect real source revision/evidence hashes before declaring this qualification complete.

- [rel-03](<./rel-03.execution-slice.md>): DEPENDENT: require rel-02 complete against real integrated upstream evidence and selected release policies; freeze and verify the exact final candidate, preserving unavailable/failing checks.

- [rel-04](<./rel-04.execution-slice.md>): SEPARATE AUTHORITY REQUIRED: even after rel-03 acceptance, require a concrete future user instruction covering scope/version/tag/artifact and authenticated publishing. No prior PLAN, source commit or generic permission supplies this authority.

The [coordination plan](<../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/first-npm-release.execution-plan.md>) owns the intended external dependency graph and integration rules. No future sibling packet is supplied as completed prerequisite evidence. Qualify genuine results at local gates before any dependent execution.

## Compatibility and execution boundaries

Preserve accepted repository instructions, configuration/baseline pins, templates, source/capture identities and existing guard/refusal/recovery behavior. Keep the complete catalog-derived skill/runtime contract. No Git, external tracker, real host replacement or publication authority is created by PLAN.

The owner answered the PLAN story question: execution slices only. These four packets contain no local stories. This task-scoped answer leaves standing ask configuration unchanged and supplies no external issue authority.

## Closure and next action

Use packet read to verify current source hashes and local states. Before executing, resolve the named material design choices and actual integrated prerequisites; implement only a separately authorized ready scope. Preserve prior failures and unavailable host/CI checks. Complete a slice only with real result/check/review sources through supported packet operations. Archive only after the whole packet closes; this PLAN closes no implementation.

## Planning detail

Distribution owns candidate identity, actual package contents/licenses/dependency provenance, authenticated preflight and registry verification. The accepted snapshot policy needs an explicit release choice, not an assumed upstream publication. Record exact revision/tarball/export and selected support evidence. Provisional feature/init/onboarding trials precede final candidate freezing. Scope/access and publication authority are independent of available source or publishConfig; inspect ambiguous registry state before an authorized retry, and separately authorize corrective remote actions.
