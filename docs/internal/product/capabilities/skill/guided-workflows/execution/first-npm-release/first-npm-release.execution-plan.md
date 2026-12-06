# First npm release execution coordination

<!-- mdcomposer:meta
title: "First npm release execution coordination"
kind: execution-plan
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

## Scope and actual authority

The owner explicitly requested Stavel PLAN, subagents and execution packets for the four previously described work groups. This authorizes packet creation and work-state reconciliation. It does not authorize EXECUTE, real host installation, new product-choice acceptance, Git operations or publication.

The source [release requirements](../../../../../contracts/framework/first-npm-release.requirements.md), [test plan](../../../../../contracts/framework/first-npm-release.test-plan.md) and feature designs are selected planning baselines. They remain drafts where previously draft. Each packet manifest records design-selection provenance and actual file hashes, not accepted-review evidence or a task exception. The [skill status file](../../../skill.status.json) owns the coordinating first-npm-release initiative; each original idea identity and existing repeat-init scope remain preserved.

This is a coordination document, not a fifth machine packet or a second progress register. Read each manifest and its canonical execution blocks for actual slice state; macros are derived views.

## Owning packets

| Work group | Owner-local plan | Manifest | Slices |
| --- | --- | --- | --- |
| Current public onboarding, Mermaid and timeout verification | release-onboarding (archived; see historical context) | manifest (archived; see historical context) | 5 |
| Shared managed skill install/refresh/removal | managed-skill-delivery (archived; see historical context) | manifest (archived; see historical context) | 5 |
| First/repeat init integration | release-init-integration (archived; see historical context) | manifest (archived; see historical context) | 5, including subsequent INIT-00 qualification |
| Candidate and separately authorized registry release | first-npm-release-validation (archived; see historical context) | manifest (archived; see historical context) | 4 |

All 18 canonical slice blocks initially say planned, with required checks unavailable and no completion evidence. Previously delivered status and diagram source are inputs to verification, not new completed slices invented for this PLAN.

The table reflects the current 19-slice inventory after the reviewed scheduling amendment below. The original 18-slice planning state and graph are retained as history; current canonical blocks and continuation evidence own implementation state.

## Order and prerequisite gates

~~~mermaid
flowchart TD
    A["onb-01: current docs"] --> F["onb-05: integrated public guides"]
    B["onb-02: diagram verification"] --> F
    C["onb-03: full-suite finding"] --> S["skill-05: verified managed delivery"]
    D["skill-01: select baseline"] --> E["skill-02 through skill-04"] --> S
    S --> I["INIT-01 through INIT-04"]
    S --> G["onb-04: qualify real installer/init evidence"]
    I --> G --> F
    P["rel-01: artifact/preflight procedure"] --> R["rel-02: qualify final prerequisites"]
    S --> R
    I --> R
    F --> R
    B --> R
    C --> R
    R --> V["rel-03: exact candidate acceptance"]
    V --> X["rel-04: publication only with separate authority"]
~~~

The graph describes required future integration, not proof that prerequisites are already merged. Managed standalone setup does not depend on init, and integrated public guides use a provisional packed build rather than the final candidate; this avoids installation/init and documentation/release cycles.

Managed-skill and init endpoint artifacts are provisional feature/integration candidates, not the final rel-03 artifact. Final candidate freezing occurs only after their verified behavior and public guides are integrated. Parallel investigation/documentation does not permit conflicting writes: one integration owner must serialize changes to src/stavel.cli.ts, its tests and canonical public CLI/installation guides across onboarding, skills and init.

The packet API currently permits external prerequisiteEvidence only for real completed checked slices. No future sibling is supplied as completed evidence. Cross-packet edges therefore live here and in explicit local qualification slices until actual upstream state/results/revision/hashes exist. Completing each gate requires inspecting that real evidence and recording its own result/check/review; absence leaves the gate incomplete and prevents its local dependents from advancing.

## Meaningful readiness

Execution update, 2026-12-01: the owner authorized EXECUTE with subagents. The [execution evidence](first-npm-release-execution.verification.md) records current implementation and verification; the [accepted skill baseline](../../../../cli/skill-export/managed-skill-baseline.decision.md) records the three actual user selections and scoped package-contract amendment. The original planning gates below remain requirements, rather than claims that the later implementation or host acceptance is complete.

The packet reader's ready array means only that local dependency edges permit scheduling. It does not establish design choice resolution, actual integrated upstream code, outside authorization or semantic readiness.

- Current-feature onboarding and local diagram verification are delivered; their canonical checks own closure. onb-03 is now complete after retained reproduction, measured correction and rebuilt Windows/Linux acceptance; exact historical scheduling remains unavailable. Actual GitHub rendering is still a final acceptance check.
- rel-01 has a reviewed procedure and provisional artifact evidence. Missing support/version/access facts remain outside its preparation endpoint.
- skill-01 is complete. Codex/Claude Code, user scope by default, explicit project scope/update, explicit setup and no npm hook are actual selected policy. The managed core and CLI are implemented with separate evidence; host acceptance remains incomplete.
- INIT-01 still requires completed upstream managed-skill qualification; onb-04 requires actual managed-skill/init evidence. Implementation file presence does not satisfy these gates, and downstream slices retain their listed dependencies.
- Separate external authority: rel-04 remains unexecutable without a concrete future instruction covering the reviewed package/version/tag/artifact and authorized publishing path, even if every other check passes.

Current relevant source and designs include uncommitted work on docs/workflow-ideas-research, at HEAD b6abbd6 plus working-tree changes. Hashes establish those planning bytes, not a merge. At execution, verify each predecessor is integrated into the selected baseline. No slice may rely on an unmerged future repair to restore its basic endpoint.

## Local stories

The owner answered the host question for this PLAN scope: "Execution slices only (Recommended)". All four packets therefore contain execution slices and no local story files. This is a task-scoped answer; the repository's standing ask policy remains unchanged. Any later story request uses the selected template and a reviewed additive plan, preserving existing packets and external-action boundaries.

## Preserved boundaries and open choices

Keep the accepted standalone catalog-derived export, user edits/additions, repository pins/templates/instructions, explicit optional project dependencies and existing guard/refusal/recovery behavior. The accepted baseline links the scoped amendment allowing explicitly selected host-skill effects; it authorizes no implicit npm hook or real-user skill takeover.

Version/stability/channel, measured OS/Node/host versions, dependency delivery and publication method/access remain release inputs. Host families, default/optional scope, setup guarantee and refresh policy are now selected; do not ask those answered questions again. Broader automatic reconstruction, TASK, issue-provider integrations, lifecycle heuristics, cloud/plugin parity and a comprehensive website remain outside the selected release baseline.

## Verification and handoff

Use packet read to validate manifests/design hashes, planned states and local dependencies. Check the graph against all four source specs and the explicit semantic gates; validate links, typed names, metadata, audience and byte-preserved original work/capture identities. Preview and dry-run must be write-free, and invalid/stale packet inputs must refuse.

The repository-required npm test and npm run check run at this integration boundary. The [prior preparation evidence](../../../../../contracts/framework/first-npm-release-preparation.verification.md) retains the failed full-suite hook-init case and its isolated pass; a new packet never makes that release concern green.

Next: use the execution evidence and canonical packet results to finish actual host/timing qualification, then enter only newly ready dependent scope. The owner authorized execution separately from this PLAN; publication remains separately gated.



## Current implementation scheduling amendment, 2026-12-01

The [scheduling decision](../../release-implementation-scheduling.decision.md) explicitly supersedes only the original graph's requirement that all upstream host/release acceptance precede init implementation. The original graph and qualification history above remain retained. No required host/release acceptance check or original source pin changes.

~~~mermaid
flowchart TD
    K["skill-02: completed verified core"] --> Q["INIT-00: API and CLI qualification"]
    Q --> N["INIT-02: init implementation"] --> A["INIT-03: adversarial verification"]
    S["skill-05: full managed host/release qualification"] --> G["INIT-01: original acceptance gate"]
    A --> V["INIT-04: final init artifact qualification"]
    G --> V
    S --> R["rel-02/03: final release qualification"]
    V --> R
~~~

Current implementation may proceed only after actual INIT-00 completion; file presence and incomplete skill-03/05 are not completed prerequisite evidence. Original INIT-01 and every host/release check remain mandatory and incomplete until their real evidence passes. INIT-04 and final packet/release closure retain those acceptance gates. Publication still requires separate concrete authorization.


## Continued execution: verified mechanics before host acceptance

The reviewed refresh-implementation-order decision separates implementation verification from host acceptance. Original schedule history and every required check remain intact. skill-04 now requires completed skill-02 and completed release-init-integration/INIT-00; skill-05 requires both skill-04 and the still-incomplete skill-03 host endpoint. This does not mark host acceptance complete.

The [continuation](continued-execution.verification.md) and [platform evidence](continued-platforms.verification.md) now record delivered init/refresh mechanics and the qualified guard correction. Windows and native Linux full suites pass with explicit skips. These results supersede the earlier unresolved-timing and unimplemented-init status paragraphs without erasing their historical evidence. Actual selected-host runtime acceptance, final packed feature/public guide qualification and release policy/candidate gates remain separate.

Independent INIT-03 assurance and the [current provisional packed checks](current-packed-init.verification.md) are also complete, including two unrelated repositories, custom mapping and shared saved two-host policy. Current canonical inventory is ten complete, two in progress and seven planned. The original acceptance gates remain; these provisional CLI observations do not fabricate final host or release acceptance.

## Historical context (archived)

- [managed-skill-delivery](../../../../../../_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/managed-skill-delivery.execution-plan.md)
- [manifest](../../../../../../_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/packet.manifest.json)

- [release-init-integration](../../../../../../_archive/product/capabilities/cli/initialization/execution/release-init-integration/release-init-integration.execution-plan.md)
- [manifest](../../../../../../_archive/product/capabilities/cli/initialization/execution/release-init-integration/packet.manifest.json)

- [release-onboarding](../../../../../../_archive/product/capabilities/skill/guided-workflows/execution/release-onboarding/release-onboarding.execution-plan.md)
- [manifest](../../../../../../_archive/product/capabilities/skill/guided-workflows/execution/release-onboarding/packet.manifest.json)

- [first-npm-release-validation](../../../../../../_archive/product/contracts/distribution/execution/first-npm-release-validation/first-npm-release-validation.execution-plan.md)
- [manifest](../../../../../../_archive/product/contracts/distribution/execution/first-npm-release-validation/packet.manifest.json)
