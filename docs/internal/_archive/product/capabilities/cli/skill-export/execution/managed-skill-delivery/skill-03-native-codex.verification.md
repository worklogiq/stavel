# Native Codex skill invocation observations

<!-- mdcomposer:meta
title: "Native Codex skill invocation observations"
kind: verification
state: deprecated
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

Result: PARTIAL host acceptance. Actual native model invocations loaded the explicitly selected project skill and bundled reference. The bundled Node command was attempted but failed before framework execution under the tested Windows permission profiles. Model-turn exit zero is not runtime acceptance.

## Actual setup and identity

The installed Codex CLI is 0.171.0-alpha.13.2. Its existing authentication status succeeded; the harness neither logged in, copied credentials nor changed account configuration. Complete skill exports from the previously qualified provisional package were placed only in newly owned temporary project directories with spaces. The source package tarball SHA-256 remains 750cbf0bd21862bafe84f24a0a04b3ec4bf97721052028352841cb0a5ef4c6c5.

Each selected export had manifest SHA-256 308043b8285955257a08201fcb8c80eb6b4d7735d688b11393c21cede7238009 and bundled CLI SHA-256 062bb9288da5d8dc628940dec080dcdf20d6eed3f62cbb7ef8a6d83f6a434fe2, matching its frozen source package. The host was asked to use that exact project SKILL.md instead of the existing same-name user copy, read the bundled EXECUTE reference and run the bundled read-only rules list. The fixture requested no adoption, project scripts, installation, Git initialization or external messages.

## Observations from actual tool transcripts

| Native host trial | Observed resource use | Bundled command result |
| --- | --- | --- |
| Read-only profile, user temporary project | Selected project SKILL.md and reference read; EXECUTE heading observed | Node exited 1 at entrypoint path resolution: EPERM while reading ancestor metadata under the user profile |
| Read-only profile, system temporary project | Absolute selected SKILL.md and reference read; relative shell paths also exposed a denied current-directory transition | Node exited 1 at ancestor metadata; absolute runtime invocation did not resolve the permission restriction |
| Workspace-write profile, user temporary project | Exact absolute project SKILL.md and reference read successfully; no same-name user substitution observed | Node exited 1 at ancestor metadata before any rule IDs were returned |

Every model turn itself exited zero and accurately reported the command failure. Integration inspected actual command-execution events, exit codes and output instead of treating those model exits or self-reports as a pass. Successful bundled rule/runtime execution attributable to this native host is still unavailable. The profile/directory observations are bounded facts, not proof of the cause of all Windows sandbox behavior or a general Codex compatibility claim.

The trials were ephemeral. The latter two used a private no-daemon process. All isolated project file hashes and mtimes remained unchanged. The latter two additionally compared every existing real user Stavel file/hash/mtime before and after and found them unchanged. No real Stavel installation was replaced, host binary downloaded, permission bypass flag used or host configuration rewritten to obtain a green result. Normal application authentication/runtime state is outside the fixture-byte claim.

## Receipts and remaining scope

The harness is .stavel/runtime/verify-codex-invocation.mjs. Original first-trial logs/result remain under .stavel/runtime/codex-native-invocation; separate outside-profile-3aJnFi and workspace-write-qf7vKI subdirectories retain the subsequent JSONL tool transcripts, stderr and identity/result records. Raw authentication output was discarded, not recorded. These are local ignored receipts, not public credentials or independent release approval.

The earlier [native discovery observations](./skill-03-host-observations.verification.md) remain separate evidence. Actual Claude Code was absent from the bounded Windows and native Ubuntu executable locations checked. Managed user-scope loading, successful selected-host runtime execution, each host's default same-name resolution and the final supported permission/version matrix remain open under skill-03/skill-05 and original INIT-01. Independent implementation and source verification continue under the reviewed scheduling amendments.
