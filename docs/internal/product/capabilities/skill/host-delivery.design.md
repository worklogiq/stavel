# Skill delivery and host access

<!-- mdcomposer:meta
title: "Skill delivery and host access"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-31
-->

## Contract and context

The [skill](index.md) gives agents engineering instructions and access to a complete local tool.
The [framework contract](../../contracts/framework/framework.design.md#package-and-authority)
owns portable contents. The [installation guide](../../../../public/skill-installation.guide.md)
governs host invocation and operator recovery. Use that guide for help references. The required
host entry file remains in its prescribed location outside documentation roots.

## Data flow and responsibilities

The [exporter](../cli/skill-export/skill-export.design.md) selects catalog deliveries for a complete
bundle. The [managed installer](../cli/skill-export/managed-skill-installation.design.md) reconciles
the explicitly selected destinations and preserves ownership evidence. The host discovers an
installation and loads instructions. The agent reads the selected repository's local configuration,
owner records and current scope before using the packaged CLI. Report the installed package,
selected bundle and demonstrated invocation separately.

## Required mechanisms and alternatives

Keep the launcher with its matching runtime and offline framework assets. A copied instruction file
alone cannot supply those dependencies. A lean adopter may refer to distributed guidance without
vendoring a second copy. Follow those references within the chosen distribution while retaining
local decisions and amendments. Never resolve private adopter policy from publisher examples.

## Compatibility and operation

A global package update can leave a stale managed selection. Inspect selected hosts, preview the
managed update and check local additions and conflicts. A conflict or missing journal precondition
blocks the affected mutation. Preserve the original managed wrapper for recovery. Reopen a host
session separately to check what it loaded. No refresh changes repository policy or activates a pack.

## Verification and open decisions

Relocate an export away from its checkout, invoke version and help offline, then compare one
repository decision and one portable passage against their actual sources. Repeat with a stale
host selection and an interrupted managed update in isolated homes. Record preserved user additions,
blocked foreign files, checked recovery and the result of repeat preview. Keep live host identity
unknown unless the selected copy is independently attributable.

## Host accessibility

### Scope and applicable target

The user must be able to select and invoke the intended installation and distinguish a stale session
from a missing executable. Host controls and Stavel's own text are separate test subjects.

### Interaction and recovery

Use the [documented invocation forms](../../../../public/skill-installation.guide.md#invoke-the-installed-skill).
Try keyboard-only selection and a text request. Confirm that the chosen scope and proposed effects
can be read in order before any confirmation. On discovery failure, provide a text route through
inspection and the permitted local launcher. Never infer host invocation from a successful shell probe.

### User and technology coverage

Exercise Codex and Claude Code independently with keyboard input, plain text and a screen reader.
Check if a user can identify a host or installation mismatch and return to the original request.
Use the [guided interaction checks](guided-workflows/text-interaction.accessibility-plan.md) once
the skill has been invoked.

### Evidence and gaps

Record host version, selected scope, actual discovery route and an observable action attributable
to the selected instructions. A stale copy should invalidate the claim. Document unavailable
controls and untested assistive technologies separately. No live-host pass follows from this design.
