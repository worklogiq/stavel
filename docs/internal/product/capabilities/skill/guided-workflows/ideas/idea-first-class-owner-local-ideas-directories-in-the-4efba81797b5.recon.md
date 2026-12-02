# First-class owner-local ideas directories in the documentation taxonomy

<!-- mdcomposer:meta
title: "First-class owner-local ideas directories in the documentation taxonomy: Captured idea"
kind: recon
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-11-28
-->



## Original idea

<pre>IDEA: we already have an idead register right? do you think it makes sense to have a like "brainstorm" or "ideas" directory where we keep each file&gt;? and we keep that in our documentation taxonomy as part of a first class directory in our design docs? (and for that matter, ouir consumer's design docs</pre>

## Source

user:2026-11-28:workflow-ideas-research

Captured: 2026-11-29T00:56:00.874Z.

This captures an idea, not an accepted requirement or design. Its capability work record owns lifecycle state.

## Quick research and recommendation

Observed: There is already one recon file per idea under the selected owner's ideas/ directory. workflow.ideas.directory and statusFiles are configurable. The taxonomy does not explicitly describe that first-class owner-local home.

Evidence: [Capture location policy](../../../../../../../src/idea.service.ts); [Documentation taxonomy](../../../../../process/documentation-taxonomy.policy.md); [Accepted capture design](../idea-capture.design.md).

Proposed: Document ideas/ as a first-class owner-local design/discovery home for Stavel and adopters, with configurable naming such as brainstorm. Retain the pointer-only global registry plus capability status as the single current-state register; directory navigation must not become another backlog.

Next: Draft the small taxonomy/adopter/template amendment, link ideas to later design/task owners, and preserve existing paths/identities unless a separately aligned migration selects moves.

See the [research overview](../workflow-ideas.recon.md) for related captures. These recommendations are research, not accepted design or delivered behavior.


<!-- stavel:idea
{
  "schemaVersion": 1,
  "id": "idea-first-class-owner-local-ideas-directories-in-the-4efba81797b5",
  "title": "First-class owner-local ideas directories in the documentation taxonomy",
  "originalText": "IDEA: we already have an idead register right? do you think it makes sense to have a like \"brainstorm\" or \"ideas\" directory where we keep each file\u003e? and we keep that in our documentation taxonomy as part of a first class directory in our design docs? (and for that matter, ouir consumer's design docs",
  "source": "user:2026-11-28:workflow-ideas-research",
  "capturedAt": "2026-11-29T00:56:00.874Z",
  "capabilityId": "skill",
  "ownerId": "guided-workflows",
  "requestId": "user:2026-11-28:workflow-ideas-research:idea-taxonomy"
}
-->
