# TASK workflow for actionable work alongside IDEA

<!-- mdcomposer:meta
title: "TASK workflow for actionable work alongside IDEA: Captured idea"
kind: recon
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-12-02
-->



## Original idea

<pre>IDEA: do we need a "task" subworkflow too? What we would do with this is "idea" is just a thought" and "task" is something that we would actually create a task in a register.</pre>

## Source

user:2026-11-28:workflow-ideas-research

Captured: 2026-11-29T00:55:52.188Z.

This captures an idea, not an accepted requirement or design. Its capability work record owns lifecycle state.

## Quick research and recommendation

Observed: IDEA already creates a registered work item and a draft recon file. TASK is absent from the supported modes. Therefore registration alone cannot distinguish TASK from IDEA.

Evidence: [Capture service](../../../src/idea/idea.service.ts); [Work service](../../../src/work/work.service.ts); [Modes](../process/prompts/index.md).

Proposed: Add a lightweight TASK posture for actionable requested work, with an intended outcome, acceptance and next action proportional to the request. Keep IDEA as thought capture. Use the same capability-owned register, and preserve identity/source when an idea becomes a task. TASK capture does not itself authorize implementation.

Next: Design entry criteria, minimal fields, promotion, mode/workType compatibility and the first-class shared tasks home described below. Decide whether a deterministic task CLI is needed alongside the skill workflow.

## December 2 scope addition: first-class tasks directory

The owner requested that this TASK workflow idea also account for a first-class directory similar to the selected [shared ideas home](../decisions/shared-ideas-home.decision.md). Source: user:2026-12-02:task-workflow-first-class-directory.

Include a shared `docs/internal/tasks/` home alongside `docs/internal/ideas/` in the future TASK design, for Stavel and the default conventions offered to new adopters. Treat tasks as a first-class documentation-taxonomy concept, with a configurable repository-relative home, framework-home relocation and navigation that makes task records discoverable before their capability owner is known. Honor existing adopter conventions and explicit directory choices; selecting a new default must not silently move existing records.

Each task document should retain its capability/feature owner, source, intended outcome, proportional acceptance criteria and next action. Capability status files remain the lifecycle owners and the work registry remains pointers only; the shared tasks directory and its index provide documents and navigation rather than a second backlog. Designs and execution packets keep their existing owner homes.

Define IDEA-to-TASK promotion so the original idea, identity, source and history remain traceable without duplicate registered work. Account for the separate idea and task document homes explicitly when designing that transition. Select the task document role, typed filename, template and configuration keys during design; this amendment does not introduce supported TASK commands or configuration yet.

This adds directory support to the captured idea's scope. The idea remains planned for later exploration/design; implementation has not started.

See the [research overview](../product/capabilities/skill/guided-workflows/workflow-ideas.recon.md) for related captures. These recommendations are research, not accepted design or delivered behavior.


<!-- stavel:idea
{
  "schemaVersion": 1,
  "id": "idea-task-workflow-for-actionable-work-alongside-idea-fe774546d112",
  "title": "TASK workflow for actionable work alongside IDEA",
  "originalText": "IDEA: do we need a \"task\" subworkflow too? What we would do with this is \"idea\" is just a thought\" and \"task\" is something that we would actually create a task in a register.",
  "source": "user:2026-11-28:workflow-ideas-research",
  "capturedAt": "2026-11-29T00:55:52.188Z",
  "capabilityId": "skill",
  "ownerId": "guided-workflows",
  "requestId": "user:2026-11-28:workflow-ideas-research:task-workflow"
}
-->


## December 3 VIBE implementation

Source: user:2026-12-03:vibe-open-work-items. Earlier proposal/next-action statements above are historical capture context; capability work owns current lifecycle.

TASK now captures original request, outcome and acceptance through the existing checked journal/work registration. Promotion preserves the original idea ID, source record and capture identity, creates the task record and appends history without another backlog item. Shared tasks home and editable template are configurable. Source: task.service and the actionable-capture design; focused preview/retry/stale/promotion/template tests passed. Final integrated evidence owns closure.

The [integration verification](../product/capabilities/skill/guided-workflows/open-work-vibe.verification.md) records actual final checks, limitations and next actions. AI-assisted semantic selections are nondeterministic; deterministic application does not prove semantics.
