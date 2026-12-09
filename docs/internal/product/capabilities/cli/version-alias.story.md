# Fix the rejected Stavel version alias

<!-- mdcomposer:meta
title: "Fix the rejected Stavel version alias"
kind: story
state: draft
audience: internal
owner: "Stavel CLI maintainers"
updated: 2026-12-09
externalIssues: [{"provider":"github","id":"7","url":"https://github.com/worklogiq/stavel/issues/7","relationship":"tracks"}]
-->

## Outcome and scope

Users can print the installed Stavel version with the already requested double-hyphen alias. The existing [TASK](../../../tasks/task-add-stavel-version-command-9082f84fa3a8.recon.md) records the reproduction and owns lifecycle and intent.

## Acceptance

- [ ] `--v`, `-v`, and `--version` exit successfully and print the same version outside a repository.
- [ ] The aliases create no files, and CLI help and the public CLI contract name the supported forms.
- [ ] Focused CLI coverage verifies all three paths.

## Dependencies and next action

Reproduce against the selected supported runtime and then plan the parser and help change. The version subcommand remains outside this planned task. There are no prerequisites beyond the existing CLI contract.
