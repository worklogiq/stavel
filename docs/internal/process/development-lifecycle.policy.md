# A proportional development lifecycle

<!-- mdcomposer:meta
title: "A proportional development lifecycle"
kind: "policy"
state: "accepted"
audience: "public"
owner: "repository-maintainer"
updated: 2026-12-28
acceptance: "user:2026-12-05:refine-stavel-architecture"
-->

Use this single phase vocabulary in plans, prompts, and handoffs. Modes describe the activity; phases describe progress. Return to an earlier phase when evidence changes a decision.

The owner's December 5 architecture-refinement instruction establishes composable entry points with mandatory implementation discipline. Strongly recommend EXPLORE -> DESIGN -> PLAN -> EXECUTE -> REVIEW -> CLOSE for substantial work. Recognize sufficient authoritative external stories, requirements, designs and plans rather than recreating predecessor artifacts. Native registration and participation in Stavel's storage are not prerequisites for a sufficiently informed development activity. Native project management remains a core capability alongside selected external trackers and repository-owned records.

## Minimum implementation boundary

Before changing implementation, establish a proportionate PLAN and then EXECUTE in STRICT MODE. Assess an existing plan for sufficiency; no new document or separate invocation is needed when authoritative context already supplies adequate planning. A story or issue alone is not automatically a sufficient plan.

Planning establishes outcome, scope, applicable requirements and philosophies, accepted design or clear intent, defining mechanisms, dependencies, implementation boundaries, acceptance, verification and material risks/questions. Small changes can plan concisely within the conversation or an existing record; substantial initiatives need durable design and coherent slices. Proportionality changes planning depth, not whether planning occurs. Planning does not grant implementation or external-action authority.

EXECUTE preserves those sources. Material design/planning conflicts return affected work to DESIGN/PLAN for an explicit amendment before resuming; independent ready work may continue. VIBE composes the same mandatory planning and strict execution activities. Actual verification is required without a separate REVIEW invocation. CLOSE uses the review/closure activity and applicable checked packet operations; it is not permission to merge or publish.

IDEA is a lightweight native capture posture before deeper work: preserve the thought and register it as planned work in exploration, without starting that exploration or requiring a story/design packet. The selected backend determines its canonical owner: legacy capability records retain their accepted role; Markdown-native captures retain identity and transfer delivery authority to an accountable execution plan when selected. Later modes preserve identity and original source. Ordinary external-context engineering activities do not require native capture.

| Phase | Outcome | Typical mode |
| --- | --- | --- |
| 0 Recon | Relevant docs, behavior, gaps, and side effects mapped | EXPLORE or REVIEW |
| 1 Requirements | Accepted behavior, non-goals, and required mechanisms | EXPLORE |
| 2 Design | Boundaries, alternatives, contracts, risks, and decisions | DESIGN or EXPERIMENT |
| 3 Slice planning | Sufficient proportionate plan; coherent slices/dependencies and optional coordination where warranted | PLAN |
| 4 Implementation | Code or documents implement the authorized slice | EXECUTE using STRICT MODE |
| 5 Verification | Requirement-level evidence and residual limitations | REVIEW |
| 6 Close and handoff | Current docs, truthful status/evidence, open work and appropriate archive | CLOSE through REVIEW |

EXPERIMENT can be standalone learning/POC work or support another phase. EXPLORE can begin with a story or an open problem. DESIGN turns that evidence into design docs; PLAN sets up execution from the selected design, with dependencies and acceptance checks. EXECUTE performs the work. VIBE combines the applicable activities in short loops while preserving philosophies and durable records. A single authorized task can cover explicit transitions without collapsing these responsibilities or requiring a separate user invocation for every phase.

The approved retirement of native story output supersedes earlier guidance permitting optional stories in PLAN. Preserve supplied stories as inputs and historical packet members as evidence. Do not generate or maintain native stories. Apply the [compatibility rules](../dev/story-workflow.guide.md) to older configurations and interrupted work.

## Match the packet to the work

- A typo or low-impact edit can use the task and final note; no architecture packet or artificial regression test is required.
- A defect or small feature can use one [slice](../templates/execution/execution-slice.template.md) containing relevant recon, acceptance, and checks. Reproduce a defect first when practical.
- A major change normally uses product/requirements/design, decisions as needed, and a [plan](../templates/execution/execution-plan.template.md) with slices. Use a separate [test plan](../templates/design/test-plan.template.md) when multiple boundaries require coordination.
- An uncertain algorithm starts with an [experiment](../templates/execution/experiment.template.md), not a promise of implementation success.

The task can authorize implementing an already clear requirement; explicit acceptance does not require asking the same permission again. Resolve decisions only at the boundary where they materially change the contract.

## Completion

The engineering report and the user's local TASK status answer different questions. A passing user-requested [TASK review](prompts/review.prompt.md#native-task-completion) includes completion. Explicit direction to mark it done ends tracking even with outstanding requirements. Neither decision changes actual checks, packet progress or external authority.

Use `COMPLETE`, `PARTIAL`, or `BLOCKED` with evidence, affected scope, and next actions. Complete means all in-scope requirements are satisfied to the agreed standard. Partial means useful work landed with gaps. Blocked names the dependent decision or unavailable prerequisite. A blocked slice does not prevent independent authorized work.

Update the canonical owner docs alongside the change. Preserve completed execution notes and superseded reasoning under the project's archive policy, with current documents pointing to current authority. Issues and PRs coordinate delivery; they do not replace accepted requirements.
