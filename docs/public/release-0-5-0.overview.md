# Stavel 0.5.0 release notes

<!-- mdcomposer:meta
title: "Stavel 0.5.0 release notes"
kind: overview
state: active
audience: public
owner: repository-maintainer
updated: "2026-12-30"
-->

This pre-1.0 release changes how agents manage engineering work. Review the migration steps before replacing 0.4.0. Installing the CLI does not migrate your repository, change its pinned baseline, activate WorkLogiq policies or refresh an installed skill.

Fresh default-profile setups use `default@4`, which adds defect ownership and retires native story templates. Existing `default@3` repositories retain their pin until an explicitly reviewed migration.

## What changes

- Capture an IDEA, promote it to a TASK without losing its identity, or record a DEFECT with expected and observed behavior. Use Markdown ownership or an existing capability registry. Tracker associations and comparisons can stay local. Imports, reservations and external submissions have distinct authorization and recovery steps.
- Inspect governing philosophies, selected pack revisions and effective configuration. Use `stavel changes --view all` for the local release catalog and `stavel config status` for repository decisions. An unknown or incomplete assessment needs investigation. Neither command grants adoption approval.
- DESIGN and PLAN can reuse external requirements. VIBE still includes planning, strict execution and verification. A requested passing TASK review includes completion unless explicitly read-only. Failed review leaves work open. Explicit user direction can complete a TASK with unresolved checks. The record retains actual results. Ordinary implementation permission never supplies that direction.
- [PR review](pr-review.contract.md) assesses the full committed range separately. Ask only for `offer=true`. When REVIEW was requested and the result is missing with `offer=false`, assess it without another question. Mandatory review still requires the selected protected authority. Completion grants no permission to submit, merge or publish.

## Breaking changes and upgrade

1. Save configuration, work records, local skill edits, pending plans and recovery journals. Finish or recover interrupted operations with the matching distribution before switching. Keep the previous package available.
2. Native story generation is retired. Keep historical packet members and supplied stories. Remove requests for new native stories from automation. Reconcile any policy requiring them with its owner before planning. Regenerate obsolete authoring previews. Archive replay preserves the selected metadata authority, including a custom approval field.
3. Integrations should recompile against the installed TypeScript declarations. Check JSON consumers for new work kinds, criterion outcomes, historical associations and refusal states. Do not infer verification from a completed status. Use the [CLI contract](framework-cli.contract.md) for inputs and exit codes.
4. Use Node.js 20.19.0 or newer. Follow [installation](installation.guide.md) with the reviewed tarball or an available registry version. Verify `stavel --version`. On Windows an unsigned npm PowerShell shim can be blocked. Use the permitted CMD launcher or direct Node entry point. There is no signed standalone launcher.
5. Run `stavel doctor`, inspect `stavel config status` and compare `stavel work list` with your saved records. Review ownership and missing decisions before applying changes. Keep the canonical configuration entry point. Migrate retired lint settings explicitly. Preset activation and philosophy adoption are separate choices.
6. For managed Codex or Claude Code skills, inspect `stavel skills inspect --agent codex,claude-code`, preview `stavel update --preview` and run `stavel update` for the saved selection. Preserve local edits and restart the host to verify discovery. Manual exports and project installations have [separate scope and recovery instructions](skill-installation.guide.md).

## Interpreting upgrade checks

A successful install can still leave `doctor` reporting a failed assessment. Inspect its findings even if the process exits successfully. A missing historical story template is a warning. Preserve original sources and check the selected policy before changing anything. For a legacy `always` selection, obtain owner review before an isolated configuration amendment to `never`. When documentation impact is enabled without mappings, review the source and document owners with the project team. An installation cannot supply that decision.

For linked worktrees, check [Git compatibility](installation.guide.md#linked-git-worktrees) before upgrading.

## Recovery and limits

Keep the launcher, runtime, bundled Markdown helper and notices together. The build uses published `@worklogiq/mdcomposer@0.2.0`. Consumers need no sibling checkout. For incomplete setup retain the preview and journals, inspect each child result and follow [troubleshooting](troubleshooting.guide.md). Never retry an uncertain external submission blindly. Reinstalling an older CLI cannot undo repository writes or make new record formats readable by an older tool. Restore compatible data and tools together.
