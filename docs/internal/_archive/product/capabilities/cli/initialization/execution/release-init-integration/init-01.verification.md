# Initialization prerequisite gate and source baseline

<!-- mdcomposer:meta
title: "Initialization prerequisite gate and source baseline"
kind: verification
state: deprecated
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

Result: **INCOMPLETE GATE. INIT-02 through INIT-04 remain unready.** This is source-backed gate preparation for [INIT-01](./init-01.execution-slice.md), not init implementation or completed prerequisite evidence. Actual selected policy and reusable code now exist, but the required completed/integrated managed-skill-delivery endpoint and host/release evidence do not. No pinned design, canonical packet/work state, source or user configuration is changed by this record.

## Snapshot and actual upstream evidence

Inspection snapshot: 2026-12-01, approximately 15:19 UTC; branch docs/workflow-ideas-research, HEAD b6abbd68b93565609c7e950bd0dfa4b549e6725d plus uncommitted working-tree changes. Source hashes identify inspected bytes; they do not establish a commit, merge, accepted review or completed external dependency. The integration owner must reconcile this snapshot against final canonical states and integration checks before qualifying this gate.

The managed packet (archived; see historical context) currently has empty prerequisiteEvidence. Its machine blocks were read directly:

| Upstream slice | Canonical snapshot | Actual evidence and remaining qualification |
| --- | --- | --- |
| skill-01-baseline | complete; five required checks passed | The [accepted decision](../../../../../../../product/capabilities/cli/skill-export/managed-skill-baseline.decision.md) records actual December 1 user answers; baseline verification (archived; see historical context) records its review. |
| skill-02-managed-core | in-progress; six required checks unavailable | Working-tree API/export source and focused verification (archived; see historical context) exist. The 27-case service/export run plus final targeted receipt/preservation checks passed; final full-suite integration and canonical closure are still owned by integration. File presence does not close this prerequisite. |
| skill-03-host-entrypoints | planned; six required checks unavailable | Real CLI source exists. Host observations (archived; see historical context) explicitly remain partial: isolated project install completed 115 operations and bundled inspect reported ready; actual Codex 0.171.0-alpha.13.2 app-server discovery listed the managed repo entry and preserved legacy user entry with no skill errors. No attributable model invocation or managed user-scope loading was observed. Claude Code was absent from checked executable locations. |
| skill-04-refresh-removal | planned; six required checks unavailable | Service mechanisms and focused cases exist, but this dependent slice has no canonical completed result or integrated acceptance evidence. |
| skill-05-release-evidence | planned; six required checks unavailable | Release qualification is pending. Partial discovery and a provisional bundle are not the completed endpoint required here. |

The [init manifest](./packet.manifest.json) also has empty prerequisiteEvidence. INIT-01 has no local predecessor, but its semantic external gate is explicit; the local ready list cannot replace this qualification. INIT-02 depends on completed INIT-01, INIT-03 on INIT-02, and INIT-04 on INIT-03. This record supplies no fabricated prerequisiteEvidence and completes none of those slices.

## Accepted policy and remaining product limits

The accepted baseline selects Claude Code and Codex first, user scope by default with explicit project scope optional, standalone setup before adoption plus init ensuring selected skills, explicit managed updates, and no npm install hook. Global and complete standalone commands use their own matching runtime; optional project dependency use is explicit, with no automatic global-to-local delegation or download. Its scoped amendment narrows the automatic-installation non-goal only for explicitly selected setup/init effects.

Supported hosts are candidates for selection, not consent to install both for every caller. Reuse explicit/saved host choices; otherwise ask in interactive use or return structured input-required/exit 2. No accepted CLI-only omission was selected. An unresolved, skipped, stale, conflicting or unsupported required skill must not be reported as complete. Real host support remains bounded by the partial observations above.

Personal host choices and receipts belong to the managed owner, separate from repository configuration and the question-session cache. User choices are .stavel/skills.config.json beneath the selected user anchor; project choices use that explicitly selected root. A saved question session alone grants no host-writing permission. The accepted policy does not authorize real user-home replacement for tests, agent downloads, Git initialization, project dependency installation or publishing.

## Actual route map before integration

The four requested owners were inspected. None imports or calls the managed inspection/plan/apply/recovery API today.

| Existing route | Actual behavior | Preservation requirement for later integration |
| --- | --- | --- |
| CLI init with either --name or --answers absent | stavel.cli.ts routes through guidedInit. Both absent, name only, or answers only therefore use the guided service. It returns already-initialized immediately when no explicit reconfiguration is requested and repository readiness is ready. Other incomplete/input-required results return 2 without a plan. Dry-run preflights only the repository plan. Interactive application requires the concrete preview choice; headless application requires --apply. Applied output rechecks repository checks/readiness. | Add host assessment through a shared coordinator before declaring overall readiness. Preserve repository discovery, actual alignment, no-op recognition, preview and application boundaries. A healthy repository with a missing selected skill must not restart its questionnaire. |
| CLI init with both --name and --answers | Compatibility branch calls createPlan and augments selected Git guards, then applies by default unless --preview; --dry-run uses checked application without writes. It does not call guidedInit or augmentInitializationPlan, and presently has no shared host assessment or combined post-application readiness result. | Keep this deliberate compatibility behavior and existing exact preview/answer checks, while adding the same host coordinator. Do not accidentally turn plan/bootstrap/adopt/migrate into host-writing routes. |
| Reusable guidedInit/prepareGuidedInit API | Scope discovery precedes configuration and initializationReadiness. Durable ready/manual adoption wins over stale completed caches. Guard-only completion may return a bounded preserving preview. Other partial setup remains incomplete; interrupted sessions retain stale/corrupt/concurrent-input refusals. New setup gathers applicable repository/product facts, aligns the recap, builds createPlan, then augments product/instructions/work/guards. | Preserve manual recognition without installer registration, original track/mapped owners, local amendments and question-source identity. Host-only readiness cannot broaden generic reconstruction or silently discard uncertain answers. |
| initializationReadiness/previewInitializationCompletion | Shared repository readiness checks selected configuration, instructions/routing, framework owners, product overview, story template, work registry and guards. A writer is a setup gap. Completion currently supports the documents-ready incomplete/pending Git guard boundary, using existing checked effects/activation. | Keep repository readiness independent. Add a separate managed report rather than treating a home directory as another repository document or broadening its repairable gap enum into arbitrary reconstruction. Disabled/unselected guards remain valid; pending Git does not cause git init. |
| doctor diagnosis/repair | diagnoseRepository consumes shared repository readiness and checks, reports manual adoption and exact pinned restoration availability, and always leaves readyForClosure false. previewRepairs supports exact missing pinned assets, supported work migration, explicitly owned generated blocks/path rebases and selected guard completion under its existing ownership/hash checks. | Host inspection may be a separate read-only finding later. Diagnosis must not ensure/update implicitly. A reviewed host-only action must use the managed wrapper, not a generic doctor plan that escapes repository containment. Unsupported source hashes and non-guard damage remain actionable incomplete/unavailable findings. |
| Standalone skills commands | The early CLI route bypasses repository adoption/configuration and uses the managed service. Selection, saved policy, previews, full wrappers, updates/removal and recovery remain owned there. | Reuse this owner; init must not create a parallel asset list, receipt schema or host installer. |

The existing global parser now recognizes skills flags, but the current init branches do not forward host selections/homes into a coordinator. Their presence is not an implemented init contract. Later init flags/structured options must be explicit and tested; preserve --scope's existing workflow/check meaning rather than silently repurposing it for host scope on adoption routes.

Existing colocated tests cover healthy manual/installed repeats, stale/corrupt caches, ambiguous scope, original instructions/routing, mapped owner documents, selected guard completion, product facts, explicit name/answers preview and exact pinned restoration. Those cases define preservation obligations; reading them here is not a new test execution or proof of integrated managed init.

## Routine orchestration proposal, not implemented behavior

The following bounded contract is selected as this gate's implementation proposal within the accepted policy. It creates no new acceptance or prerequisite completion and cannot start INIT-02 until the upstream gate qualifies.

1. A reusable coordinator owns one versioned init envelope containing repository readiness/optional checked MigrationPlan and selected managed inspection/optional sealed ManagedSkillsPlan. Record child IDs, canonical roots, source identities, host selection, saved-choice intent and the visible application order. Validate the envelope and every child; never pass only the managed wrapper's inner generic plan to application or recovery.
2. Keep repository policy resolution and existing guided/compatibility planning as their current owners. Resolve host choices through readManagedSkillChoices/inspectManagedSkills with explicit userHome/projectRoot fixtures/options. Missing selections return questions without writes. A healthy repository needs no repository plan, cache or repeated repository questions; healthy selected skills need no managed plan or new receipt. Stale/modified selected skills produce the explicit update/conflict path, without applying update from init.
3. Before the first selected write, preflight the repository child with its existing checked preflight and the managed child with applyManagedSkills(wrapper, {dryRun:true}). Validate canonical absolute effect paths across both children for collisions, ancestor conflicts and uncertain nested-root effects. Each child retains its own containment and source/receipt/choice/destination inputs. Do not weaken MigrationPlan root rules to permit home writes. Recheck each child at its actual mutation boundary.
4. Proposed visible order is repository application and its existing guard activation/verification first, followed by the missing selected skill installation, followed by reinspection of both domains. When repository readiness is already satisfied, perform only the selected host delta. Unsupported repository gaps or any initial child preflight failure leave all children untouched; use the independently reviewable skills operation if host-only work is desired. A later stale input/failure is reported as partial rather than overwritten.
5. Keep results per child: satisfied/no-op, planned, applied-and-verified, failed/interrupted, or untouched. Include before/after readiness, effect counts, managed residuals/findings, child plan IDs, exact retained wrapper and journal identities, selected source provenance and recovery next actions. Overall complete requires repository readiness plus every selected required skill's byte/ownership readiness; it does not imply host discovery/invocation. Return 2 for unresolved choices, 1 for refusal/verification failure/partial effects, and 0 only for the requested successful/no-op scope or an honest write-free preview.
6. Preserve current mutation compatibility: guided interaction still reviews the complete envelope before applying; existing explicit name/answers automation keeps its application/preview behavior but cannot bypass host selection/readiness. Dry-run and declined application preserve both roots, choices, receipts, locks, journals, sessions and Git settings; any needed question progress must remain in memory until an explicit persistence/application boundary. In particular, inspect healthy readiness before touching obsolete onboarding sessions.
7. Recovery remains child-specific and explicit. Repository recovery uses its original checked plan/journal plus guard activation owner as applicable. Managed recovery requires the original sealed wrapper and exact child journal, or readManagedSkillsRecovery's validated reconstruction from that journal's durable checked context. Managed recovery preview currently verifies identity only, not all recovery snapshot/transition preconditions. Do not label that limited preview a complete recovery preflight. Resume only failed/interrupted work, revalidate untouched children, and reverify satisfied ones; never rerun completed adoption to finish a host install or automatically roll back a shared skill because later repository verification failed. If file application succeeded but guard activation failed, report both states and its owning recovery path.

Application is file-wise with independently journaled roots; no atomic directory swap or cross-root atomicity is promised. Even explicit project-scope host files and repository files sharing one root still require reviewed collision/input ordering and truthful separate child outcomes. General non-guard reconstruction, legacy import/takeover, new omission policies and automatic skill refresh remain outside this proposal.

## Gate checks and exact inspected identities

| INIT-01 check | Gate result |
| --- | --- |
| 1. Completed/integrated upstream endpoint | **Unavailable/incomplete.** Actual code/focused tests exist, but canonical 02 closure, required host evidence and completed 05 endpoint are absent. |
| 2. Actual selected policy/amendment | Recorded from the accepted user decision; host choices and explicit refresh policy are real. Supported omission is not invented. Combined-result details above remain a routine implementation proposal pending the upstream gate. |
| 3. Both init routes and shared owners | Source inspection completed and mapped above. No managed init feature is claimed. |
| 4. Child containment/preflight/recovery | Actual owner boundaries inspected and proposal recorded; integrated behavior/tests remain unavailable. |
| 5. Read-only gate scope | Only this evidence document is added by the gate task. No source, canonical packet/work state, configuration, host home, Git state or publication is changed. |

| Inspected source/evidence | SHA-256 at snapshot |
| --- | --- |
| src/guided.service.ts | 0a54321fdaa3e8a7c1df78ac3f2cfb9fdcfb6bb263343e2262b3860242583528 |
| src/initialization.service.ts | 5e923cd9fbfb58ab2c29aa111125e358ed483aef806db348a5e9b4f6da577cd8 |
| src/stavel.cli.ts | 1b8394330f5aec97839315896f5d8702e610e2d2b3adbede21519228ddd53a2c |
| src/doctor.service.ts | 39892570ea01532af39e97e456e5762da810f8a57dc2ec0d4aea8533adcca3af |
| src/managed-skills.service.ts | b00305eeab48b9a157134e5017233a941667f0cfb1e88798ec3ed0a0d275c46c |
| src/managed-skills.cli.ts | 1b594d3b2d28389ea1c969cac62594d263dbde2b7f886ad7a96a9e48737cd5e8 |
| accepted managed-skill-baseline.decision.md | 105de6909b7e6907dffba228ec6c95326adfb7f86e0b9494ea5d80067283e1e2 |
| managed-skill-delivery/packet.manifest.json | 074ca3e9fb9ed0a1e1d5b0b33813278200150c9999505ebd4ca057f0496ba5cf |
| skill-02.verification.md | 4226154821433223d1fbb5a5bda06e0b3f3e29274c04ad9c456851649c53e0e2 |
| skill-03-host-observations.verification.md | 537a878d6cf0ee30e0f3cecda781d2e7f64d4c3f362bdd19c9487f4e1d56e906 |
| init packet.manifest.json | b89709f0c06b3b2d4c6568e4e45b0be78cd24f80edb7030323cdc378a7c30482 |
| pinned first-release-initialization.design.md, unchanged | 0d09ba896914872076529ce5eb8c1be88f790b8dbf70a630680abd6f9dfb9a6b |

## Subsequent core correction snapshot

At approximately 15:25 UTC the integration review corrected independent managed-core issues without implementing init: retained-bundle self-removal/recovery, complete inventory of hidden/source-ignored destination additions, required bundled notices and durable checked wrapper recovery after process death. The corrected focused service/export run passed 32 cases, followed by one separately passing abrupt child-process termination case. The updated service verification (archived; see historical context) distinguishes those focused results from the still-pending final integrated suite and actual OS SIGKILL CLI trial. These changes do not qualify the missing host/release gate or complete INIT-01.

The outer wrapper without its child plan is now retained in the migration journal's checksummed recoveryContext under the existing writer lock before destination effects. readManagedSkillsRecovery validates the journal and reconstructs the sealed wrapper; this avoids relying on a preview file or a catch handler printing stdout after process death. Install/update resume still validates source; explicit removal resume uses its exact owned snapshots when it has already deleted its own source bundle. Recovery after deleting the only executable requires another compatible runtime; no automatic download is introduced.

| Later inspected source/evidence | SHA-256 |
| --- | --- |
| src/managed-skills.service.ts | 141dc612188697c4c496a83ce8d70a7890242f722a51b751e94a35d7d8c6b6e3 |
| src/managed-skills.cli.ts | 8f7979522bf5e64ae7d3e1308d19dd49ab38557f2eaf06f29ec268cb1fac7f1d |
| src/export.service.ts | b0b4c62d959f00d80efd8306832371716cc09d36573ee684fe6e4fb59a62e34a |
| integration-owned src/migration.service.ts | 906f9beee1e022a375f354ac387aaf5b807f1c80ddde344ddd389cfcafd90b7c |
| updated skill-02.verification.md | 9b043842ba76cee4e49b1d8d3ad7ebbaf7f0f56f7fe44c60eb4a13be2e39de52 |

Local-link checks on this record and the updated service verification reported zero diagnostics. No init feature code, host write or new upstream qualification was performed by this gate preparation.

## Next action

The integration owner must finish source-backed upstream qualification and actual required checks, reconcile canonical states/results/revision/evidence, and explicitly complete INIT-01 through supported packet operations only when its semantic gate is satisfied. Until then retain this incomplete record, leave prerequisiteEvidence empty and keep INIT-02 through INIT-04 unready. No additional source build/test or host trial was run for this read-only gate preparation.

## Parent execution reconciliation

After the final integrated run on 2026-12-01, skill-02 is canonically complete with reviewed recovery/ownership evidence; skill-03 is in-progress with two required host checks unavailable; skill-04/05 remain planned. Final npm test passed 438 of 439 cases with one existing Windows permission-dependent skip and zero failures; npm run check passed. The actual managed command and package trials pass, but those results do not establish selected-host invocation. INIT-01 is therefore recorded in-progress as an incomplete prerequisite evaluation, with empty prerequisiteEvidence. INIT-02 through INIT-04 remain planned/unready, and neither init route has been changed to ensure selected skills.


## Explicit implementation-scheduling amendment, 2026-12-01

The [scheduling decision](../../../../../../../product/capabilities/skill/guided-workflows/release-implementation-scheduling.decision.md) retains the incomplete snapshot and every original INIT-01 check above. It creates a separate INIT-00 qualification gate for completed shared API/actual CLI mechanics. Under the amended canonical graph, INIT-02 depends on completed INIT-00, while final INIT-04 requires original INIT-01 as well as INIT-03. Thus the original statement that missing upstream host/release acceptance prevents all init code is historical scheduling context, explicitly amended rather than retroactively marked passed. This record remains INCOMPLETE for its original full acceptance scope. No skill-03/05 host/release requirement is waived, and no original canonical block/check/evidence is changed.

## Historical context (archived)

- [managed packet](../../../skill-export/execution/managed-skill-delivery/packet.manifest.json)
- [baseline verification](../../../skill-export/execution/managed-skill-delivery/skill-01.verification.md)
- [focused verification](../../../skill-export/execution/managed-skill-delivery/skill-02.verification.md)
- [Host observations](../../../skill-export/execution/managed-skill-delivery/skill-03-host-observations.verification.md)
- [updated service verification](../../../skill-export/execution/managed-skill-delivery/skill-02.verification.md)
