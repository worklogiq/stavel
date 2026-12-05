# First-release repository initialization and skill readiness

<!-- mdcomposer:meta
title: "First-release repository initialization and skill readiness"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-11-30
-->

## Scope and authority

The [first npm release requirements](../../../contracts/framework/first-npm-release.requirements.md) own release scope and acceptance. This draft defines the initialization portion: preserve delivered repository setup recognition, give partial or damaged setups truthful diagnostics, and coordinate installation of the selected host skill on first and repeated init. The skill-owned initiative coordinates delivery; this document creates no competing work status or release approval.

The accepted [repeat initialization decision](repeat-initialization.decision.md) remains authoritative: recognize validated manual adoption without requiring registration, avoid restarting healthy onboarding, and offer preserving previews for supported gaps. The [initialization design](initialization.design.md) owns the existing setup contract. The sibling [managed skill installation design](../skill-export/managed-skill-installation.design.md) owns host destinations, receipts, complete exports, freshness, replacement, recovery and cleanup. This document calls that operation; it does not define another skill installer.

The source-backed [CLI work record](../cli.status.json) still declares repeat-initialization active in verification/REVIEW with implementation partial. Its next action includes review of delivered behavior and separate design of broader non-guard reconstruction. Preparing this release design does not close or rewrite that record. Technical choices below are proposed until selected; no installation, code change or publication is authorized by the existence of this file.

## Delivered baseline and release gap

| Concern | Observed implementation and evidence | First-release treatment |
| --- | --- | --- |
| Repository scope and selected policy | [Guided scope discovery](../../../../../../src/guided/guided.service.ts) honors explicit target and reports competing boundaries. Configuration resolves the committed entrypoint before defaults. | Retain this boundary; global npm installation must not make its package directory the target repository. |
| Healthy installed repeat | Shared readiness runs before obsolete onboarding caches; ordinary repository edits do not restart healthy onboarding. The original installed track is reused. | Preserve zero repository writes and zero repeated repository questions when no change is requested. |
| Healthy manual/source adoption | Valid selected configuration, instruction routing and owner documents can establish readiness without .stavel.json. | Do not create an installer manifest or copy another framework merely to recognize adoption. |
| Partial setup | [Initialization readiness](../../../../../../src/initialization/initialization.service.ts) identifies selected component gaps. Supported guard-only completion has a checked preview; other gaps can return incomplete. | Preserve exact diagnostics and existing bounded repairs; broader reconstruction is deferred below. |
| Diagnosis and supported repairs | [Doctor](../../../../../../src/doctor/doctor.service.ts) shares readiness, can restore missing pinned assets when exact bytes exist, migrate supported work schemas and plan selected guard repair. | Preserve these allowlisted operations, explicit alignment and stale-input refusal. |
| Host skill availability | Current readiness has no host-skill component. A healthy repeat returns already-initialized before any host installation. The explicit name/answers CLI path also bypasses guided preparation. | Add the shared managed skill inspection/ensure boundary to every init path. This is missing behavior, not an existing guarantee. |

The [guided tests](../../../../../../src/guided/guided.service.test.ts) cover healthy repeat before stale/corrupt cache inspection, manual adoption without registration, exact partial gaps, stale-session refusal and guard-only completion. [Doctor tests](../../../../../../src/doctor/doctor.service.test.ts) cover the supported repair boundary. The [delivery verification](../../skill/guided-workflows/ideas-delivery.verification.md) records bounded Windows/Linux relocated-init trials. Those historical results do not verify the proposed host-skill integration or establish first-release acceptance.

## Two readiness results

Repository adoption and agent skill availability are separate observations. The orchestrator returns both and derives overall completion from the selected requested scope. Repository readiness retains its existing ready, partial and unconfigured meanings. Host inspection reports the installed identity, source provenance, compatibility, intended destination, supported discovery evidence and any missing choice or conflict through the managed installation contract.

The following table defines proposed orchestration, not a new persisted schema:

| Repository condition | Required behavior |
| --- | --- |
| Absent selected setup | Discover the target and gather only applicable unanswered adoption choices. Align selected configuration and owner mappings before generation. Inspect the selected skill and include any required host work in the same reviewable operation. Do not add Stavel as a project dependency unless explicitly selected. |
| Healthy installed setup, no requested policy change | Reuse durable setup, original install identity and track. Skip repository onboarding and ignore obsolete completed-session answers. Inspect/ensure the selected host skill before reporting the whole requested setup complete. A missing skill produces host work without regenerating repository files. |
| Healthy manual/source adoption | Use the validated mapped owners and instructions. Leave the missing installer manifest missing. Run the same selected host-skill assessment; manual adoption neither proves nor prevents a user-level skill installation. |
| Partial setup with a supported preserving completion | Report precise gaps and the established choices used. Offer only the concrete supported completion/repair plan. Include skill inspection, but do not broaden repository repair to make the overall result appear healthy. |
| Partial/damaged setup outside supported repair | Return incomplete with affected component/path, evidence and next action. Require restoration or an explicitly aligned owner-specific repair; do not rerun onboarding as a generic reconstruction algorithm. Host installation can remain a separate explicitly requested operation. |
| Malformed/conflicting policy, unsafe destination, uncertain writer or unsupported schema | Refuse with the specific cause. Preserve files, caches and ownership. A healthy skill installation does not convert invalid repository evidence into success. |
| Explicit reconfiguration or baseline upgrade | Prepare the actual policy delta under existing alignment/migration rules. Reuse valid previous answers, protect edited files and keep repository baseline changes separate from skill refresh. |

A brief already-initialized repository result remains truthful when repository work is a no-op. Overall init success additionally requires every selected skill destination to satisfy its installation/compatibility contract. If host discovery needs a documented reload or manual verification, report that pending condition; do not call an untested host integration verified merely because files exist. Installation health and successful observed invocation remain distinguishable.

## Shared orchestration and host choices

1. Resolve the actual target, selected repository configuration and requested changes. Inspect repository readiness before consulting a completed onboarding cache. Share the inspection with doctor rather than duplicating a second readiness implementation in the CLI or skill prompt.
2. Resolve explicitly supplied and saved host/scope choices through the managed installation owner. A global CLI can serve multiple repositories; a selected user-scope skill should be reused across them. Do not guess that every detected agent is selected or persist personal absolute destinations in committed project policy.
3. Inspect the selected complete skill, including instructions, referenced assets and runtime provenance. Delegate missing, current, stale and modified cases to the managed installer. Package-version equality alone does not establish freshness. Host name collisions and host precedence are reported by its adapter; init must not assume that a project skill overrides a user skill.
4. Gather only genuinely unresolved choices. An existing explicit host selection, custom location or scoped answer is reusable. Missing selection remains distinguishable from an explicit supported omission; the release requirements determine whether such an omission is permitted. Do not mark required skill availability complete when it was skipped or its host is unsupported.
5. Build the repository child plan and any host-installation child plans. Review all destinations, configuration/receipt changes, checks and recovery boundaries before applying the selected operation. Reuse the same child operation in guided init, the explicit name/answers compatibility path, standalone skill setup and reviewed repair.
6. After application, reinspect both domains and run their selected verification. Report repository effects, skill effects, remaining gaps and recovery instructions separately. Do not execute detected project scripts, initialize Git, contact services or install project dependencies as a side effect of these checks.

Host skill setup must also be available before repository adoption through the sibling installation interface, so an agent can discover Stavel to help with adoption. Init coordinates that existing operation; requiring an adopted repository merely to install the skill would create a circular prerequisite.

## Preview, dry-run and application boundary

An init preview must describe every selected destination, including paths outside the repository, before application. Use an orchestration envelope containing independently validated repository and host child plans rather than weakening the repository plan's containment rule to allow arbitrary home-directory writes. Each child binds its own canonical root, selected source identity, current inputs, expected ownership and content hashes. Exact envelope/schema/flag spelling belongs to implementation design and compatibility review.

Preview and dry-run write no repository files, host skills, receipts, directories, session answers, locks or journals. They do not modify Git configuration or install an npm dependency. Missing choices are returned in memory as structured questions; preview must not leave a draft answers file in the target or save new personal host preferences. Dry-run checks child-plan preconditions for all destinations, including known conflicts, before reporting a viable operation.

For application, preflight all selected children before the first mutation and make the planned order visible. Repository application keeps its checked writer/journal and post-file guard activation. Host application keeps its own containment, ownership checks, writer and recovery mechanisms. Recheck each child's inputs at its actual mutation boundary; a preview is not permanent permission to overwrite later edits.

No cross-directory atomicity is claimed. Report completed, failed and untouched children after an interruption; retain both recovery identities. Resume only from matching plans/receipts and unchanged preconditions. Do not silently roll back a successfully installed shared user skill because later repository verification fails, or erase changed repository files because a later host step fails. Any supported rollback must preserve intervening user work and follow its owning recovery contract.

If an unsupported repository gap prevents a complete combined plan, do not apply the remaining children under a misleading successful init. The user can select an independently reviewable host-only operation. When all children have already satisfied their contracts, repeat init is a no-op across both destinations, with no new receipts or questions.

## Saved decisions, terminal and automation

Durable accepted repository decisions and personal host installation choices have separate owners. An onboarding session is resumable progress, not proof of completed setup or blanket permission for host writes. Preserve session binding, optimistic concurrency and stale/corrupt-input refusals for interrupted setup. Do not discard uncertain answers merely because the new installer could proceed independently. Healthy repository repeat continues to bypass obsolete completed onboarding caches without creating a replacement cache.

Terminal and JSON/noninteractive callers share validation and plans. Reuse existing answers and current authorized choices before asking; a new question should identify the missing host, destination, scope or applicable repository choice. Headless input-required exits 2 without waiting. Preserve exit 1 for refusal/failure, exit 0 for a valid read-only preview or fully satisfied selected operation, and explicit applied-with-findings behavior when bytes were written but verification fails. A preview result is not completion evidence.

Preserve current explicit name/answers init compatibility, but route its host assessment through the same coordinator. Do not leave an automation path that reports successful repository application while omitting required skill setup. Exact additions to structured output and flags must be documented and tested; proposed operation names in the sibling design are not shipped commands.

## Partial repair and guard constraints

The first-release minimum includes diagnosis/refusal and supported preserving completion; it does not require general automatic reconstruction of missing owner documents, semantic policy, amended framework content or unknown configurations. Exact pinned restoration is allowed only when its existing ownership and source-hash conditions hold. Unsupported exact bytes produce an actionable unavailable result rather than substitution from the newest package. Editable templates, accepted instructions, local amendments, work identities/history and pinned baseline choices stay intact.

Selected Git guards retain the [accepted controls](git-guard-controls.decision.md), preserving integration, runtime pins, activation and recovery. Disabled or unselected guards remain valid selected states. Foreign managers and unsupported layouts receive diagnostics rather than takeover. A selected guard pending Git initialization is reported as pending; init does not run git init to satisfy it. Host-skill refresh does not upgrade an installed guard runtime or change local/repository guard settings implicitly.

Broader non-guard partial/damaged reconstruction remains with the existing repeat-initialization work. If a concrete first-release scenario requires it, identify and design that bounded scenario explicitly instead of declaring the whole active item complete.

## Verification obligations and next step

The [first-release test plan](../../../contracts/framework/first-npm-release.test-plan.md) owns integrated release evidence. Implementation of this design must add focused tests beside the changed services and actual built/packed CLI cases for:

- New setup with selected skill installation, healthy installed repeat, healthy manual adoption and repeat from a second repository using the same user skill. Verify both roots and no unintended project dependency.
- Healthy repository plus missing/stale/modified selected skill; verify no repeated repository questionnaire, no framework regeneration and truthful host conflict/reload results.
- Explicit name/answers compatibility and guided terminal/JSON paths exercising the same host operation; saved choices suppress repeated questions and missing headless input exits 2.
- Preview, dry-run and declined application preserving repository, host tree, personal configuration, sessions, receipts and Git settings, including zero creation of initially absent destinations.
- Malformed configuration, competing roots, custom mapped homes, missing instructions/product/work records, unsupported schemas, interrupted sessions, locks, stale plans and changed child inputs, with preserving failure and actionable diagnostics.
- Existing guard-only completion, exact pinned restoration and supported schema migration retaining their refusal/recovery rules; unsupported non-guard gaps remain incomplete.
- Failure between destination steps and during verification; demonstrate truthful partial effects and safe retry/recovery without claiming atomic application.

Run the repository's required checks at integration, but do not treat their success as proof of host discovery or semantic reconstruction. This documentation pass records source inspection and the historical evidence above; it performs no new initialization or host installation trial. Next: align this bounded contract with managed installation and release requirements, then plan executable slices and their independent acceptance checks.
