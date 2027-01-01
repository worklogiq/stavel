# Terminal access and recovery

<!-- mdcomposer:meta
title: "Terminal access and recovery"
kind: accessibility-plan
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-31
-->

## Scope and applicable target

A developer must be able to inspect a target, recognize missing authority and leave without
changing it. This supplements the [service plan](service-verification.test-plan.md)
and [CLI interface contract](../../../../public/framework-cli.contract.md#exit-and-side-effect-boundaries).
Cover the terminal, redirected text and structured output independently. A readable JSON document
does not settle interactive accessibility.

## Interaction and recovery

Start with help and a temporary empty target. Follow a keyboard-only setup from the first question
to a correction. Check that prompts identify the selected target, answer scope and required input.
Cancel before alignment and compare the directory and user-home inventories to the preimages.
Repeat with closed stdin in noninteractive mode. Require bounded termination, a clear next action
and no plan application. Distinguish refusal, pending input and a successful preview by text and
exit status without relying on color, a spinner or cursor motion.

For an incorrect scope, return to read-only inspection. Identify the current scope and actual source
before retrying. If an operation already started, inspect its journal before resuming or rolling back.
Never suggest retrying an unknown external effect.

## User and technology coverage

Compare default and narrow terminals, plain text redirected to a UTF-8 file and a screen reader
on a named terminal version. A reviewer should locate the offending input, hear the recovery action
once and reach the relevant prompt without a mouse. Verify that progress output does not corrupt
machine-readable stdout. Preserve command names and paths across line wraps.

## Evidence and gaps

Record launcher, runtime, terminal, presentation mode, exit status and before/after state.
Test a truncated or color-only refusal as a negative control. A captured command stream cannot
establish focus order or speech. Keep keyboard, terminal width and assistive-technology outcomes
open until observed. The [role trial](../../../dev/role-coverage.verification.md) reports the
separate locator assessment.
