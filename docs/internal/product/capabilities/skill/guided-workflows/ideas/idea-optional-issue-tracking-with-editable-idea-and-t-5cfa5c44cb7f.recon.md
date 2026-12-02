# Optional issue tracking with editable IDEA and TASK templates

<!-- mdcomposer:meta
title: "Optional issue tracking with editable IDEA and TASK templates: Captured idea"
kind: recon
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-11-28
-->



## Original idea

<pre>IDEA: when running the IDEA workflow, OR the task workflow - users should be able to enable or disable an ability to track that in their issue tracking system with a template. We would also need an IDEA and TASK template provided by the framework, and editable by the users.  (disabled by default, but the first time we run it we should ask unless already answered)</pre>

## Source

user:2026-11-28:workflow-ideas-research

Captured: 2026-11-29T00:55:53.050Z.

This captures an idea, not an accepted requirement or design. Its capability work record owns lifecycle state.

## Quick research and recommendation

Observed: The framework already supplies an editable IDEA template via artifact.idea and repository amendments. TASK templates and external issue-tracking policy are absent. Story policy/template customization supplies a relevant existing pattern.

Evidence: [IDEA template](../../../../../templates/execution/idea.template.md); [Artifact rendering](../../../../../../../src/artifact.service.ts); [Story workflow](../../../../../dev/story-workflow.guide.md); [Configuration validation](../../../../../../../src/configuration.service.ts).

Proposed: External tracking defaults to disabled. On the first applicable IDEA/TASK use, ask unless a prior answer exists; persist the scoped answer and allow later changes. Supply separate editable IDEA and TASK templates and preserve user edits on upgrades. Record provider/project/template selection and distinguish local capture from explicitly authorized external creation.

Next: Design how unanswered differs from explicitly disabled, per-workflow/repository scope, template fields, provider adapters, retry deduplication and failure reconciliation. This capture creates no external issue.

See the [research overview](../workflow-ideas.recon.md) for related captures. These recommendations are research, not accepted design or delivered behavior.


<!-- stavel:idea
{
  "schemaVersion": 1,
  "id": "idea-optional-issue-tracking-with-editable-idea-and-t-5cfa5c44cb7f",
  "title": "Optional issue tracking with editable IDEA and TASK templates",
  "originalText": "IDEA: when running the IDEA workflow, OR the task workflow - users should be able to enable or disable an ability to track that in their issue tracking system with a template. We would also need an IDEA and TASK template provided by the framework, and editable by the users.  (disabled by default, but the first time we run it we should ask unless already answered)",
  "source": "user:2026-11-28:workflow-ideas-research",
  "capturedAt": "2026-11-29T00:55:53.050Z",
  "capabilityId": "skill",
  "ownerId": "guided-workflows",
  "requestId": "user:2026-11-28:workflow-ideas-research:tracker-policy"
}
-->
