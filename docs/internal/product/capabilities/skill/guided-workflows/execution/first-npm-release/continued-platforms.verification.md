# Continued integrated platform verification

<!-- mdcomposer:meta
title: "Continued integrated platform verification"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

## Scope and outcome

The owner authorized continued EXECUTE using subagents. This record completes the scoped local platform verification of the integrated source supporting the [first-release execution plan](first-npm-release.execution-plan.md). It records actual complete Windows and native Linux suites, structural checks, source identity, skips and limits. Document state complete applies to this evidence capture, not publication, a final release candidate, remote CI, agent-host acceptance or the overall initiative.

Both suites used the same 448-file source baseline and selected four-file worker budget. They ran sequentially to avoid the measured resource contention. All 480 tests were discovered on both platforms; the guard-init assertion retained its 45,000 ms subprocess limit and real commit/push/control assertions. No source or catalog correction was made during these final runs.

| Local environment | Complete suite | Test-runner duration | Repository check |
| --- | --- | --- | --- |
| Windows build 10.0.26300; Node v20.19.6; npm 10.8.2; Git 2.51.0.windows.1 | 480 total, 479 passed, zero failed, one skipped | 431,373.3569 ms | npm run check exited 0; zero diagnostics/notes |
| Native Ubuntu 22.04.5 LTS under WSL2; Linux x64; Node v24.11.0; npm 11.6.1; Git 2.34.1 | 480 total, 478 passed, zero failed, two skipped | 105,032.883894 ms | npm run check exited 0; zero diagnostics/notes |

Both suites reported zero cancelled and zero todo. The Linux npm test command, including its build, took approximately 112 seconds; the table reports the test runner's own duration. The Windows integration owner observed npm test exit 0, npm run check exit 0 and git diff --check exit 0. The Windows counts and log digest were independently cross-checked during this evidence capture.

## Exact source baseline

The integrated working tree was on docs/workflow-ideas-research at HEAD b6abbd68b93565609c7e950bd0dfa4b549e6725d plus uncommitted inputs. This is source-backed local verification, not a reviewed release commit.

- Allowlisted source files: 448.
- Source fingerprint: f9251fce6267d95254dca581936d2eed43fe7488093bb04843adb8df2d43b797.
- Per-file inventory SHA-256: 96bb241e73175dd53f5e8dff363f2a6e3d3bacf438f76008e02d8c54f8fc7d7b.
- Linux copy completed at 2026-12-02T02:52:47.779Z; its source-before/source-after and copied-file inventories matched.
- Linux verification ran from 2026-12-02T03:03:18.592Z through 2026-12-02T03:05:12.568Z, corresponding to the evening of December 1 locally.
- All 448 copied source files were rehashed after npm test and npm run check and remained byte-identical.

Selected source digests from that inventory:

| Source | SHA-256 |
| --- | --- |
| scripts/test.tool.mjs | f9f442d374865cd206cae7dc7d76ac9e0f931cf3f69662a23c1d7beedbeece45 |
| src/git-guard.service.ts | 0a5aea7fbcbe14739d9855ea1aa4cd915c58ee61c7c9f7b4839a08369c41f3a4 |
| src/git-guard.service.test.ts | eefb4f18bb9c322c49aa29c79388481dcc0d2155acbaee673c9645b6c80d61af |
| src/init-orchestration.service.ts | 7b81a76d7bfcc48700dc2006404d8dfe9c987bca72b550d2799a9b0e987ee348 |
| src/init.cli.ts | 98662c518378eebed96b7ce62a0a3603a9c47f0f8ffdf89d853bf3ceb43ae543 |
| src/stavel.cli.ts | d7119cff54c30914f30ae192019290fa35f3147ee38509919df7dea3e4e48a6b |
| src/stavel.cli.test.ts | 6c7c53db780b4c7fcf1c9995822bad83595997cfea93b27aaafd34382e5c0214 |
| config/assets.catalog.json | 1fb2940f6f46b2b460298c6573565327f5908c97f1a03051240bc05229705a12 |

The allowlist copied repository instructions, Git text/config declarations, CI definitions, config/docs/examples/skills/src/scripts/tools, .stavel-config and the required root package/TypeScript/license/readme/version files. It excluded .git, .stavel, node_modules, generated/build outputs, caches and private editor/agent state. Native Linux dependencies were installed separately and retained across source sync. The source inventory is a historical tested baseline; this new uncatalogued evidence record and subsequent metadata-only lifecycle receipts were written afterward. They do not change its tested code/catalog identity.

## Linux isolation and observed skips

The Linux process was unprivileged: uidIsNonRoot=true, so filesystem-permission refusal tests were enforceable. Native dependencies came from npm ci --ignore-scripts with a stage-local cache and empty stage-local npm user/global configuration. Package, lock and vendor snapshot hashes matched the source before the final copy. The Linux root was /tmp/stavel-linux-verification-XaiK5w; it contained no copied .git directory.

The run selected native Node through its explicit NVM bin directory, then isolated HOME, GIT_CONFIG_GLOBAL, GIT_CONFIG_SYSTEM, GIT_CONFIG_NOSYSTEM, npm_config_cache, npm_config_userconfig and npm_config_globalconfig. Registry selection and update-notifier settings were process-local. Git global/system files were empty test files, not the user's actual configuration. No core.hooksPath override, guard bypass, authentication action, user-global installation or real skill-home replacement occurred. Repository-selected hooks and command-scoped controls still ran in the real fixtures.

Actual skips were:

- Windows: unreadable package input preserves filesystem refusal when permissions are enforceable; the existing Windows permission limitation skipped this case.
- Linux: Windows existing protected branch case aliases cannot move the protected branch HEAD; platform-specific case skipped.
- Linux: reftable keeps distinct case identities even when working-tree ignoreCase is selected; Git 2.34.1 did not support reftable initialization.

The Linux unreadable-package case ran rather than inheriting the Windows skip. These observations do not establish reftable behavior on that Linux Git version or every Node/OS combination.

## Guard timing mechanism and preserved boundaries

The continued hook-init investigation (archived; see historical context) retains the historical failure, current ETIMEDOUT reproductions, pre-correction four-worker failures, call stacks, scoped duplicate-probe correction and post-correction four-case pass. Earlier failures remain evidence; passing these final suites does not erase them or recover the exact historical mixed-suite process schedule/load.

The integration owner reviewed the bounded [guard correction](../../../../../../../../src/git-guard/git-guard.service.ts) and its two new behavioral regressions. One current facts observation is used within each inspection/preflight; fresh observations remain at separate mutation/lock/final-verification boundaries. The tests prove refusal and preservation when config/foreign hooks change after preflight and when foreign integration appears immediately after acquiring the writer lock.

The later selected [test-file budget](../../../../../../../../scripts/test.tool.mjs) is Math.max(1, Math.min(4, availableParallelism() - 1)). It retains every discovered file, explicit internal concurrency scenario, assertion and timeout. Four workers were the largest validated post-correction pressure level; a post-correction 23-worker trial was not run or claimed to fail. The cap is a selected resource budget alongside the measured correction, not a claim that a cap alone solved the original defect.

The final rebuilt guard-init diagnostic was 34,309.5963 ms on Windows and 4,332.548268 ms on Linux, both status 0 with no error/signal and the unchanged 45,000 ms budget. These runs include the newly integrated init fixture's explicit isolated skill selection. Their successful actual guard assertions qualify the rebuilt integration beyond the earlier held compiled-test measurements.

## Retained receipts and boundaries

Full local receipts were copied back to the Windows workspace before releasing the owned idle WSL session. Every copied receipt matched its Linux-source SHA-256. They are ignored local evidence, not required consumer runtime assets:

- .stavel/runtime/continued-windows-results.json and continued-execution-windows-suite.log.
- .stavel/runtime/linux-verification/summary.json, verification-summary.json and verification-environment.json.
- .stavel/runtime/linux-verification/npm-test.log and npm-check.log.
- .stavel/runtime/linux-verification/source-freeze.json, source-inventory.json, dependency-stage.json, npm-ci.log, npm-ci.command.txt and copied-receipts.json.

| Log | SHA-256 |
| --- | --- |
| Windows full suite | e1959eb03928b6f5fc9f06ceb9d415a3c962800d093072b0edbb3b4a8661a463 |
| Linux full suite | e6394a39b85ae735b898744de6fe5f40ad9e1eec4d39b1743f5b52d455b464b9 |
| Linux repository check | 432eeb0f0bd48c43800ddf8c62b3bd45a939d55dcf3146378a47d3aab2b73a57 |

Node 24 used its spec reporter; summary.json parses the actual 480/478/0/2 summary while retaining the original full log and raw helper receipt. No missing TAP-format lines were interpreted as an empty or successful suite.

This record covers two local platform runs. The eight remote CI matrix cells were not run here; local Windows/Node20 and Linux/Node24 results are not remote CI proof. No live Claude Code/Codex discovery or invocation, frozen release tarball, registry installation, publishing access, publication, Git tag, commit, push, merge or deployment is established. Feature-owner review and packet/work transitions remain the integration owner's responsibility. This scoped evidence record is complete and remains immutable after handoff.

## Historical context (archived)

- [continued hook-init investigation](../../../../../../_archive/product/capabilities/skill/guided-workflows/execution/release-onboarding/onb-03-resume.verification.md)
