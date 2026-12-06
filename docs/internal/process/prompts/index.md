# Agent working modes

<!-- mdcomposer:meta
title: "Agent working modes"
kind: "overview"
state: "accepted"
audience: "public"
owner: "repository-maintainer"
updated: "2026-12-05"
acceptance: "user:2026-12-05:refine-stavel-architecture"
-->

Use these short instructions with any coding assistant. They inherit the [constitution](../development-constitution.policy.md) and the task's actual scope and authorization. They do not grant tools, external access, or permission to make changes.

- [PHILOSOPHY](philosophy.prompt.md): update relevant philosophy documents and navigation.
- [TASK](task.prompt.md): register actionable outcomes and acceptance without starting execution.
- [IDEA](idea.prompt.md): capture a quick thought and register it without starting implementation.
- [EXPERIMENT](experiment.prompt.md): standalone experiments, proofs of concept and bounded learning.
- [EXPLORE](explore.prompt.md): discuss requirements or understand the codebase; capture recon.
- [DESIGN](design.prompt.md): turn exploration, experiments or VIBE output into design documents.
- [PLAN](plan.prompt.md): turn a selected design into execution slices, dependencies and optional stories.
- [EXECUTE](execute.prompt.md): carry out ready execution slices using STRICT MODE automatically.
- [VIBE](vibe.prompt.md): combine the development activities, documenting decisions and honoring philosophies throughout.

[STRICT MODE](strict.prompt.md) remains the implementation fidelity protocol and direct entrypoint, with the same sufficient-plan prerequisite as EXECUTE. [REVIEW](review.prompt.md) assesses actual results; CLOSE uses its closure/handoff activity and the selected checked packet operations.

Modes accept sufficient authoritative external/existing context without mandatory native work registration or recreated predecessor documents. Strongly recommend the complete applicable lifecycle for substantial work. PLAN and EXECUTE in STRICT MODE are mandatory before implementation, including during VIBE; proportionality changes planning depth rather than removing it. A sufficient existing plan can satisfy PLAN after readiness assessment.

Stories can enter EXPLORE/DESIGN or be produced by PLAN in an enterprise or other selected workflow. They may flow both ways or be unused, as defined by the user for the task or repository. Input stories need not wait for design review. Implementation honors review/approval requirements selected by the effective repository policy; the default substantial-work review recommendation creates no mandatory gate. New story defaults offer generation when relevant rather than at every PLAN invocation; explicit legacy policies retain their meaning.

The source CLI's help explains these workflows. Development modes are agent guidance rather than feature-execution CLI subcommands; IDEA and TASK have deterministic capture commands, and TASK supports preserving promotion of an existing idea. The existing CLI plan still prepares adoption/migration operations. An overall task can authorize transitions among modes without manually invoking each one, while keeping their responsibilities explicit.

The [lifecycle](../development-lifecycle.policy.md) defines phases consistently. A small task may use several activities in one short pass. Do not claim to have entered another mode as a substitute for performing its work.
