# Hook-init timing investigation

<!-- mdcomposer:meta
title: "Hook-init timing investigation"
kind: verification
state: deprecated
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

## Scope and current result

The owner authorized EXECUTE with subagents. This record covers [onb-03](./onb-03.execution-slice.md), preserving its original requirement to establish the failure mechanism and a justified correction before closure. Result so far: **PARTIAL**. Diagnostic coverage improved, but the original intermittent timeout cause is not established and no blanket timeout/concurrency change is justified.

No guard assertion, product refusal, timeout budget or production implementation was weakened. The only source change is focused diagnostic output in the existing [real hook-init CLI test](../../../../../../../../../src/cli/stavel.cli.test.ts). Parent integration owns final full-suite checks and canonical slice/work transitions.

## Historical evidence retained

The [preparation verification](../../../../../../../product/contracts/framework/first-npm-release-preparation.verification.md) records the failed full run: 401 tests, 399 passed, one failure and one Windows permission skip. The failure was the existing aligned-hook-init case; its init subprocess returned null after the configured 45-second budget, and the whole failed test lasted 45,860.6 ms. The original assertion did not retain the child error code or signal, so ETIMEDOUT is consistent with the observation but was not directly captured.

That same existing case passed in isolation; the whole case lasted 62,989.6 ms. The later PLAN full suite passed 400 tests with one skip in 178,718.0 ms, and its hook-init case lasted 37,967.2 ms. A passing rerun does not explain the prior failure.

Runtime inspected for this investigation: Windows 10.0.26300, Node v20.19.6, 24 logical CPUs and availableParallelism 24. The runner uses Node's default test-file concurrency for 26 compiled test files. Concurrent Git/Node/filesystem work is a plausible contributor, not a proven cause.

## Preserved failed fixture narrows the phase

Read-only inspection of the matching historical temporary fixture found a complete 116-operation file journal, generated framework assets and configuration, and a retained git-guard writer lock. The local Git configuration did not contain core.hooksPath. The file journal was complete before the test was terminated; the guard activation receipt/lock transition was not complete. This narrows the interrupted operation to guard activation after file delivery, not a missing adopted-file plan.

The historical fixture was not repaired, resumed, unlocked or removed. Its temporary path and summaries remain in the local investigation receipts. Its condition is evidence of interrupted progress, not proof of deadlock or a completed guard installation.

## New measured isolated trial

A transparent temporary spawnSync telemetry preload observed the unchanged compiled hook-init case, without changing arguments, outputs, timeout values or result values. It passed. The init subprocess completed in 9,903.9 ms with status 0, no error/signal and 857,672 stdout bytes. The full case retained the protected commit/push refusals, allowed task commit/push and explicit scoped-control checks.

The trial observed 337 completed subprocess calls, including 314 Git invocations across the case. The init child itself made 108 Git calls, consuming an observed aggregate 2,834.1 ms of Git child time. Each of five Git-context probes occurred 18 times in that child. This identifies repeated process work but does not establish that any safety probe can be removed or that it caused the historical timeout. Telemetry adds some measurement overhead; do not interpret it as a benchmark.

Local receipts:

- .stavel/runtime/onb03-isolated-tap.log
- .stavel/runtime/onb03-isolated-spawn.jsonl
- .stavel/runtime/onb03-isolated-summary.json
- .stavel/runtime/onb03-telemetry-groups.json
- .stavel/runtime/onb03-historical-fixture.mjs

These are ignored local experiment artifacts, not portable release assets or an independent work-status owner.

## Focused diagnostic correction

The existing test now records phase, elapsed milliseconds, the unchanged 45,000 ms budget, child status/signal, structured spawn error fields and fixture path through TAP diagnostics. The assertion includes this record plus stderr and the prior stdout tail. Future full-suite failure can distinguish timeout, signal, output-buffer, launch and ordinary nonzero exits instead of reporting only null versus zero.

All original substantive guard assertions remain in place. No retry, skipped case, concurrent-test reduction or timeout increase was added. Parent full-suite execution will supply a representative measured integration result; successful syntax or source review alone is not that evidence.

## Concurrent onboarding finding

The first rebuilt diagnostic-only focused run exited 1 after 9,225.4 ms with no spawn error/signal. Its actual error was structural: the newly edited portable public index referenced installation/workflow/configuration/troubleshooting guides and CONTRIBUTING.md unavailable in the adopting fixture. This was not the 45-second timing failure. It was reported to the parent/onboarding owner for catalog and repository/adopter-boundary reconciliation; the test was not relaxed to conceal it.

The onboarding owner corrected the source/adopter boundary by mapping a portable public index to the adopter's public index, keeping source-repository publisher guides in the source index. The rebuilt focused case then passed: one passed, 13 filtered skips, 17,979.2 ms total; init completed in 9,272.0 ms with status 0 and no error/signal. Its local log is .stavel/runtime/onb03-diagnostic-focused.log. This confirms the actual adopting fixture's guard installation and subsequent Git assertions work after that correction. The parent's integrated npm test and npm run check are still required.

## Controlled pressure comparison

The focused test was bundled independently from src/stavel.cli.test.ts into .generated/onb03/stavel.cli.test.cjs; production dist and the shared full-suite test outputs were not rebuilt by this investigation. The source catalog was held at the corrected portable-navigation state. Separate Node test-runner processes exercised copies of this exact existing case, each creating its own temporary repository and remote. Every init retained the original 45,000 ms bound and all real commit/push refusal, allowed-operation and scoped-control assertions.

| Trial | Full cases passed | Init duration | Batch duration |
| --- | --- | --- | --- |
| Corrected-source isolation, without preload | 1/1 | 9,272.0 ms | 17,979.2 ms |
| Four concurrent copies, with telemetry | 4/4 | 11,553.0–11,798.8 ms | 21,689.1 ms |
| Eight concurrent copies, with telemetry | 8/8 | 20,881.5–22,254.3 ms | 34,605.3 ms |
| Sixteen concurrent copies, with telemetry | 16/16 | 41,835.0–42,979.6 ms | 61,821.3 ms |

Each instrumented full case completed 314 Git calls. All 28 instrumented init calls returned status 0, no spawn error/signal, 858,928 stdout bytes and no stderr. There was no timeout or guard-assertion failure in these trials. Increased overlapping process work correlated with longer completion, but the original 45-second failure was not reproduced. The eight-copy run also overlapped the onboarding owner's independent adoption verification; this was observed rather than controlled away.

The parent authorized exactly one further sixteen-copy trial after the four/eight comparisons. It used a 180-second outer deadline per owned test-runner child, with Windows process-tree termination scoped to that child's live PID if the deadline was reached. No deadline or cleanup was needed. The slowest init had approximately 2,020 ms remaining under its original bound. This demonstrates narrow headroom under that workload, not an observed timeout. Per the selected stop boundary, no larger pressure trial or additional batch comparison was run.

This is a bounded pressure comparison, not a reproduction of the historical 26-file mixed full-suite workload. Telemetry adds overhead, and individual trials are not a statistical performance guarantee. The data therefore does not establish historical load as the cause or meet the selected requirement of a reproduced failure and measured correction before changing concurrency. scripts/test.tool.mjs remains unchanged.

The sixteen-copy receipt captured these SHA-256 values before spawning workers:

- dist/stavel.cli.cjs: 86d318f230b88847fd2b506e1bf0e608e642c8b5b2054f84b125c5fd3ae078ee
- .generated/onb03/stavel.cli.test.cjs: 9e92f34d048e895df318110164b690cd374ad6e3a96498095eaf5cbd90d98d7a
- .stavel/runtime/onb03-spawn-telemetry.cjs: 5b4e2faaecc2358582365f23e62a33d5d0358e9a22b341231a34551a8f2f280b

Local reproduction commands, after the independent focused bundle exists:

```powershell
node .stavel/runtime/run-onb03-focused.mjs
node .stavel/runtime/onb03-load-trial.mjs 4
node .stavel/runtime/onb03-load-trial.mjs 8
node .stavel/runtime/onb03-load-trial.mjs 16
```

The first command builds only the focused test bundle and runs the unchanged case. The pressure commands use that bundle and the transparent preload described above. Summaries are .stavel/runtime/onb03-load-4-summary.json, .stavel/runtime/onb03-load-8-summary.json and .stavel/runtime/onb03-load-16-summary.json, with per-worker TAP and JSONL spawn receipts under the same prefixes. These scratch helpers and receipts are intentionally local and ignored; this document preserves their results for review. The listed commands describe the completed trials; they are not a recommendation to continue stressing the machine.

## Remaining boundary

Keep onb-03 open until representative measured evidence establishes the original mechanism and a justified correction, or an explicitly selected acceptance amendment changes that requirement. The new diagnostics are a bounded harness improvement; they do not solve the unproven performance cause. General damaged-setup reconstruction, actual user hook configuration, installed skills and publication are outside this investigation.

## Integrated execution follow-up

Final npm test on 2026-12-01 passed: 439 total, 438 passed, zero failed, one existing Windows permission-dependent skip, 175.282 seconds. The actual guard-init case retained its 45-second bound and protected commit/push assertions. npm run check passed. The intervening one-failure run concerned a missing notices file in a synthetic configuration/export fixture; it is unrelated to this historical timeout. These new passes and the reconciled work blocker are recorded without claiming that the original failure mechanism or correction has been established. onb-03 remains PARTIAL.
