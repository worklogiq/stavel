# Review lifecycle metadata and checklist consistency before commit

<!-- mdcomposer:meta
title: "Review lifecycle metadata and checklist consistency before commit: Captured idea"
kind: recon
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-11-28
-->



## Original idea

<pre>IDEA: we need SOME kind of guard, or pre-commit hook that will prompt stavel to verify that metadata hasn't changed and that it is keeping up with its lifecycle as it should as we move through projects. Example - if a execution document changes, are we changing to in -progress? or like, if all items are checked off on a execution slice, prompt to say "are you sure that you want this in "in progress" and not "complete" and stuff like that.</pre>

## Source

user:2026-11-28:workflow-ideas-research

Captured: 2026-11-29T00:55:59.622Z.

This captures an idea, not an accepted requirement or design. Its capability work record owns lifecycle state.

## Quick research and recommendation

Observed: Existing Git hooks enforce selected branch/push protection, not staged lifecycle consistency. Metadata rules check shape and vocabulary; packet closure checks evidence. Neither document edits nor all checked boxes prove execution or completion.

Evidence: [Git guard operation](../../../../../../src/git-guard.service.ts); [Metadata rules](../../../../../../src/rules/policy.service.ts); [Lifecycle/closure](../../../../../../src/lifecycle.service.ts); [Work updates](../../../../../../src/work.service.ts).

Proposed: Review staged Markdown changes against linked capability and slice records and flag likely drift: work started but still planned, or completed checklists still in progress. Ask for review of the correct state/evidence rather than auto-promoting. Keep document state, execution status, phase, mode and work status distinct.

Next: Design advisory versus blocking policy, staged-index semantics, noninteractive diagnostics, false positives and explicit exception scope. Reuse preserving hook integration; do not silently broaden branch-protection policy.

See the [research overview](../../skill/guided-workflows/workflow-ideas.recon.md) for related captures. These recommendations are research, not accepted design or delivered behavior.


<!-- stavel:idea
{
  "schemaVersion": 1,
  "id": "idea-review-lifecycle-metadata-and-checklist-consiste-2fc72e932556",
  "title": "Review lifecycle metadata and checklist consistency before commit",
  "originalText": "IDEA: we need SOME kind of guard, or pre-commit hook that will prompt stavel to verify that metadata hasn't changed and that it is keeping up with its lifecycle as it should as we move through projects. Example - if a execution document changes, are we changing to in -progress? or like, if all items are checked off on a execution slice, prompt to say \"are you sure that you want this in \"in progress\" and not \"complete\" and stuff like that.",
  "source": "user:2026-11-28:workflow-ideas-research",
  "capturedAt": "2026-11-29T00:55:59.622Z",
  "capabilityId": "cli",
  "ownerId": "cli",
  "requestId": "user:2026-11-28:workflow-ideas-research:lifecycle-guard"
}
-->
