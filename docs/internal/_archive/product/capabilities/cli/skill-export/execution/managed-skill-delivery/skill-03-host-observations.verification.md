# Managed skill host observations

<!-- mdcomposer:meta
title: "Managed skill host observations"
kind: verification
state: deprecated
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

Result: PARTIAL host acceptance. Actual installation and Codex project discovery passed; model invocation, user-scope managed discovery and Claude Code loading remain unverified. This does not close skill-03 or qualify skill-05/INIT-01.

## Actual command and host observations

The integration owner used the newly built CLI to run skills install --agent codex --scope project against an isolated directory with spaces under .stavel/runtime/codex-host. It completed 115 file operations: the complete 114-file standalone export plus the project ownership receipt. No project dependency or real user skill was changed. The bundled scripts/stavel.cli.cjs then ran skills inspect against its own project installation and reported ready, resolving the bundle itself as its matching source. Service discovery/invocation fields correctly remained unverified: that CLI command proves byte integrity, rather than agent behavior.

The installed Codex CLI reported 0.171.0-alpha.13.2. Its own app-server generate-json-schema command supplied the initialize and skills/list protocol schemas. A fresh app-server process was initialized over stdio with experimentalApi and queried using skills/list with the isolated project cwd and forceReload=true. It returned no skill errors and two enabled Stavel entries:

| Entry | Host-reported scope | Observation |
| --- | --- | --- |
| Isolated project's .agents/skills/stavel/SKILL.md | repo | Exact managed project path discovered |
| Existing real user .agents/skills/stavel/SKILL.md | user | Existing same-name installation also listed; preserved |

This is actual host discovery and duplicate-name enumeration, not proof of which entry a model invokes. No model turn or credentialed request was made. No reload of the user's active session was requested; this was a new process with forceReload.

The child process used an isolated CODEX_HOME for runtime state. On this Windows host, setting child USERPROFILE/HOME did not redirect the host's known user skills location: it still enumerated the existing real user skill. Therefore the harness cannot certify isolated managed user-scope default discovery by changing those environment variables. It performed no write or takeover at that real skill path. Initial harness attempts failed because its isolated CODEX_HOME directory was absent; creating that fixture corrected the harness, with no product change.

Claude Code was absent from PATH and the checked standard local/npm executable locations. The user was asked for another installed path or to retain host acceptance pending. No agent binary was downloaded or real host installation changed.

## Retained evidence and remaining acceptance

The local harness, extracted native schemas, full protocol response and bundled inspection output are retained under .stavel/runtime/codex-host. The durable source tests and owning service/CLI verification describe the preserving managed effects. These observations apply to the Windows host and measured provisional build only.

| Observed artifact | SHA-256 |
| --- | --- |
| Installed assets/manifest.json | fe654810098197ceb3ce3bad3835d5d8a2124d491d3e387e00fc207eeaec9358 |
| Installed scripts/stavel.cli.cjs | 249f860425659afc9e4f1f0fad637eadb6fd5f614480b2a0a607015fdf5f7624 |
| Local discovery.json protocol receipt | f0ccd09590d85d4564987c310fe6fa9539e16196305aa9a6bfa57715d49d1064 |

Remaining skill-03 acceptance includes explicit invocation by each selected host from another repository, a bundled reference read and matching runtime execution attributable to that invocation, managed user-scope loading, each host's same-name resolution, and reload/disabled/plugin/enterprise boundaries. Directly running the bundle and enumerating directories do not substitute for those observations. Claude, remote/cloud surfaces and other OS/host versions have no acceptance claim here.
