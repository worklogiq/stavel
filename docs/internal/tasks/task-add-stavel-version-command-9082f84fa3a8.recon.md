# Fix rejected --v version alias

<!-- mdcomposer:meta
title: "Fix rejected --v version alias: Bugfix task"
kind: recon
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-12-05
externalIssues: [{"provider":"github","id":"7","url":"https://github.com/worklogiq/stavel/issues/7","relationship":"tracks"}]
-->

## Original request

<pre>TASK need to implement version command</pre>

## Intended outcome

Users can run `stavel --v` to print the installed Stavel package version, consistently with `stavel --version` and `stavel -v`, without adopting a repository. The owner's screenshot and explicit bugfix instruction supersede the initial interpretation as a request for a new `version` subcommand.

## Acceptance

- `stavel --v` exits successfully and prints the same installed-package version as `stavel --version` and `stavel -v`.
- All three version flags work outside an adopted repository without creating or modifying files.
- CLI help and the public CLI contract document the accepted aliases; focused CLI regression coverage reproduces and fixes the `--v` refusal while preserving existing flags.

## Bug reproduction and scope correction

Source: user:2026-12-05:version-alias-bugfix, including the attached PowerShell screenshot. After `npm install --global @worklogiq/stavel@latest` reports one changed package, `stavel --v` returns `Refused: unknown command: --v`, while `stavel --version` prints `0.2.0`. The screenshot uses two hyphens before v; it does not show a failure of `-v` or `--version` in 0.2.0. The built checkout independently reproduces the `--v` refusal. Classify this existing task and GitHub issue #7 as a bugfix; adding a `version` subcommand is outside the revised task. Preserve the original capture below as historical provenance.

## Source and next action

Observed on 2026-12-05 (America/Chicago), after the user's report that `stavel --version` was failing: PowerShell resolves the global command to `C:\nvm4w\nodejs\stavel.ps1`, and npm lists that installation as @worklogiq/stavel@0.1.0. Both `stavel --version` and `stavel -v` return unknown-command refusals there. The built checkout's `node dist/stavel.cli.cjs --version` prints 0.2.0. This reproduces an older installed-version difference; it does not establish a 0.2.0 version-flag defect. The separate `stavel version` command remains unimplemented. No global installation was changed during diagnosis.

user:2026-12-05:task-version-command

Captured: 2026-12-06T00:33:31.849Z.

Review the outcome and acceptance, then select authorized execution. Capability work owns lifecycle state; capture alone does not authorize implementation or external issue creation.

<!-- stavel:task
{
  "schemaVersion": 1,
  "id": "task-add-stavel-version-command-9082f84fa3a8",
  "title": "Add stavel version command",
  "originalText": "TASK need to implement version command",
  "source": "user:2026-12-05:task-version-command",
  "capturedAt": "2026-12-06T00:33:31.849Z",
  "capabilityId": "cli",
  "ownerId": "cli",
  "requestId": "task-version-command-2026-12-05",
  "outcome": "Users can run stavel version to print the installed Stavel package version without adopting a repository.",
  "acceptance": [
    "stavel version exits successfully and prints the same installed-package version as stavel --version and stavel -v.",
    "The version command works outside an adopted repository and does not create or modify files.",
    "CLI help and the public CLI contract describe the version command; focused CLI coverage verifies it and preserves existing version flags."
  ]
}
-->
