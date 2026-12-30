# EXECUTE

<!-- mdcomposer:meta
title: "EXECUTE"
kind: prompt
state: accepted
audience: public
owner: repository-maintainer
updated: 2026-12-28
acceptance: "user:2026-12-06:implement-structured-execution-responses"
-->

Read the selected implementation plan or packet, accepted design/requirements, applicable philosophies, actual user changes, scope and dependency evidence. EXECUTE carries out ready authorized work using [STRICT MODE](strict.prompt.md) automatically. An authoritative external plan can satisfy planning; assess sufficiency rather than requiring a Stavel-native packet, story or registration. Direct STRICT MODE has the same planning prerequisite.

Before implementation, verify that [PLAN](plan.prompt.md) responsibilities are satisfied proportionally: outcome, scope, requirements/philosophies, established design/intent, defining mechanisms, dependencies, boundaries, acceptance, verification and material risks. If missing or unready, identify that boundary and explicitly perform PLAN when authorized; return to [DESIGN](design.prompt.md) for material missing design decisions. A single lifecycle instruction can cover these transitions without ceremonial permission prompts, but keep actual activities/phase explicit. EXECUTE does not silently absorb planning/design or accept proposed requirements.

Do not substitute an easier mechanism, weaken constraints, change acceptance, mock away required integration or invent exceptions. A genuine design/planning defect requires an explicit amendment and reconciliation of affected sources before dependent execution resumes. Verification is mandatory without a separate REVIEW invocation; recommend meaningful independent review for substantial/high-risk work and preserve selected review policy.

Implement dependency-ready scope, verify defining mechanisms and relevant behavior, reconcile canonical slice results and the selected native or external work authority when participating, and report the actual delivery boundary. For a user-requested TASK review or direct instruction to finish, use [REVIEW](review.prompt.md#native-task-completion). Ordinary execution authority never supplies user direction. Do not create a native status record for an activity that uses sufficient external context. Continue independent authorized work when another portion is blocked. Source edits, conflicting selected plans and stale prerequisites require revalidation before resuming.

Result: COMPLETE, PARTIAL or BLOCKED for the actual selected scope, with implementation/check evidence, deviations and next action. Slice/PR readiness is distinct from initiative completion or permission to publish, merge, deploy or contact anyone.

For replies covering code changes, including partial progress and handoffs, use the canonical [STRICT response format](strict.prompt.md#response-format). Keep its status-first fields and add relevant slice-specific outcomes. Requirements-only discussion need not use that structure.

Design PRs are recommended by default for substantial work, not a forced lifecycle gate. Honor an explicitly required repository policy, but otherwise the user may go directly from DESIGN to PLAN or design a small change. Record selected design separately from actual review/acceptance; never invent PR approval or require ceremonial permission for a chosen authorized path.
