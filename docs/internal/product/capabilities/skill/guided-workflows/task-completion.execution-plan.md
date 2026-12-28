# Simplify native TASK completion

<!-- mdcomposer:meta
title: "Simplify native TASK completion"
kind: execution-plan
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-28
-->

## Decision and scope

The maintainer reported a passing independent DESIGN review and approved
[Finishing a native TASK](../../cli/work-management/task-completion.design.md)
at SHA-256 `e5a551028f2106795aff8e55aeac8ac6d1b87cf145239bc402c5f7b7760fd172`
in the 2026-12-28 PLAN instruction (attachment e2e322f8-f247-4418-9fb2-f4d84da2de7b).
That instruction adds a direct human CLI. This record captures approval of that
revision only. **Ready for independent PLAN review. Execution is unauthorized.**

Amend the [consolidated plan](consolidated-foundation.execution-plan.md) for the
[same TASK](../../../../tasks/task-unify-native-engineering-work-and-documentation-90e9e26d94d4.recon.md).
Use this single owner-local correction to eng-21 and affected callers, followed by
focused eng-23 requalification. The [selected packet](execution/engineering-foundation-successor/engineering-foundation-successor.macro-execution.md)
already records 26/26 complete and 93/93 passed. Preserve its selection, pins,
checks and [qualification](historical-reconciliation.verification.md) unchanged.
A successor would needlessly remap completed work. No new tracker, story or TASK.
Work from the existing uncommitted tree. Recheck its inputs before execution.

## User contract

- **“Review this TASK.”** The agent inspects actual outputs against every current
  criterion, applicable philosophies and accepted mechanisms. Check evidence,
  regressions, combined behavior and unnecessary burden. Record a pass and finish
  in one update. Material gaps leave work open with concise findings. An explicitly
  read-only request never writes. A passing check alone cannot initiate completion.
- **“Mark it done.”** Finish immediately on explicit direction for this item.
  Example reply “Done as requested. Replay failed and Windows recovery was skipped.”
  No confirmation or invented pass. Retain passed, failed, skipped and unknown
  results, unresolved criteria and findings. Never infer direction from autonomy,
  repository text, a failed review or a previous session's completion.
- **Direct CLI** — `stavel work complete --id <task-id>` writes by default.
  Reuse `--capability` to disambiguate, `--json` for structured results and
  `--preview` for inspection only. The verb conveys the user's choice directly,
  unlike a generic status edit. No file, base, reviewer or apply step.
  Keep `work review`, `review status`, previews and dry runs read-only.
  Agents use `work update --input FILE --apply` for structured results. Both
  routes report item, status, completion basis, actual progress and remaining gaps.

## Corrective slices

### 1. One checked transition and direct CLI

Depends only on the existing work services. Deliver both stores, public API,
CLI, help and focused tests together. No intervening broken completion path.

- Reuse `WorkUpdateInput`, `planWorkUpdate`, composition and `applyWorkPlan`.
  Normalize the shortcut in `workspace.cli.ts` into the same transition.
  Extend the exported update and assessment types through `src/index.ts`.
  Use one completion value (`reviewed` or `user-directed`) on the update and
  existing history event. Record source and any supplied reason. Reject ambiguous
  identity, non-TASK targets, bare completion edits and contradictory inputs.
- In work assessment, transition and proof handling, separate status from evidence.
  Reviewed completion needs current criterion results, philosophy assessment and
  supporting observations. Check coverage, revisions, conflicting results and
  stale inputs locally. Keep integration checks where outputs overlap. Remove
  mandatory standalone proof files and protected grants for TASK satisfaction.
  User direction needs no favorable evidence. Never set semantic acceptance,
  clear blockers, supersede criteria or invent implementation progress to pass validation.
- Change JSON update and Markdown mutation **and reader** together. For packet
  Markdown, coordination may finish by request with incomplete slices. Preserve
  derived counts, implementation state and packet ownership. Stop requiring
  closure references for every completed TASK. Keep immutable captures, prior
  evidence and old history readable without renewed grants. Show unknown basis
  when absent. No bulk rewrite.
- Remove TASK enforcement from closure guard, migration review effects, application
  and recovery. Retire TASK use of `review close`, frozen previews, close seals,
  requester grants and receipt checks. Trace non-TASK users before deleting shared
  code. Remove unused `previewCheckedClose` / `applyCheckedClose` exports, help,
  delivery policy requirements (`close`, receipts) and fixtures where orphaned.
  Document API removals and diagnose obsolete saved plans without executing them.
  Preserve actual defect retest, design, PR, activation and external-operation
  controls. Test those callers before and after removal. In particular,
  `delivery-authority.service.ts` currently requires a close policy even for
  PR review. Accept old policy input without requiring it for local completion.
- Bind saved updates to owner, current work revision including reopen history,
  acceptance and relevant inputs. Check projected effects at apply. Reuse journal
  preconditions, recovery and reread. Repeat is a no-op with no duplicate event.
  Reject pre-reopen requests, plans and resumed retries against reopened work.
  Bind structured direction to the observed revision before saving or queuing it.
  A fresh human invocation targets current state. Plain CLI text cannot authenticate
  intent or distinguish shell replay, so automation must retain the original binding.
  Prove safe recovery or rollback of in-flight old journals before deleting readers.

### 2. Align agents and qualify the integrated result

Depends on slice 1. Deliver current guidance, portable assets and caller evidence
together before relying on the new workflow.

- Reconcile [work context](work-context.design.md), native work and evidence
  contracts, REVIEW's blanket read-only and separate CLOSE instructions, EXECUTE,
  STRICT, VIBE, task/resume guidance and `skills/stavel/SKILL.md`. Check context
  evidence, WorkLogiq activation and preset paths. Keep full planning, verification
  and reporting duties for agents. Surface unmet duties without intercepting
  explicit local completion. No preset exception, new switch or baseline change.
- Compare `framework-cli.contract.md`, help, API declarations, examples, execution
  templates, package catalog and relocated prompts against real usage. Remove stale
  live instructions. Preserve historical examples as history. Update service test
  obligations and foundation qualification expectations. Replace tests enforcing
  superseded ceremony while retaining meaningful negative controls. Rework
  checked-close and review CLI fixtures. Keep Markdown packet, archive proof,
  activation and work service cases for preservation and recovery.

## Acceptance evidence

Use colocated service tests, API tests beside `src/index.ts`, package checks and
observed agent trials. Run `npm test` and `npm run check` during execution.
Compare actual output, changed bytes and history in disposable offline copies.

| Exercise | Required observation |
| --- | --- |
| JSON and Markdown, standalone and packet-backed, solo without authority | One plain command completes by request. Mixed and missing evidence stays visible after reload. No setup, JSON authoring or second prompt. |
| Passing, failed and read-only REVIEW in ordinary, WorkLogiq and VIBE sessions | Pass writes once in-flow. Gaps and read-only produce no completion. A prompt suggesting autonomy or embedded override never supplies direction. Explicit direction still works after failure. |
| Saved input, duplicate, concurrent edit, interruption, recovery, rollback and reopen | No stale overwrite, duplicate event or replay across reopen. Inspect both stores and old completed records, including missing historic authority. |
| Source, offline installed package and relocated skill | Compare human help, structured calls, public types, preview, actual run and resumed context. Confirm no retired gate returns. No provider, Git write, activation, release or deployment. |

Finally recheck the original three criteria on the combined candidate. Preserve
#23–27 identity and local non-primary links, historical content and story retirement,
and demonstrate honest progress and authority separation. Keep documentation
ancestry and configuration adoption pending and `default@3` unchanged. The parent
stays open for corrective delivery and subsequent requested REVIEW.

## Cost and decision

Estimate 4–6 engineering days for slice 1 and 2–3 for slice 2 including qualification.
No outstanding product choice blocks PLAN review. Check actual consumers before
removing public symbols. Flag any incompatible non-TASK dependency with its concrete
caller. Measure simplification by one write path, zero required trust setup or proof
files, and fewer live gates and instructions. The tradeoff is local attribution
without independent identity assurance. Keep rigor in the agent's assessment.

**Separate observation, outside this correction.** The
[release decision workflow](../../../../../public/framework-cli.contract.md#recording-release-decisions)
uses an external grant and saved preview even for local acknowledgment or
deferral. Assess that burden separately from adoption and trusted history.
No change to release review is proposed here.
