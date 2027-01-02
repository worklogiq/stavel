# Accessible decisions and resumed questioning

<!-- mdcomposer:meta
title: "Accessible decisions and resumed questioning"
kind: accessibility-plan
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-31
-->

## Scope and applicable target

The [guided workflow requirements](guided-workflows.requirements.md#observable-requirements)
include planning readiness and task-scoped customization. A contributor using plain text should
be able to resolve the same choice as a contributor using native host controls.

## Interaction and recovery

Use a disposable request with an accepted project name and one ambiguous change of scope.
Present the remaining question once. Identify the affected setting, task-only and persistent
consequences, and how to correct an answer. Follow the [conversation rules](../../../../dev/agent-questions.guide.md#conversation)
for grouped numbered questions if native controls are unavailable. Neither a preselected answer
nor silence authorizes a change.

Interrupt after the user answers but before alignment. Resume with the same repository revision.
Require the original choice to remain visible and correctable. Amend it to task-only and read back
one recap with the affected work, scope and remaining uncertainty. Verify repository defaults and
target files remain unchanged. Repeat after changing the relevant source. Reopen the affected decision
without discarding unrelated settled answers.

## User and technology coverage

Compare keyboard-only native selection, text-only replies and a named screen reader. Ask the reviewer
to identify what persists and how to cancel without relying on layout, visual emphasis or pointer
controls. Confirm prompts and answers remain associated after wrapping and resumed output.

## Evidence and gaps

Use a negative case that treats a default as consent and another that changes standing policy from a
task-only answer. Reject both. Compare retained answers and file hashes, with sensitive values removed
from any retained transcript. Keep missing host and speech evidence explicit. The
[guided test plan](guided-workflows.test-plan.md#independent-agent-trial) owns the wider agent trial.
