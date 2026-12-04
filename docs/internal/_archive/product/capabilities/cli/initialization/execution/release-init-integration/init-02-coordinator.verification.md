# Reusable init coordinator verification

<!-- mdcomposer:meta
title: "Reusable init coordinator verification"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

Result: reusable coordinator implemented and verified in focused and complete integrated suites. This record covers the service portion of [INIT-02](./init-02.execution-slice.md), under [completed INIT-00 qualification](./init-00.verification.md). Canonical slice closure additionally consumes the separate adapter and independent review records. Actual selected-host discovery/invocation and final packed-artifact qualification retain their separate gates.

## Source and responsibility

[init-orchestration.service.ts](../../../../../../../../../src/initialization/init-orchestration.service.ts) exposes read-only inspect, preparation, full preflight and asynchronous application of a sealed compound init plan. [Colocated tests](../../../../../../../../../src/initialization/init-orchestration.service.test.ts) use independent temporary complete package, repository and user-home fixtures. [The public barrel](../../../../../../../../../src/index.ts) exports the API. [Architecture](../../../../../../../product/capabilities/cli/cli.design.md) and [service verification](../../../../../../../product/capabilities/cli/service-verification.test-plan.md) identify its existing initialization owner.

The coordinator consumes a prepared checked repository plan, or actual shared ready repository evidence for a no-op. It derives readiness through initializationReadiness rather than trusting an adapter's success flag. It always creates the managed install child, including a source/ownership/input-bound no-op when skills are ready. Explicit/saved host selection remains the managed owner's contract. Missing choices are structured input-required; missing repository preparation and stale/foreign/modified skills produce precise incomplete findings. Init installs missing selections and never silently refreshes stale content.

The actual adapter and in-memory guided preparation live with their existing owner. The coordinator does not save question progress. An explicit sealed reset delegates checked post-success cleanup to that same guided owner, as detailed below. It runs no project scripts, initializes no Git repository, installs no dependency and contacts no service.

## Defining mechanisms

The stavel-init-plan schema seals root, complete source identity/inputs, canonical repository assets root, alignment, repository readiness, both checked child plans and the visible repository-then-skills order. Package and verified standalone bundle/assets aliases resolve to the same complete content identity. Mixed repository/managed source identities and a resealed substitution of the repository verification assets root are refused. This binds runtime/instruction provenance without demanding that an older committed repository baseline match current CLI defaults.

Both owning children preflight before the first selected mutation, using applyPlan(repository,{dryRun:true}) and applyManagedSkills(managed,{dryRun:true}). This includes the repository applicator's journal location and guard checks, not only its file preflight. Uncertain writer/recovery locks refuse. When selected guard activation will write Git config, a foreign .git/config.lock refuses before either child writes; unselected guards do not acquire that new restriction.

Cross-child resource checks compare canonical case-normalized absolute paths for write/write, write/read and ancestor overlap. Inputs include each child's checked read set, both selected package source inventories, and the managed destination directory's ownership/inventory dependency. Known effects include file operations/move sources, child journals, guard Git config/config.lock and the private activation receipt. A custom project skill path under .git/stavel-guards is therefore rejected before activation can make the destination foreign. Shared internal Stavel writer coordination is intentionally serialized by the existing owners; no independent compound writer lock is invented.

Application revalidates source/writer conditions and each owning child boundary. It applies the repository child first, then verifies shared repository readiness and structural checks before touching the skill child. It then applies the selected managed install child and reinspects both domains. A healthy manual repository is not registered, regenerated or upgraded merely to install a missing user skill. Same-root project children retain separate plans/journals and operate in the same visible order.

Results distinguish satisfied, applied, failed and untouched children. Each failure retains its owning plan/journal and managed wrapper or repository plan for recovery. Interrupted file counts are null when their exact effect count is unknown; a completed file journal followed by guard failure can be reported separately. No-effect repository verification failure reports incomplete, while verification failure following real effects reports applied-with-findings. A later child failure does not erase completed repository setup or uninstall a shared skill.

No compound rollback or cross-root atomicity is promised. Existing migration/guard and managed recovery own interrupted children and their durable snapshots. After recovery or a between-child stop, a fresh plan reinspects completed setup and prepares only the untouched delta. After process death, those existing child journals remain the recovery authority; a lost in-memory compound envelope is not inferred from partial receipts.

## Selected reset-session compatibility

The integration owner explicitly selected physical cleanup of an existing session only after successful actual application. The optional sessionReset descriptor is part of the sealed envelope and is derived by describeDecisionSessionReset from the actual repository root, canonical cache, owner-derived hash filename and current file hash. The guided owner validates its strict schema, derived namespace, hash and live/uncertain lock. Coordinator preflight performs that validation before either child writes and rejects cache read/deletion collisions with child effects or managed/source ownership reads.

Only after repository and skill verification both succeed does applyDecisionSessionReset recheck under its exclusive owning lock and remove the one selected file. Existing reset work prevents a misleading zero-op shortcut; absent reset files remain a no-op and create no cache directory/lock. Preview, decline, missing input and partial/failed child application never clean the cache. No questionnaire autosave or new prompt is introduced, and the low-level guided API retains its existing default persistence.

The result includes a separate untouched/absent/cleared/failed reset outcome. Successful reset can be the only selected effect on already-ready setup. Cleanup failure returns applied-with-findings with both completed children preserved, rather than marking a successful skill/repository child failed or rolling anything back.

## Actual focused checks

On Node 20.19.6, the complete initial 16-case coordinator run passed 16/16, zero skipped, in 40.18 seconds. It included the corrected source binding and directory/guard resource collision mechanism. Two subsequent review cases passed with 15 unrelated cases filtered: the selected guard receipt/foreign-lock case and a new zero-effect structural-finding result case. An independent older committed directory-baseline case passed with 17 unrelated cases filtered. Six subsequently added reset cases passed 6/6 in 14.98 seconds, with 18 unrelated cases filtered. There are now 24 coordinator cases for the integration suite.

The first run had exposed the need to leave .git/config preconditions with its owning activation descriptor; binding the same file as a generic repository input correctly refused. That was corrected and the guard case passed. A further negative fixture exposed the omitted managed directory-inventory read; adding that resource made the guard receipt collision refuse before writes. These failures were corrected before the passing full 16-case run, not deferred to later assurance.

Actual checks covered:

- Entirely write-free missing host selection, repository preparation, compound preview and dry-run with initially absent roots.
- First two-domain setup, selected repository-first outcomes, healthy manual repository plus only a missing user skill, exact receipt timestamps and byte-preserving true repeats.
- Explicit stale-update and modified-owned conflict findings; source/repository/destination/choice changes after preview refusing before repository effects.
- Repository interruption with untouched user root; between-child interruption; managed interruption with completed repository retained; owning resume and fresh retry without adoption replay.
- Same-root project installation, distinct child journals and an untouched separate user home.
- Write/write, ancestor, package read, selected destination inventory, Git activation receipt and foreign Git config-lock collisions.
- Mixed source packages, resealed child/source-root substitutions, verified standalone aliases, unsupported envelope fields/operations, mismatched repository roots and uncertain writers.
- Structural verification failure leaving the skill child untouched; accurate incomplete versus applied-with-findings results.
- A committed .stavel-config baseline at version 1 remains byte-identical while the selected complete runtime/skill package is version 2.
- Sealed reset preview preservation and successful owner-only deletion; stale hash/live lock/forged namespace refusal before effects; cache preservation after either child interruption; separate post-success cleanup denial; reset as the only effect on ready setup; absent-cache no-write behavior; and managed cache/resource collision refusal.

The focused bundles use existing esbuild in .stavel/runtime/init-orchestration-focus with platform node, target node20.19, format cjs and import.meta.url defined as undefined. Commands included:

~~~sh
node --test .stavel/runtime/init-orchestration-focus/test.cjs
node --test --test-name-pattern="selected guard|structural findings" .stavel/runtime/init-orchestration-focus/test.cjs
node --test --test-name-pattern="older committed repository baseline" .stavel/runtime/init-orchestration-focus/test.cjs
node --test --test-name-pattern="session|reset cache" .stavel/runtime/init-orchestration-focus/test.cjs
node node_modules/typescript/bin/tsc --noEmit --emitDeclarationOnly false --incremental false
~~~

The final whole-project TypeScript check passed. Source/owner whitespace checks passed, with Git's existing public-barrel CRLF normalization notice. Both owning documentation link checks reported zero diagnostics. No shared build or final npm test/npm run check was performed by the coordinator agent; integration supplies those results.

## Existing API/CLI fixture preservation

After the adapter owner completed a fresh shared build, four existing real CLI cases passed: story-template dry-run/application in planning.service.test.ts; selected test-placement dry-run/application and existing profile-default placement in testing.service.test.ts; and complete exported CLI relocation/init/check/docs behavior in index.test.ts. Their original assertions remain. Fixtures now supply explicit isolated Codex policy, aligned product facts and disabled guards for their non-Git scope; cases asserting the supported root configuration choose it explicitly. The relocated case exports the actual complete package rather than treating a minimal planning-only catalog as a complete init product.

That filtered three-file run passed 4/4 with 70 unrelated cases skipped in 146.34 seconds. Individual real complete-bundle cases took 55.18–90.92 seconds under concurrent focused execution. Their subprocess harnesses have explicit 180-second and 32-MiB bounds. An additional question-discovery regression passed 1/1 with 14 unrelated testing cases filtered, confirming the updated shared fixture answers retain that original expectation. No real user home was written. These focused passes do not substitute for the final full suite.

The actual command used the three isolated bundles under .stavel/runtime/init-legacy-focus and --test-name-pattern="init dry-run creates|actual init previews|accepted profile defaults preserve|exported CLI works after relocation". Those bundles were built using the existing test runner's mdcomposer CommonJS resolution. The post-trial built CLI digest was d966a5901a86eb117292ced6274e858a5beca9901be6ead5fd6836893f4d5fab; final candidate freezing remains separate.

## Exact handoff identities

| Source/evidence | SHA-256 |
| --- | --- |
| src/init-orchestration.service.ts, including selected reset compatibility | 7b81a76d7bfcc48700dc2006404d8dfe9c987bca72b550d2799a9b0e987ee348 |
| src/init-orchestration.service.test.ts, 24 cases | 8bfcfc90bfcabb9eefbb8a050663430220014b5958ea1577e7ed20513a604b08 |
| src/index.ts at coordinator handoff | bc2282b9e892f3088f0e6a7d976e10bf31e3808c039dbaa825f2b0b2c03580a8 |
| .stavel/runtime/init-orchestration-focus/final-tests.log, 16-case run | 99260f16080e4d0ffdf60abf63d5a05e270fd9a4bb922f18c57fd88d2c5d4bab |
| .stavel/runtime/init-orchestration-focus/review-cases.log, two-case run | 45c048efc2316b89c73fa3f241775d9a99c34e347b5f838c52739849900723b7 |
| .stavel/runtime/init-orchestration-focus/pinned-baseline-case.log, one-case run | e04b3cb474d12765c53a58bbe6114240bdc28913a9a74b14a7cef4bf3715bc93 |
| .stavel/runtime/init-orchestration-focus/session-reset-cases.log, six-case run | dea892b4b60753ec5e3f81ea0e6f33b2cc1d895bb4c9706405700299e7f21832 |
| src/planning.service.test.ts, preserved CLI story case | 418594ca90d1043541f6fbcf6414f7cd7c95367f01b2627db1ffb4029620afbb |
| src/testing.service.test.ts, isolated placement fixtures | be3a521bf27442b0c9f070daaa9fbb40613bba287de235e04e3a3c10f976afe3 |
| src/index.test.ts, actual complete relocated bundle case | a791b03628aa700db0fa29352e7272a5d52aae34450aca667c97a45ec25b6193 |
| .stavel/runtime/init-legacy-focus/tests.log, four-case run | b3e96f4ab040ea39a56606575329d8e4b3e7bf233fc3ee424b496d409640e374 |
| .stavel/runtime/init-legacy-focus/testing-question-case.log | 65a3dd4b8aab649d81f85de86e92f30dd8b6ba0b1d9405c3c33170cf0aaa8e2f |

Runtime logs are ignored local receipts; source tests and this document preserve the reviewable checks and mechanisms. Subsequent integrated source changes require their own fresh identity/results. No pinned source design or canonical packet/work state was modified by the coordinator implementation agent.

## Remaining integration and acceptance

Both actual CLI routes, terminal/headless behavior, in-memory guided sessions, public flags/help and actual packed commands require the adapter owner's results and final integration review. The repository-required full suite and check remain integration obligations. Actual selected-host invocation/discovery remains with original INIT-01, skill-03 and skill-05; the service truthfully reports those managed fields as unverified and supplies no host acceptance claim.

## Final integrated qualification

The preceding handoff obligations were followed by the [adapter results](./init-02-cli.verification.md), independent source review and the [complete platform verification](../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/continued-platforms.verification.md). Windows Node 20.19.6 passed 479 of 480 tests with zero failures and one permission-dependent skip in 431.373 seconds. Native Ubuntu 22.04.5 under WSL2, Node 24.11.0 and Git 2.34.1 passed 478 of 480 with zero failures and two explicit platform/Git-version skips in 105.033 seconds. Both npm run check commands returned zero diagnostics and notes. The same 448 frozen source files were byte-identical before and after the Linux run; their combined fingerprint is f9251fce6267d95254dca581936d2eed43fe7488093bb04843adb8df2d43b797. Subsequent execution metadata is outside that tested snapshot and does not change product source.

These runs include all 24 coordinator cases and the final adapter/session/guard fixture together. They qualify the coherent implementation endpoint rather than a future preservation repair. INIT-03 independently challenges composition, while original INIT-01/INIT-04 and managed host/release records continue to own actual host and final artifact acceptance. The configured eight-cell remote CI matrix was not run by these two local platform runs.
