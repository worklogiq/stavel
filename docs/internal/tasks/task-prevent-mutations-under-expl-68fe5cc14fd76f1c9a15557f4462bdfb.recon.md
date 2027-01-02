# Prevent mutations under explicit preview and dry-run requests

<!-- mdcomposer:meta
title: "Prevent mutations under explicit preview and dry-run requests: Actionable task"
kind: recon
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2027-01-01
-->

## Original request

<pre># Workstream B — Urgent preview and dry-run safety correction

Begin a focused VIBE engagement for the published CLI's preview behavior.

Establish this as an independent product correction with its own work record, acceptance criteria and reviewed implementation plan.

Keep it independent of the documentation integration branch where practical. Use an isolated task branch or worktree based on current main.

## Independently reported behavior

An external independent reviewer exercised the actual TypeScript argument parser and command adapters with instrumented replacement writers.

The following results were observed.

- hooks resume --preview forwards dryRun false.
- hooks rollback --preview forwards dryRun false.
- apply --preview forwards dryRun false.
- migrate apply --preview forwards dryRun false.
- migrate resume ignores both --preview and --dry-run.
- migrate rollback ignores both --preview and --dry-run.
- export-skill --preview forwards dryRun false.

The corresponding documented --dry-run operation was honored for hooks recovery, apply, migrate apply and export-skill.

No actual mutations were performed during that independent investigation.

Treat these as reproduction leads. Independently verify them against source, the published distribution and disposable fixtures.

## Governing behavioral requirement

An invocation that explicitly requests preview or dry-run behavior must never silently execute the requested mutation.

Every command accepting such a flag must either:

1. Perform its supported read-only preview or preflight behavior.

2. Reject the unsupported combination before any mutating operation is attempted, with an actionable diagnostic.

Preserve distinctions between preview and dry-run where their documented semantics differ.

Do not implement unnecessary simulated recovery or speculative operations merely to support a flag. Explicit early refusal is acceptable where no meaningful read-only operation exists.

## Investigation scope

Inventory every CLI command, subcommand and supported alias capable of producing side effects.

Include:

- Initialization and adoption.
- Migration planning, application, recovery and rollback.
- Git guard installation and recovery.
- Skill installation, update and export.
- Configuration editing and activation.
- Philosophy adoption and updates.
- Work creation, completion, migration and recovery.
- Execution packet operations.
- Documentation generation and composition.
- Doctor and repair operations.
- Tracking and external-provider operations.
- Release decision and review operations.
- Any other mutation-capable command discovered.

Identify where flags are:

- Parsed.
- Validated.
- Rejected.
- Ignored.
- Forwarded to services.
- Interpreted by the final mutation boundary.

Include interactions between --preview, --dry-run, --apply, approval arguments, interactive prompts, JSON output, aliases and positional command names.

Preserve existing supported combinations and documented behavior.

## Architecture

Prefer a small, consistent correction using existing argument parsing and service boundaries.

Avoid introducing a new command framework or unnecessary infrastructure.

Establish clear command-specific validation so future mutation-capable commands cannot accidentally ignore an explicitly supplied preview or dry-run request.

Keep service responsibility and CLI argument interpretation distinct.

## Acceptance requirements

Demonstrate the correction using realistic disposable fixtures with valid inputs that would ordinarily permit mutation.

Testing only a missing receipt, invalid plan or unavailable target is insufficient.

For applicable cases verify:

- Zero attempted repository mutations.
- Zero attempted Git configuration changes.
- No guard installation or removal.
- No journal advancement or recovery writes.
- No unintended configuration changes.
- No unintended skill installation or export.
- No external issue or provider mutation.
- No unexpected interaction or implicit consent.
- Preservation of existing files, permissions and unrelated state.
- Accurate human-readable and structured diagnostics.
- Correct exit codes.
- Correct behavior when normal execution is explicitly requested without preview flags.

Use instrumented writers and behavioral filesystem comparisons together. A write followed by restoration does not constitute a successful preview.

Verify source, packed npm, installed CLI and relocated skill behavior.

Exercise Windows and Linux where available.

Do not run potentially mutating reproductions against actual working repositories, user installations, real Git configuration or live providers.

## Additional product findings

Preserve the other adoption findings for subsequent engagements:

- Dependent configuration questions and stale follow-ups.
- Explicit retrieval of available philosophy subjects.
- Mixed-audience navigation.
- Proportionate artifact coverage review.
- Ordinary local execution readiness versus protected execution authority.
- Release-decision acknowledgment and deferral authority.

Do not expand the urgent preview correction into those unrelated mechanisms.

## Release direction

Assess this correction for a focused Stavel 0.5.1 patch release.

Do not bundle unrelated configuration, philosophy, navigation or authority changes into the patch.

## Authorization and stopping point

Workstream A is authorized through pull request preparation, automated review and CI qualification, excluding merge.

Workstream B is authorized through VIBE investigation, DESIGN and PLAN only.

Present the consolidated preview behavior inventory, confirmed defects, proposed correction, acceptance matrix and implementation plan for my approval before EXECUTE STRICT.

Do not wait for Workstream A's merge before investigating Workstream B.

No publication, release tagging, downstream adoption, live configuration migration, new policy activation or external issue creation is authorized.</pre>

## Intended outcome

Every Stavel CLI mutation route honors explicit read-only intent or refuses it before effects.

## Acceptance

- Inventory all command paths, aliases, approval interactions and final writers.
- Prove supported previews and preflights attempt no writes or provider effects. Reject unsupported combinations before prompts or effects.
- Use valid disposable positive controls and compare file, permission, journal and Git state across checkout, packed package, installed CLI and relocated skill.
- Preserve documented distinctions and ordinary execution. Obtain independent review before release.

## Source and next action

user:54bd00f3-0602-4535-9301-a9ed23837f96

Captured: 2027-01-01T05:43:10.568Z.

Review the outcome and acceptance, then select authorized execution. Capability work owns lifecycle state; capture alone does not authorize implementation or external issue creation.

<!-- stavel:task
{
  "schemaVersion": 1,
  "id": "task-prevent-mutations-under-expl-68fe5cc14fd76f1c9a15557f4462bdfb",
  "title": "Prevent mutations under explicit preview and dry-run requests",
  "originalText": "# Workstream B — Urgent preview and dry-run safety correction\n\nBegin a focused VIBE engagement for the published CLI's preview behavior.\n\nEstablish this as an independent product correction with its own work record, acceptance criteria and reviewed implementation plan.\n\nKeep it independent of the documentation integration branch where practical. Use an isolated task branch or worktree based on current main.\n\n## Independently reported behavior\n\nAn external independent reviewer exercised the actual TypeScript argument parser and command adapters with instrumented replacement writers.\n\nThe following results were observed.\n\n- hooks resume --preview forwards dryRun false.\n- hooks rollback --preview forwards dryRun false.\n- apply --preview forwards dryRun false.\n- migrate apply --preview forwards dryRun false.\n- migrate resume ignores both --preview and --dry-run.\n- migrate rollback ignores both --preview and --dry-run.\n- export-skill --preview forwards dryRun false.\n\nThe corresponding documented --dry-run operation was honored for hooks recovery, apply, migrate apply and export-skill.\n\nNo actual mutations were performed during that independent investigation.\n\nTreat these as reproduction leads. Independently verify them against source, the published distribution and disposable fixtures.\n\n## Governing behavioral requirement\n\nAn invocation that explicitly requests preview or dry-run behavior must never silently execute the requested mutation.\n\nEvery command accepting such a flag must either:\n\n1. Perform its supported read-only preview or preflight behavior.\n\n2. Reject the unsupported combination before any mutating operation is attempted, with an actionable diagnostic.\n\nPreserve distinctions between preview and dry-run where their documented semantics differ.\n\nDo not implement unnecessary simulated recovery or speculative operations merely to support a flag. Explicit early refusal is acceptable where no meaningful read-only operation exists.\n\n## Investigation scope\n\nInventory every CLI command, subcommand and supported alias capable of producing side effects.\n\nInclude:\n\n- Initialization and adoption.\n- Migration planning, application, recovery and rollback.\n- Git guard installation and recovery.\n- Skill installation, update and export.\n- Configuration editing and activation.\n- Philosophy adoption and updates.\n- Work creation, completion, migration and recovery.\n- Execution packet operations.\n- Documentation generation and composition.\n- Doctor and repair operations.\n- Tracking and external-provider operations.\n- Release decision and review operations.\n- Any other mutation-capable command discovered.\n\nIdentify where flags are:\n\n- Parsed.\n- Validated.\n- Rejected.\n- Ignored.\n- Forwarded to services.\n- Interpreted by the final mutation boundary.\n\nInclude interactions between --preview, --dry-run, --apply, approval arguments, interactive prompts, JSON output, aliases and positional command names.\n\nPreserve existing supported combinations and documented behavior.\n\n## Architecture\n\nPrefer a small, consistent correction using existing argument parsing and service boundaries.\n\nAvoid introducing a new command framework or unnecessary infrastructure.\n\nEstablish clear command-specific validation so future mutation-capable commands cannot accidentally ignore an explicitly supplied preview or dry-run request.\n\nKeep service responsibility and CLI argument interpretation distinct.\n\n## Acceptance requirements\n\nDemonstrate the correction using realistic disposable fixtures with valid inputs that would ordinarily permit mutation.\n\nTesting only a missing receipt, invalid plan or unavailable target is insufficient.\n\nFor applicable cases verify:\n\n- Zero attempted repository mutations.\n- Zero attempted Git configuration changes.\n- No guard installation or removal.\n- No journal advancement or recovery writes.\n- No unintended configuration changes.\n- No unintended skill installation or export.\n- No external issue or provider mutation.\n- No unexpected interaction or implicit consent.\n- Preservation of existing files, permissions and unrelated state.\n- Accurate human-readable and structured diagnostics.\n- Correct exit codes.\n- Correct behavior when normal execution is explicitly requested without preview flags.\n\nUse instrumented writers and behavioral filesystem comparisons together. A write followed by restoration does not constitute a successful preview.\n\nVerify source, packed npm, installed CLI and relocated skill behavior.\n\nExercise Windows and Linux where available.\n\nDo not run potentially mutating reproductions against actual working repositories, user installations, real Git configuration or live providers.\n\n## Additional product findings\n\nPreserve the other adoption findings for subsequent engagements:\n\n- Dependent configuration questions and stale follow-ups.\n- Explicit retrieval of available philosophy subjects.\n- Mixed-audience navigation.\n- Proportionate artifact coverage review.\n- Ordinary local execution readiness versus protected execution authority.\n- Release-decision acknowledgment and deferral authority.\n\nDo not expand the urgent preview correction into those unrelated mechanisms.\n\n## Release direction\n\nAssess this correction for a focused Stavel 0.5.1 patch release.\n\nDo not bundle unrelated configuration, philosophy, navigation or authority changes into the patch.\n\n## Authorization and stopping point\n\nWorkstream A is authorized through pull request preparation, automated review and CI qualification, excluding merge.\n\nWorkstream B is authorized through VIBE investigation, DESIGN and PLAN only.\n\nPresent the consolidated preview behavior inventory, confirmed defects, proposed correction, acceptance matrix and implementation plan for my approval before EXECUTE STRICT.\n\nDo not wait for Workstream A's merge before investigating Workstream B.\n\nNo publication, release tagging, downstream adoption, live configuration migration, new policy activation or external issue creation is authorized.",
  "source": "user:54bd00f3-0602-4535-9301-a9ed23837f96",
  "capturedAt": "2027-01-01T05:43:10.568Z",
  "capabilityId": "cli",
  "ownerId": "cli",
  "requestId": "preview-safety-54bd00f3",
  "outcome": "Every Stavel CLI mutation route honors explicit read-only intent or refuses it before effects.",
  "acceptance": [
    "Inventory all command paths, aliases, approval interactions and final writers.",
    "Prove supported previews and preflights attempt no writes or provider effects. Reject unsupported combinations before prompts or effects.",
    "Use valid disposable positive controls and compare file, permission, journal and Git state across checkout, packed package, installed CLI and relocated skill.",
    "Preserve documented distinctions and ordinary execution. Obtain independent review before release."
  ]
}
-->
