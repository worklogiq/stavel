# Agent working modes

<!-- mdcomposer:meta
title: "Agent working modes"
kind: "overview"
state: "accepted"
audience: "public"
owner: "repository-maintainer"
updated: "2026-12-31"
acceptance: "user:2026-12-05:refine-stavel-architecture"
-->

[Home](../../index.md) / [Up](../index.md)

Use these short instructions with any coding assistant. They inherit the [constitution](../development-constitution.policy.md) and the task's actual scope and authorization. They do not grant tools, external access, or permission to make changes.

- [PHILOSOPHY](philosophy.prompt.md): update relevant philosophy documents and navigation.
- [DEFECT](defect.prompt.md) preserves a mismatch and tracks independent verification.
- [TASK](task.prompt.md): register actionable outcomes and acceptance without starting execution.
- [IDEA](idea.prompt.md): capture a quick thought and register it without starting implementation.
- [EXPERIMENT](experiment.prompt.md): standalone experiments, proofs of concept and bounded learning.
- [EXPLORE](explore.prompt.md): discuss requirements or understand the codebase; capture recon.
- [DESIGN](design.prompt.md): turn exploration, experiments or VIBE output into design documents.
- [PLAN](plan.prompt.md): assess the selected design, execution slices, dependencies and checks.
- [EXECUTE](execute.prompt.md): carry out ready execution slices using STRICT MODE automatically.
- [VIBE](vibe.prompt.md): combine the development activities, documenting decisions and honoring philosophies throughout.

[STRICT MODE](strict.prompt.md) remains the implementation fidelity protocol and direct entrypoint, with the same sufficient-plan prerequisite as EXECUTE. [REVIEW](review.prompt.md) assesses actual results. A passing user-requested TASK review completes it in the same flow unless read-only. Keep packet closure and archive separate.

Modes accept sufficient authoritative external/existing context without mandatory native work registration or recreated predecessor documents. Strongly recommend the complete applicable lifecycle for substantial work. PLAN and EXECUTE in STRICT MODE are mandatory before implementation, including during VIBE; proportionality changes planning depth rather than removing it. A sufficient existing plan can satisfy PLAN after readiness assessment.

Use supplied stories as inputs throughout exploration, design, planning and execution. Preserve historical references without generating or maintaining stories. Apply the effective review policy for implementation. A substantial-work review recommendation alone creates no mandatory gate.

The source CLI's help explains these workflows. Development modes are agent guidance rather than feature-execution CLI subcommands; IDEA, TASK and DEFECT have deterministic capture commands, and TASK supports preserving promotion of an existing idea. The existing CLI plan still prepares adoption/migration operations. An overall task can authorize transitions among modes without manually invoking each one, while keeping their responsibilities explicit.

The [lifecycle](../development-lifecycle.policy.md) defines phases consistently. A small task may use several activities in one short pass. Do not claim to have entered another mode as a substitute for performing its work.
