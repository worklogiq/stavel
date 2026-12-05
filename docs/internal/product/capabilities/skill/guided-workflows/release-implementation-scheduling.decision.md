# Separate init implementation qualification from host acceptance

<!-- mdcomposer:meta
title: "Separate init implementation qualification from host acceptance"
kind: decision
state: accepted
audience: internal
owner: repository-maintainer
updated: 2026-12-01
acceptance: "execution-coordinator:2026-12-01:continued-authorized-execution-and-INIT-00-selection"
-->

## Source and selected scope

The user requested continued execution after questioning why implementation stopped. Within that existing authorization, the integration coordinator explicitly selected a separate INIT-00 implementation qualification gate. Independent source review found that the [release requirements](../../../contracts/framework/first-npm-release.requirements.md) and [test plan](../../../contracts/framework/first-npm-release.test-plan.md) require actual host acceptance for release, while [init design](../../cli/initialization/first-release-initialization.design.md) consumes the shared managed operation and distinguishes installed bytes from observed invocation. They do not require all host/release acceptance before writing init code.

The original schedule made INIT-01's full managed-delivery acceptance a predecessor of all init implementation. That is an execution-order restriction, rather than an additional accepted product responsibility. This decision amends that schedule only. It does not waive any required test, weaken the selected host matrix or authorize publication. The [accepted managed baseline](../../cli/skill-export/managed-skill-baseline.decision.md), source design hashes and original required checks remain intact.

## Selected graph amendment

Add INIT-00 to qualify the actual completed managed core and demonstrated CLI mechanics for consumption by init. Its external prerequisite is only the genuinely complete managed-skill-delivery/skill-02-managed-core slice, with its actual canonical path/hash and checked evidence. Inspect implemented CLI mechanics and their real source/test/packed-command results without falsely recording the incomplete skill-03 or skill-05 as completed prerequisites.

| Edge | Original schedule | Amended schedule |
| --- | --- | --- |
| Init implementation qualification | Full upstream delivery through INIT-01 | Completed skill-02 plus qualified actual CLI mechanics through new INIT-00 |
| INIT-02 implementation | INIT-01 | INIT-00 |
| INIT-03 adversarial verification | INIT-02 | INIT-02, unchanged |
| INIT-04 final init artifact/host qualification | INIT-03 | INIT-03 and INIT-01 |
| INIT-01 full upstream acceptance | Original checks and incomplete result | Original checks and incomplete result, unchanged |
| skill-03 and skill-05 host/release acceptance | Required, incomplete | Required, incomplete, unchanged |

INIT-00's coherent endpoint is an actual source-backed API/CLI consumption baseline, including ownership, no-op, preview, stale-input, preservation and durable recovery behavior and the proposed init child ordering/result boundaries. It must not be completed merely because source files exist. The integration owner records its actual review/checks through supported packet operations before starting INIT-02.

INIT-01 remains the full upstream host/release qualification gate under every existing required check. It remains incomplete while those obligations are missing. INIT-04 now explicitly requires it, and packet/release closure still requires all acceptance gates. Init implementation may report installed byte readiness with discovery/invocation explicitly unverified; it must never claim unobserved host acceptance or overall release readiness.

## Preservation and controlled amendment

The checked amendment must add one factory-generated canonical planned INIT-00 slice, add the exact completed core prerequisite, change INIT-02's dependency, add INIT-01 to INIT-04's dependencies, refresh the derived tracker through the existing packet transition renderer in an isolated projection, and append explicit schedule/history addenda. It must preserve every existing slice's canonical block, required checks, evidence and source hashes, as well as all manifest design/review pins. Closed records are not rewritten.

The original coordination graph, original INIT-01 gate and its incomplete verification remain history and acceptance requirements. The addenda identify the narrower current implementation schedule; they do not retroactively claim that the former gate passed. No unsupported provisional-packet migration is used for this canonical packet.

The amendment is prepared as a source-hash-bound agent-assisted mutation plan with the existing nondeterminism warning and this decision as provenance. Validate original and projected packets, preview the exact diff, dry-run against the actual root and obtain integration review before application. Factory output is generated in an isolated projected root; no scratch path becomes committed product configuration. Only the new slice is taken from the factory output, while the existing states remain the authority for the refreshed tracker.

## Authority and remaining acceptance

This is a routine scheduling decision within the user's continuing EXECUTE scope. It does not amend product contracts, silently close skill-03/05 or INIT-01, install or replace real host skills, change repository policy, create external issues, commit, merge or publish. Actual selected-host invocation, packed final-candidate acceptance and publication authority remain their existing separate gates.
