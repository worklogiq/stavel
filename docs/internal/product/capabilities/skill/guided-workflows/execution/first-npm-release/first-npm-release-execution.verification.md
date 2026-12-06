# First npm release execution evidence

<!-- mdcomposer:meta
title: "First npm release execution evidence"
kind: verification
state: active
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

Result: PARTIAL release initiative. The owner authorized execution with subagents and selected the managed-skill policies. This record distinguishes delivered implementation from still-unqualified host, init and publication gates. Canonical slice blocks and capability records retain lifecycle ownership.

## Authority and integrated scope

Execution used three independent agent lanes for onboarding/CLI, diagram/core implementation, and timing/artifact preparation/review, with parent integration and cross-review. The selected task branch is docs/workflow-ideas-research, HEAD b6abbd68b93565609c7e950bd0dfa4b549e6725d plus the existing and new uncommitted work. No commit, push, merge or publication occurred. The task-scoped execution-slices-only choice was preserved; no stories were generated and the standing ask policy remains unchanged.

The [accepted baseline](../../../../cli/skill-export/managed-skill-baseline.decision.md) records the actual answers: support Codex and Claude Code, default to user scope with explicit project scope, require explicit managed updates while detecting staleness, and provide explicit pre-adoption setup plus eventual init ensuring, without an npm install hook. Supporting both hosts does not implicitly select both for every caller. The accepted package non-goal was amended only for explicitly selected skill effects.

## Delivered evidence

| Endpoint | Evidence and actual boundary |
| --- | --- |
| Sparse README, CONTRIBUTING and public guides | Current-feature onboarding (archived; see historical context): real commands/adoption, 58 initial packed links/anchors, offline global install and relocated standalone adoption. Expanded publisher navigation uses a separate catalog source for portable adopter navigation. |
| Recommended workflow diagram | Diagram verification (archived; see historical context): exact source rendered to SVG/PNG and visually reviewed independently. TASK remains proposed; actual GitHub rendering is retained for final acceptance. |
| Managed core/API | Core verification (archived; see historical context): complete bundles, receipts, stale/conflict refusal, explicit refresh, preserving removal and checked recovery. |
| Managed command adapter | CLI verification (archived; see historical context): install/ensure/inspect/update/remove/resume/rollback, explicit selections, no-write previews, root/scope checks, headless exits and real SIGKILL recovery without a saved preview. |
| Actual Codex discovery | Host observations (archived; see historical context): managed project and existing user entry both discovered; invocation and effective same-name winner remain unverified. Claude Code was absent. |
| Release procedure and provisional archive | Preflight verification (archived; see historical context): exact 387-file inventory and 19 isolated global/local/API/refusal/export checks; no authentication or publication claim. |
| Init prerequisite evaluation | Incomplete gate (archived; see historical context): both actual init routes mapped, separate child-root/preflight/recovery proposal recorded, and required upstream evidence still unavailable. No init feature code was changed. |

The complete managed feature trial installed both full bundles in an isolated user home in 125.897 seconds, verified their matching bundled runtime/reference, installed explicit project scope without adoption/dependencies, and exercised an offline global npm install with scripts disabled. Its provisional tarball SHA-256 is 750cbf0bd21862bafe84f24a0a04b3ec4bf97721052028352841cb0a5ef4c6c5, independently rehashed by integration. A later human inspection wording change required a new build, so this is feature evidence rather than the final release candidate. The earlier 60-second harness cutoff and successful 28.722-second rollback remain contrary evidence; no production timeout was extended.

## Independent corrections and preservation

Independent review found and corrected four defects before core closure: lost recovery metadata on process death, retained-bundle self-removal refusal, omitted custom residuals under source-ignored directories, and acceptance of bundles missing required notices. The shared journal now saves opaque managed recovery metadata with its initial checksummed snapshots under the existing writer lock before planned file transitions. Journal-only recovery requires the exact explicit root and validates the reconstructed wrapper, child plan and snapshots. Legacy journals retain their original recovery behavior.

Install/update still protect their selected source. Explicit removal can remove a retained bundle, and its resume uses exact owned journal transitions rather than requiring already-deleted source files. If the only executable was deleted before interruption, another compatible runtime is needed to run recovery. Complete destination inventory reports hidden/custom leftovers; framework source-tree exclusions were not broadened. This is file-wise recovery with separate root outcomes, not an atomic directory swap or cross-root transaction.

Preservation checks cover root instructions, project templates, baseline fixtures, work data and Git settings. The committed baseline snapshot and pinned source designs remain unchanged. No real user skill was replaced and no agent binary was downloaded. Physical byte readiness is separate from agent discovery, invocation and semantic correctness.

## Integrated tests

The first implementation boundary passed npm test: 431 total, 430 passed, zero failed, one skipped, 174.638 seconds. It predates the four final review corrections and is not their final proof.

Final integrated npm test passed: 439 total, 438 passed, zero failed, one skipped, 175.282 seconds. The skip is the existing unreadable-package test whose permission enforcement is unavailable on Windows. npm run check passes with zero diagnostics. The retained final log is .stavel/runtime/execute-release-final-suite.log.

An intervening full run of the corrected implementation reported 439 tests: 437 passed, one failed and one skipped, in 180.061 seconds. Its sole failure was the configuration suite's synthetic export source missing the newly required THIRD-PARTY-NOTICES.txt. The fixture was completed with that file while retaining its original portable-default/private-policy assertions and the production missing-notices refusal. All 27 configuration cases then passed in 32.370 seconds. The failed full log remains .stavel/runtime/execute-release-review-suite-failure.log; it is not counted as a green run.

Focused evidence includes the corrected 32-case core/export run plus its separate abrupt-process case, 15 migration cases, 10 CLI cases and 8 help cases. The CLI SIGKILL case waits for an actual owned effect, kills the process without a returned wrapper or saved plan, then resumes through the checked root/journal route.

## Retained gates and next action

Supported packet/work operations reconciled the handoff, and the actual package API reread all four packets with their design/completed-evidence hashes:

| Canonical result | Slices |
| --- | --- |
| Complete (5) | onb-01, onb-02, skill-01-baseline, skill-02-managed-core, rel-01 |
| In-progress/partial (3) | onb-03, skill-03-host-entrypoints, INIT-01 |
| Planned (10) | onb-04/onb-05, skill-04/skill-05, INIT-02 through INIT-04, rel-02 through rel-04 |

The work registry reports 18 items: 7 completed and 11 open (2 initiatives and 9 ideas), preserving original capture identities. The Mermaid idea is complete for its local-render endpoint; the broader documentation/global-skill/refresh ideas remain partial and the init idea records its actual blocked gate. The mechanical ready entries onb-04 and rel-02 remain semantically unqualified by their external prerequisites. Local readiness is not authority to bypass those gates. Audit receipt: .stavel/runtime/final-release-execution-audit.json.

The timing investigation (archived; see historical context) remains PARTIAL. Isolation and 4/8/16-copy trials passed; the 16-copy init durations reached 41.835–42.980 seconds under the unchanged 45-second bound. Load sensitivity is measured, but the original timeout has not been reproduced or conclusively explained. Passing integrated suites do not erase that finding or satisfy onb-03's cause/correction endpoint.

Actual Claude Code invocation, managed user-scope host discovery and attributable Codex invocation/resource/runtime use remain unverified. Host acceptance keeps skill-03 incomplete and prevents qualification of dependent managed/init/final-onboarding gates. Shared refresh/removal mechanisms are implemented, while their later packet endpoint remains unscheduled behind that gate. The init guarantee is still pending implementation; neither existing init route currently ensures selected skills.

Finish those source-backed prerequisites before INIT-02 through INIT-04, onb-04/onb-05 and rel-02/rel-03. Select and prove the release version/channel, supported matrix, dependency arrangement and publishing method/access before freezing a final candidate. rel-04 requires separate explicit authority for that reviewed artifact/version/channel. No registry or external-action authorization is inferred from this execution instruction.

## Subsequent continuation

The user asked why execution stopped. The [continued execution record](continued-execution.verification.md) supersedes the stopping boundary above while preserving these actual earlier results and counts. Reviewed scheduling amendments retained every host/release check while permitting independent init and refresh delivery. The [full current platform verification](continued-platforms.verification.md) covers the implemented init coordinator/CLI and measured guard correction; current canonical packet blocks and capability records own the resulting state. The earlier five-complete inventory, unimplemented-init statement and unresolved current timeout status describe this historical handoff, not the subsequent endpoint.

## Historical context (archived)

- [Core verification](../../../../../../_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-02.verification.md)
- [CLI verification](../../../../../../_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/managed-skills-cli.verification.md)
- [Host observations](../../../../../../_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-03-host-observations.verification.md)

- [Incomplete gate](../../../../../../_archive/product/capabilities/cli/initialization/execution/release-init-integration/init-01.verification.md)

- [Current-feature onboarding](../../../../../../_archive/product/capabilities/skill/guided-workflows/execution/release-onboarding/onb-01.verification.md)
- [Diagram verification](../../../../../../_archive/product/capabilities/skill/guided-workflows/execution/release-onboarding/onb-02.verification.md)
- [timing investigation](../../../../../../_archive/product/capabilities/skill/guided-workflows/execution/release-onboarding/onb-03.verification.md)

- [Preflight verification](../../../../../../_archive/product/contracts/distribution/execution/first-npm-release-validation/rel-01.verification.md)
