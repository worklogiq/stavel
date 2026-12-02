# TASK workflow for actionable work alongside IDEA

<!-- mdcomposer:meta
title: "TASK workflow for actionable work alongside IDEA: Captured idea"
kind: recon
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-11-28
-->



## Original idea

<pre>IDEA: do we need a "task" subworkflow too? What we would do with this is "idea" is just a thought" and "task" is something that we would actually create a task in a register.</pre>

## Source

user:2026-11-28:workflow-ideas-research

Captured: 2026-11-29T00:55:52.188Z.

This captures an idea, not an accepted requirement or design. Its capability work record owns lifecycle state.

## Quick research and recommendation

Observed: IDEA already creates a registered work item and a draft recon file. TASK is absent from the supported modes. Therefore registration alone cannot distinguish TASK from IDEA.

Evidence: [Capture service](../../../../../../../src/idea.service.ts); [Work service](../../../../../../../src/work.service.ts); [Modes](../../../../../process/prompts/index.md).

Proposed: Add a lightweight TASK posture for actionable requested work, with an intended outcome, acceptance and next action proportional to the request. Keep IDEA as thought capture. Use the same capability-owned register, and preserve identity/source when an idea becomes a task. TASK capture does not itself authorize implementation.

Next: Design entry criteria, minimal fields, promotion and mode/workType compatibility. Decide whether a deterministic task CLI is needed alongside the skill workflow.

See the [research overview](../workflow-ideas.recon.md) for related captures. These recommendations are research, not accepted design or delivered behavior.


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
