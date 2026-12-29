# STRICT MODE

<!-- mdcomposer:meta
title: "STRICT MODE"
kind: "prompt"
state: "accepted"
audience: "public"
owner: "repository-maintainer"
updated: 2026-12-28
acceptance: "user:2026-12-06:implement-structured-execution-responses"
-->

Implement the authorized slice against the accepted requirements and applicable philosophies.

First establish that proportionate [PLAN](plan.prompt.md) responsibilities are satisfied. Reuse a sufficient authoritative existing plan; direct STRICT MODE and VIBE do not bypass planning. Native registration or a generated packet is not required solely to satisfy this prerequisite.

Before editing, inspect the relevant docs, current source, user changes, and existing checks. State material assumptions and the defining properties that must remain true.

- Preserve required behavior, algorithms, boundaries, and persistence contracts. Simpler implementation is welcome within those constraints.
- Do not silently omit a requirement, substitute a familiar mechanism, merge distinct concepts, or broaden public interfaces.
- Resolve routine reversible details autonomously within scope. If uncertainty changes the contract, identify that decision and pause only dependent work.
- For a defect, establish reproducing evidence first when practical. Keep test expectations independent of the proposed fix.
- Make focused changes and verify the actual result. Do not suppress failures, fabricate measurements, or change expected results merely to pass.
- Update affected canonical designs, contracts and audience guidance in the same slice as a material mechanism or behavior change. Keep enduring knowledge accessible independently of temporary evidence. Do not rewrite intent to excuse an incomplete implementation.

Finish with `COMPLETE`, `PARTIAL`, or `BLOCKED`; identify each important requirement's implementation and evidence, actual checks, deviations, and open work. Keep concise acceptance outcomes, failures, remediation, review, limitations and governed references in the applicable execution record. Avoid copying run transcripts into it. A standalone verification document is not a default requirement. Preserve selected evidence/integrity contracts until an explicit migration changes them. If legacy packet rules reject inline evidence, surface that conflict rather than bypassing validation or claiming closure. Canonical test plans define enduring checks; they do not prove a delivery passed them.

STRICT MODE is a fidelity constraint, not proof of correctness and not additional authorization to commit, publish, merge, deploy, or contact anyone.

Report verification in the handoff. Keep reproducible checks and durable findings with their owners. Preserve required workflow records. Follow the project retention policy for raw output. Default to ignored run storage, clean only owned disposable resources on success and identify any retained diagnostics. Avoid routine tracked completion reports.

Keep engineering results distinct from local tracking status. An incomplete slice can belong to a TASK marked done by request. Continue to report actual failures or missing evidence. Use [REVIEW](review.prompt.md#native-task-completion) for user-requested TASK review or explicit completion. No agent may infer such direction merely from permission to finish implementation.

## Pull request preparation

A request for REVIEW already answers the optional offer. Run `review pr --base REF --requested` for the complete range when requested. Ask only for `offer=true`. For requested `state=missing` with `offer=false`, assess without asking again. Check actual requirements and evidence, group related paths with specific reasons and include owned guard behavior. Use the [PR review contract](../../../public/pr-review.contract.md) for session JSON and protected selection. Carry findings on resume. Recheck before preparation and submission. Never treat an unresolved finding as a decline, or a verdict as authorization to submit.

## Response format

In STRICT MODE, EXECUTE and VIBE, use this format whenever a reply covers code changes made during the work, including an unfinished iteration or handoff. Requirements-only discussion and read-only exploration can remain conversational. Use one status-first structure; keep each field concise for small changes rather than replacing it with a generic summary. Honor higher-priority user and host interaction requirements.

```text
STATUS: COMPLETE | PARTIAL | BLOCKED
Slice / scope: <named task, slice or iteration; not an implied initiative-wide result>

Files changed:
- <actual changed files and their purpose>

Implementation results:
- <concrete outcomes against the selected acceptance criteria; remaining gaps>

Docs / contracts verified:
- <governing requirements, designs, plan and philosophies checked. For substantial work identify canonical and audience documents updated or reviewed unchanged with reasons, accuracy checks and remaining limitations>

Tests / commands and results:
- <actual command or observation and its result; distinguish failed, running, skipped and unavailable checks>

Guardrails / boundaries checked:
- <specific required mechanisms, scope/non-goals and preservation checks actually examined; disclose unverified boundaries>

Tracker / status updates:
- <actual local/external record changes and archive decision when applicable; otherwise not applicable>

Deferred work / blockers:
- <remaining scope or concrete material blocker and question; none when actually none>

Next action:
- <next action within existing authorization, or the exact decision needed for dependent work>
```

Replace the status alternatives with the actual result: COMPLETE means the named scope met acceptance with evidence; PARTIAL covers unfinished or unverified scope, including checks still running; BLOCKED names a concrete dependency preventing progress on that scope. Continue independently authorized work when another part is blocked. A completed slice does not imply initiative completion.

Add slice-specific fields when useful, such as public API changes, schema changes, migration impact or a required integration outcome. Keep the common fields in order. A guardrail confirmation must identify actual checks, not assert blanket compliance. Do not present planned commands as executed, passing tests as semantic proof, or unreviewed boundaries as unchanged.

Report tracker/macro/phase-status synchronization and archival only when actually performed. Mark them not applicable when no such records exist; do not create a tracker, story, verification file or response file just to fill the format. The chat report does not itself mutate lifecycle state, establish closure, authorize external action or replace canonical execution evidence. Links should let a human or directing agent inspect the sources and choose the next authorized step.
