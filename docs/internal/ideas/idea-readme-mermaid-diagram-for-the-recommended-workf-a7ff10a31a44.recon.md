# README Mermaid diagram for the recommended workflow

<!-- mdcomposer:meta
title: "README Mermaid diagram for the recommended workflow: Captured idea"
kind: recon
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-11-30
-->



## Original idea

<pre>IDEA: in our readme, we need the "reccomended workflow" in a mermaid document. (github supports mermaid right?) and that would be "IDEA/TASK/EXPLORE" &gt; DESIGN &gt; PLAN &gt; EXECUTE &gt; CLOSE.</pre>

## Source

user:2026-11-28:workflow-ideas-research

Captured: 2026-11-29T00:55:55.419Z.

This captures an idea, not an accepted requirement or design. Its capability work record owns lifecycle state.

## Selected delivery on November 30

The owner explicitly selected this diagram. It is now present in [README](../../../README.md), with TASK proposed and REVIEW / CLOSE explained. The [onboarding design](../product/capabilities/skill/guided-workflows/public-onboarding.design.md) and [preparation verification](../product/contracts/framework/first-npm-release-preparation.verification.md) distinguish source delivery from unverified actual GitHub rendering; current work state is in the capability status.

## Original research and recommendation

Observed: GitHub supports Mermaid fenced blocks in Markdown. Current Stavel modes include REVIEW for closure; TASK and a named CLOSE mode are not implemented.

Evidence: [Current modes](../process/prompts/index.md); [Lifecycle](../process/development-lifecycle.policy.md).

External verification: [GitHub diagram documentation](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams) describes Mermaid fences and Markdown rendering.

Proposed: Add the requested onboarding flow IDEA/TASK/EXPLORE → DESIGN → PLAN → EXECUTE → CLOSE to the eventual concise README, coordinated with TASK design. Explain CLOSE as the reviewed closure outcome or label REVIEW / CLOSE until a new named mode is selected. Mark TASK as proposed until delivered.

Next: Use a simple Mermaid flowchart and verify README rendering and truthful mode labels. Keep optional proportional paths and EXPERIMENT/VIBE available through linked detailed guidance.

See the [research overview](../product/capabilities/skill/guided-workflows/workflow-ideas.recon.md) for related captures. These recommendations are research, not accepted design or delivered behavior.


<!-- stavel:idea
{
  "schemaVersion": 1,
  "id": "idea-readme-mermaid-diagram-for-the-recommended-workf-a7ff10a31a44",
  "title": "README Mermaid diagram for the recommended workflow",
  "originalText": "IDEA: in our readme, we need the \"reccomended workflow\" in a mermaid document. (github supports mermaid right?) and that would be \"IDEA/TASK/EXPLORE\" \u003e DESIGN \u003e PLAN \u003e EXECUTE \u003e CLOSE.",
  "source": "user:2026-11-28:workflow-ideas-research",
  "capturedAt": "2026-11-29T00:55:55.419Z",
  "capabilityId": "skill",
  "ownerId": "guided-workflows",
  "requestId": "user:2026-11-28:workflow-ideas-research:workflow-mermaid"
}
-->
