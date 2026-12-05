# Combined initialization CLI and session verification

<!-- mdcomposer:meta
title: "Combined initialization CLI and session verification"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

Result: CLI, guided preparation and checked session-reset implementation delivered with focused and full Windows/Linux evidence. Canonical INIT-02 closure additionally consumes independent review and supported packet reconciliation. Packed init and actual host acceptance retain their separate gates; no package was published or pinned design changed. The scheduling amendment qualified implementation separately from host invocation acceptance.

## Implementation and defining mechanisms

[init.cli.ts](../../../../../../../../../src/initialization/init.cli.ts) is a command adapter over the [shared coordinator](./init-02-coordinator.verification.md), existing guided repository preparation and the managed installer. [stavel.cli.ts](../../../../../../../../../src/cli/stavel.cli.ts) routes every init command, including explicit name-plus-answers compatibility automation, through that adapter. The obsolete guard-only explicit init branch was removed. Both paths now include the same product overview, templates, empty pointer registry, selected guard behavior and separately owned skill child.

The adapter resolves selected target and explicit/saved host policy before asking repository questions. User skill scope is default; --skill-scope project uses the selected repository. --agent, --user-home and --save-selection retain their explicit meanings. Missing headless host and repository input returns one structured set of questions without waiting or writing. A stale, modified or foreign selected skill reports the preserving standalone update/conflict/recovery route, with no automatic refresh or repository changes.

Repository preparation uses [guided.service.ts](../../../../../../../../../src/guided/guided.service.ts) with persistSession false. It reads valid old progress in memory, never saves new CLI questionnaire progress, and ignores completed obsolete caches after healthy repository recognition. The lower-level API still persists resumable progress by default. Thus cancelled/interrupted CLI preparation does not promise saved new answers; application recovery belongs to the child journals.

An explicitly selected session reset is a strict descriptor derived only from the target's owning cache namespace. The guided owner binds canonical root/cache/file and original hash, checks locks without writes, and performs checked deletion under its exclusive cache lock. The coordinator seals that descriptor into the compound envelope, preflights it before any child effect and clears it only after both domains verify. A partial child failure preserves progress. Stale cache content, uncertain locks or an invalid namespace refuse; an absent cache creates no cache directory or lock. Preview, dry-run, decline and unresolved headless input remain read-only across every selected root.

Retained init previews contain a complete stavel-init-plan envelope at plan. The adapter refuses generic inner plans and conflicting target/source/host/skill-scope choices. Complete standalone bundle roots are normalized to their verified assets/framework repository owner before guided preparation; retained identity comparison remains against the canonical complete source. Repository then skills is the selected order, with both preflighted before the first mutation and separate journals/results thereafter.

Normal success reports concise child results, readiness and IDs rather than encoded bundled runtimes. Repository compatibility views remain available; children and overall ok own the combined result. Interactive previews show roots/destinations, operation details and selected cache cleanup before application. A verified no-op reports already-initialized, while the adapter consumes the coordinator's actual no-effect structural findings rather than returning success from preflight alone. Partial results preserve known completed children and unknown file counts remain null.

## Focused observations

Environment: Windows PowerShell, Node 20.19.6, task branch docs/workflow-ideas-research. All host destinations and selected caches are isolated fixtures. Controlled adapter fixtures contain the complete portable catalog/templates plus deliberately small runtime payloads; these prove orchestration, not full-artifact runtime or host invocation. Actual complete-runtime legacy cases are identified separately.

| Check | Actual observed result |
| --- | --- |
| TypeScript noEmit and coordinated npm run build | Passed after coordinator/session integration and source alias correction |
| Combined init adapter, existing CLI and help focus | 32/32 passed, zero failed/skipped, 254.977 seconds: 10 adapter cases, 14 existing CLI cases and 8 help cases |
| Existing real guard-init acceptance in that run | 27.1165 seconds against the unchanged 45-second limit; every original protected commit/push and scoped-control assertion passed |
| In-memory/reset guided subset | 6/6 passed, 20 unrelated cases filtered, 23.447 seconds; includes legacy session-lock/clear behavior and new namespace/hash/lock checks |
| Full guided regression after in-memory preparation change, before checked-cleanup addition | 24/24 passed, zero skipped, 132.070 seconds; subsequent checked-cleanup changes exercised by the six-case subset |
| Legacy CLI preservation, independently run by coordinator owner | Four selected cases passed with 70 unrelated cases filtered, 146.34 seconds; actual complete-package relocated CLI, story template setup, test placement setup and retained profile-default placement. One question-discovery regression also passed separately |
| Final no-op structural consistency regression | Passed, including actual healthy/manual byte/timestamp no-op and broken-link incomplete result with zero writes, 71.141 seconds |
| Final affected guard rerun with catalog inputs frozen | Passed the selected real guard case with 13 unrelated cases filtered, 79.354 seconds overall; timed first init 21.9138 seconds against 45 seconds, healthy repeat and every original guard assertion passed |
| git diff --check and TypeScript after final adapter projection | Passed |

Adapter cases cover combined missing-input questions and help; guided/explicit preview/dry-run; product/work augmentation; automatic aligned compatibility application; saved policy; healthy/manual no-op snapshots; retained compound/generic/conflicting plans; standalone root source aliases; stale/modified skill snapshots; terminal decline and concise success; explicit project confinement; real skill activation denial after repository success followed by owning recovery; and retained session reset, stale reset refusal, physical post-success clear and progress preservation after partial application.

Existing CLI fixtures now supply an explicitly selected isolated host. One matching complete Codex bundle is prepared before the existing timed guard assertion; the assertion still measures repository/guard init and retains 45 seconds. This is separate from missing-full-bundle performance acceptance. No original guard, preservation, story or placement assertions were removed. Non-Git fixtures explicitly disable guards and select root configuration where their existing assertions require it.

## Contrary evidence and corrections

The first new adapter/help run passed 15 of 17 cases; two first-application subprocesses hit this task's newly introduced 30-second development harness bound while concurrent real legacy fixture checks ran. No production timeout was changed. The new orchestration fixture bound was made explicit at 120 seconds with elapsed/status/signal diagnostics. The later 32/32 run above passed, preserving those earlier failures rather than treating them as product acceptance.

An initial all-guided scratch wrapper had a 120-second bound and returned only the TAP header/exit 1 without useful completed results. It is not counted as a pass. A direct full guided run then completed all 24 cases in 132.070 seconds. New in-memory cases also passed independently before the reset extension.

Independent read-only review found the complete-bundle source alias issue: managed inspection accepted a standalone root, while the repository helper was still receiving that raw root instead of assets/framework. Normalization and a real CLI prepare/retained-plan regression corrected it. Review also confirmed sealed reset ownership and failure/output boundaries.

During the final paired no-op/guard target, the no-op structural case passed and timed guard init passed in 26.6605 seconds, but its subsequent repeat refused because this agent edited the catalog-sourced public CLI contract during the running trial. That invalidated repeat is retained as changed-source refusal, not guard acceptance. All catalog inputs were then frozen; the affected guard rerun passed with timed init 21.9138 seconds, successful healthy repeat and all original guard assertions. The earlier full 32/32 run remains a separate successful snapshot.

## Remaining integration boundaries

The integration owner must complete npm test/npm run check against stable source, qualify actual packed init from INIT-04, and reconcile slice/work state through supported operations. Host discovery, reload and successful model invocation remain separately qualified; installed-byte readiness never invents that proof. This adapter did not change doctor repair scope, package dependencies, baseline pins, source designs, canonical execution blocks or work records. No commit, push, npm publication or real user-home skill replacement occurred.

## Final integrated qualification

The integration obligation above is now satisfied for the delivered source endpoint. The [complete platform record](../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/continued-platforms.verification.md) preserves actual logs, source identity, skips and limits: Windows Node 20.19.6 passed 479 of 480 tests, zero failures, one skip, in 431.373 seconds; native Ubuntu/Node 24.11.0 passed 478 of 480, zero failures, two skips, in 105.033 seconds. Both repository checks passed without diagnostics or notes. The guarded actual CLI case passed on both, with native Linux first init taking 4.333 seconds under the original 45-second bound. All 448 frozen files remained identical across the Linux run.

The suite includes every final adapter, guided reset, coordinator and preserved legacy CLI case. Independent review and supported packet transitions determine canonical INIT-02 closure. Packed init prequalification, adversarial composition assurance and genuine selected-host invocation remain separately reported; neither model-turn exit zero nor installed file readiness substitutes for those results. No remote CI matrix or published npm package is claimed.
