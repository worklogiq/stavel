# Repository-hosted philosophy management

<!-- mdcomposer:meta
title: "Repository-hosted philosophy management"
kind: overview
state: active
audience: internal
owner: repository-maintainer
updated: 2026-12-26
-->

This CLI feature owns inspection, adoption, status, updates and recovery of selected repository-hosted philosophy packs. The [guided-workflows design](../../skill/guided-workflows/philosophy-packs.design.md) owns agent reconciliation and the original initiative. Configuration remains with the existing [configuration contract](../../../contracts/configuration/repository-configuration.design.md); application of checked effects remains with [migration](../migration/migration.design.md).

| Owner | Responsibility |
| --- | --- |
| [Concept resolution and selective updates](concept-resolution.design.md) | Proposed source selection, [governing role](concept-resolution.design.md#governing-philosophy), composition, profile and recovery contracts |
| [Requirements](philosophy-packs.requirements.md) | Accepted observable outcomes and preservation boundaries |
| [Design](philosophy-packs.design.md) | Proposed operation flow, reused mechanisms and interface integration |
| [Execution plan](philosophy-packs.execution-plan.md) | Dependency-aware implementation and independent review slices |
| [Test plan](philosophy-packs.test-plan.md) | Enduring behavior and refusal obligations |

The maintainer approved the initial architectural direction on December 7, 2026 and the coordinated configuration/profile cutover on December 9. The source now implements checked document/profile adoption, explicit Git acquisition, canonical configuration composition and independent updates. Actual source, packed-runtime and consumer results retain their evidence boundaries in the execution owners. No individual stories are generated for this initiative. The existing captured IDEA identity is retained; its capability status remains authoritative until updated through supported work operations.

The [pack authoring idea](pack-authoring.recon.md) explores how to start an editable source repository before using the current inspection and adoption operations.
