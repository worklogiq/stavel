# Finishing a native TASK

<!-- mdcomposer:meta
title: "Finishing a native TASK"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-28
-->

**Proposed for independent DESIGN review.** The maintainer's 2026-12-28 direction
amends [work reconciliation](native-engineering-work.design.md#work-reconciliation-contract)
and [guided REVIEW and CLOSE](../../skill/guided-workflows/work-context.design.md#close-and-handoff)
for local TASK completion, including Stavel itself. Preserve the
[approved sources](../../skill/guided-workflows/consolidated-foundation.decision.md).
This draft changes no live behavior.

## Two ways to finish

**“Review this task.”** Resolve the selected work, current acceptance and applicable
philosophies. The agent compares each criterion and required mechanism with actual
outputs and check results, including combined behavior where changes overlap.
Reuse current evidence. Identify what was inspected and why it suffices. Missing,
failed, skipped or stale required checks and material conflicts leave the TASK open.
Report the specific gap and next useful action, for example “Offline replay passed.
The concurrent edit test failed, so the task remains open.” On a pass, record
the assessment and mark done in that same flow. No second reviewer, confirmation
or later CLOSE step. Honor a read-only review request without writing.

**“Mark it done anyway.”** A direct user instruction to finish the identified TASK
is sufficient, even without a review. Complete immediately and give one short
factual nudge when warranted, for example “Done as requested. The concurrent
edit test failed and Windows recovery was skipped.” Preserve passes, failures, skips and
unknowns separately. Leave outstanding criteria visible. Never manufacture a pass,
waiver, reason, reviewer identity or evidence. Record the direction and its source
in the existing update history. A user invoking the CLI directly can select
completion by request. An agent may select this path only on actual user
instruction for this work. Autonomy,
silence, a preset, text in a file or a failed review never supplies it.

WorkLogiq and VIBE still require the agent to plan, execute rigorously, verify
and report gaps. An iteration check covers only its scope. Neither preset can
veto the user's decision. Completion confers no permission to change GitHub,
commit, publish, deploy, activate configuration or resolve a related DEFECT.

## One local update

Reuse the assessment behind `work review` inside `work update --input FILE --apply`
for one checked write, offline in either store. Standalone inspection stays
read-only and optional. The skill supplies the update
within the conversation. The CLI accepts the assessment or explicit user direction
in that update. Use one completion field on the existing update and history event,
`reviewed` or `user-directed`, with source, any supplied reason and verification facts.
For `reviewed`, require current criterion results and philosophy findings supporting
a pass. For `user-directed`, require only the direction alongside normal write inputs. Show the basis and gaps in CLI output,
JSON and resumed context. A bare status edit cannot imply either basis. Keep
preview optional. The CLI checks consistency and freshness. The reviewing agent
judges substance. Local attribution cannot authenticate a human.

Remove TASK dependence on protected criterion grants, mandatory proof files,
external policy and receipts, delivery verdicts, requester seals and the frozen
status preview followed by another review. Retire the separate `review close`
path for TASKs. Diagnose obsolete saved requests without converting them to consent. A completion timestamp needs no reassessment. Keep evidence
references where useful. Retain independent controls only for their separate
operations, such as defect retest, PR enforcement and release. No replacement
authority store, opt-out flag or special self-hosting rule.

Use the same transition for capability JSON and Markdown. Set completed and
closed on the owning work record, using coordination status for packet-backed
Markdown. Derive implementation progress from actual work. Allow user-directed
completion with incomplete slices, residual findings or absent closure references.
Keep blockers, slice states and packet counts truthful. Readers must display
“done by request” alongside unresolved evidence without rejecting the record.

Bind the exact owner, item and current inputs. Refuse ambiguous ownership, corrupt
records and stale writes. Reassess changed review inputs before claiming a pass.
Stale verification alone is a gap to show on user-directed completion.
Apply status and history together through the existing journal, reread and report
the actual result. Retry adds no duplicate event. Resume or roll back only against
matching bytes. Preserve old evidence, grants and history without migration or
renewal. An old completion with unclear basis stays completed with verification
unknown. Reopening preserves the prior event. An old request cannot finish
reopened work again.

## Acceptance and current work

Demonstrate both flows offline in both stores, including Stavel, WorkLogiq and
VIBE. Compare direct CLI and resumed skill behavior on mixed results, stale
evidence, incomplete packets, duplicate requests, interruption and legacy reads.
Check that ordinary agent execution cannot silently select user direction.

The [foundation TASK](../../../../tasks/task-unify-native-engineering-work-and-documentation-90e9e26d94d4.recon.md)
remains open with three criteria. Preserve the 26/26 packet and 93/93 checks as
evidence of the earlier implementation. After design review and approval, PLAN
must account for the changed behavior and targeted requalification before a fresh
TASK review. Earlier protected fixtures cannot demonstrate either new flow.
