# Hook-init timing continuation

<!-- mdcomposer:meta
title: "Hook-init timing continuation"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

## Authority and result

The owner requested continued authorized execution. The integration owner assigned one bounded trial at the current reported default Node file-worker budget of 23, a four-worker comparison if the timeout reproduced, and subsequent isolation/profiling. This continues [onb-03](./onb-03.execution-slice.md) without changing [prior investigation evidence](./onb-03.verification.md), accepted guard behavior or the 45,000 ms init budget.

The timeout class is now directly reproduced: all 23 concurrent cases returned null init status, SIGTERM and spawnSync error code ETIMEDOUT after 45.04–45.66 seconds. A four-worker cap alone was not a sufficient correction: ten completed comparison cases also timed out. Profiling identified repeated read-only Git observations; the integration owner then authorized a bounded production correction preserving fresh checks at mutation boundaries. Its focused regressions, fresh isolated case and four-case comparison passed below. No runner or timeout change was made during those measurements. Subsequent local runner selection, integrated acceptance and review are recorded separately at the end; this scoped diagnosis/correction is now qualified for canonical closure.

## Controlled source identity

The trials ran locally on December 1, 2026 (UTC receipts cross into December 2), Windows 10.0.26300, Node v20.19.6, availableParallelism 24. Each copy exercised the unchanged real guard-init case, including protected commit/push refusals, allowed operations and scoped guard-control assertions when init succeeded. The focused test was independently bundled into a new .generated directory; shared production/test builds were not changed.

| Input | SHA-256 |
| --- | --- |
| dist/stavel.cli.cjs | b1f9fcc5f81461b1fef964a992e59e483900d11a0452ec3478b4c5bc039a7149 |
| dist/stavel.git-hook.cjs | 3489005ea9238f5ad2e85af18b13fff673bb9dff1d6990db9da511a847cf2682 |
| src/stavel.cli.test.ts | 00239deaf809ed04b6334a664aa527aff24e9cbf2ce065dab587ca2de3304e1a |
| config/assets.catalog.json | 1fb2940f6f46b2b460298c6573565327f5908c97f1a03051240bc05229705a12 |
| Focused compiled test | 918c16964472d4a40467d2df08f0833405d7c98dcc38420d9a8d64a76bc8e406 |
| Transparent spawn telemetry preload | 5b4e2faaecc2358582365f23e62a33d5d0358e9a22b341231a34551a8f2f280b |

Completed trial receipts confirm source/runtime/catalog bytes remained unchanged. The same existing test body and telemetry mechanism were used across comparisons. Telemetry returns original subprocess results and preserves arguments, outputs, assertions and timeouts; its measurement overhead remains a limitation.

## Observed outcomes and phases

| Trial | Actual outcome | Init timing/phase |
| --- | --- | --- |
| 23 concurrent copies, 23 requested | 23 actual timeout failures, no outer deadline cleanup | 45,043.8–45,655.7 ms; no file journal, writer lock or configured hooks in all 23 fixtures |
| At most four concurrent copies, 23 requested | 11 cases completed: ten actual timeout failures and one full pass; four in-flight cases terminated by parent-directed cleanup; eight never launched | Completed failures 45,016.4–45,065.5 ms; successful init 44,697.9 ms |
| One fresh isolated copy after owned load stopped | One full pass | Init 28,891.9 ms; full guarded case 66,463.3 ms |

The 23-copy fixtures timed out during read-only Git probes before file application. Example Git-command medians were 1,692.7 ms and 2,142.4 ms, with a single observed call lasting 10,463.3 ms. These are observed subprocess durations, not a claim about the operating system's underlying scheduling or scanner mechanism.

All ten completed four-worker failures had complete 116-operation file journals, no remaining writer lock and configured core.hooksPath. Their last observed calls were late verification Git probes. One example completed 103 Git calls during init, consuming 30,501.5 ms in aggregate with a 311.1 ms median. This is closer to the historical late-stage failure boundary but is not the identical historical state: the original retained fixture had not completed hook activation.

The isolated init completed 108 Git calls: 17,205.5 ms aggregate, 156.4 ms median, 200.6 ms maximum. Its full test completed 314 Git calls across init and the actual subsequent commit/push/control behavior. These counts distinguish init cost from whole-case cost.

The comparison initially queued all 23 cases. Once repeated four-worker failures disproved the proposed cap as a sufficient correction, the integration owner stopped further work. The already-loaded scratch harness lacked an external queue-stop check, so the parent directed termination of its verified controller PID and descendant tree. Completed receipts were retained; four interrupted in-flight cases are not counted as test failures. Some descendants exited during taskkill, and two subsequent process checks found none of the recorded owned PIDs remaining. Future use of the scratch harness now supports a stop-launches file; no production runner or process-debugger change was made.

## Read-only call-stack sample

After the isolated case completed, a separate read-only probe invoked inspectGitGuards, preflightGitGuardActivation and verifyGitGuardActivation against one completed local fixture. It reported ready/true and byte-identical .git/config. Its 36 recorded Git calls identified these routes:

- A direct inspectGitGuards call invoked gitFacts twice: ten probes, plus local-setting, command-allowance and hooks-origin queries.
- preflightGitGuardActivation invoked gitFacts directly once and then invoked inspectGitGuards, which invoked gitFacts twice again: fifteen probes, plus the three control/origin queries.
- Explicit verification invoked gitFacts once: five probes.

The isolated full init repeated each of the five gitFacts commands 18 times and each of the three control/origin queries six times. [inspectGitGuards](../../../../../../../../../src/git-guard/git-guard.service.ts) refreshes gitFacts at entry and again after other inspection work; preflight also obtains facts before calling inspection. validateGitGuardActivation itself is structural and does not launch Git. No per-operation validation cause is inferred from its name.

A candidate correction is to consolidate redundant observations within one read-only inspection/preflight while retaining fresh checks at actual effect boundaries: before file application, before activation, under its writer/config locks, and final verification. This is a proposal requiring preservation review and measured implementation proof. The evidence does not justify deleting checks at those boundaries, applying a global cache, extending timeouts or claiming that a four-worker cap alone fixes the problem.

## Authorized correction and measured verification

After reviewing the reproduction and call stacks, the integration owner authorized the change in src/git-guard.service.ts and colocated tests. Each inspectGitGuards invocation now observes gitFacts once; disabled and enabled branches reuse that invocation's observation. Each preflightGitGuardActivation obtains its own fresh inspection and checks its Git state rather than launching a separate duplicate gitFacts sequence. The local configuration hash is still checked against the original/receipt bytes, after that inspection. No facts are cached across calls or effects.

Distinct preflight calls before file application, before activation, after writer-lock acquisition and during final verification remain in place. Ownership, protected policy, controls, foreign integration, unknown writer/config locks and current asset/config checks were not removed. The Git-hook runtime digest remained unchanged because the hook's executed protection path did not change.

The source change was held at these SHA-256 values:

- src/git-guard.service.ts: 0a5aea7fbcbe14739d9855ea1aa4cd915c58ee61c7c9f7b4839a08369c41f3a4
- src/git-guard.service.test.ts: eefb4f18bb9c322c49aa29c79388481dcc0d2155acbaee673c9645b6c80d61af
- Rebuilt dist/stavel.cli.cjs: e62f1dcb6a480379cbeaf000de4cfa903e504bcfc40009b25daf078a5485b2f7
- dist/stavel.git-hook.cjs: unchanged 3489005ea9238f5ad2e85af18b13fff673bb9dff1d6990db9da511a847cf2682

The coordinated npm run build passed. Seven selected real guard service cases passed, zero failed and 22 were filtered skips, in 141,054.4 ms. These include two new behavioral regressions: config or foreign-hook changes after a successful preflight must still refuse without overwriting; a foreign hook inserted exactly after writer-lock acquisition must be detected by the next fresh preflight, preserving it and releasing only the owned lock. Existing selected cases cover read-only preview, stale config/foreign locks, foreign hooks/layouts and real commit/push behavior. They assert actual refusal/preservation, not a mirrored subprocess-count expectation.

| Measured unchanged guard case | Before correction | After correction |
| --- | --- | --- |
| Isolated init | 28,891.9 ms, passed | 22,535.1 ms, passed |
| Isolated full case | 66,463.3 ms | 58,935.4 ms |
| Git calls during init | 108 | 58 |
| Aggregate isolated Git time during init | 17,205.5 ms | 10,013.8 ms |
| Each five-command gitFacts sequence | 18 repetitions | Eight repetitions |
| Each local/control/origin query | Six repetitions | Six repetitions |
| Git calls across the full case | 314 | 244 |
| Four simultaneous cases | First four all timed out at 45,031.3–45,065.5 ms | All four passed; init 33,929.3–37,895.8 ms |

The after-correction four-case batch completed in 104,074.2 ms. Every init retained its original 45,000 ms limit and every successful case exercised the original commit/push/control assertions. Runtime, hook runtime, catalog, telemetry and compiled test hashes remained unchanged during measurements. No other owned test/profiling workload overlapped either after-correction measurement. The comparison supports this bounded reduction of repeated subprocess cost; it is not a statistical latency guarantee.

During the four-case batch, another authorized implementation owner edited src/stavel.cli.test.ts to prepare isolated managed-skill choices for upcoming init integration. The already compiled measured test remained at 918c16964472d4a40467d2df08f0833405d7c98dcc38420d9a8d64a76bc8e406 and was unaffected. Therefore these results cover the existing repository guard-init behavior plus this correction, not the newly edited init fixture or upcoming init orchestration. The final rebuilt integrated suite must verify that combination. No further 23-case pressure run was performed or implied.

## Receipts and next action

Ignored local evidence is under .stavel/runtime:

- resume-onb03-20261201-workers-23: metadata, exact per-case TAP/JSONL results, summary and failure-stages.json.
- resume-onb03-20261201-workers-4-control: completed per-case results, failure-stages.json, parent-directed-stop.json and cleanup-verification.json. No final summary is claimed for the intentionally stopped controller.
- resume-onb03-20261201-isolated-current: fresh isolated metadata, results, telemetry and summary.
- resume-onb03-20261201-callstacks: read-only bundle, observed Git call stacks and result.
- resume-onb03-profile.json: completed/terminated/not-launched classification and command-frequency/timing aggregation.
- resume-onb03-20261201-focused-fix: seven selected service cases and result/TAP receipts.
- resume-onb03-20261201-isolated-after-fix and resume-onb03-20261201-workers-4-after-fix: measured correction, fixed compiled-test/runtime identities and all actual guard assertions.

The controlled workload repeats the same process-intensive case in separate Node test runners. It does not recreate the historical mixed full suite and includes more test-runner supervisor processes than one Node runner with 23 files. The historical process schedule and surrounding machine load were not retained and are not recoverable as an exact trace. The directly measured facts establish a current timeout defect class, substantial repeated subprocess cost and a counterfactual correction with the same compiled guard case under the four-case comparison. Attribution of that exact historical failure to the same mechanism remains an inference. No blanket concurrency or timeout change is justified by this result alone.

Next: independently review this bounded correction and run the rebuilt integrated npm test and npm run check, including the new init fixture/source. The integration owner controls final checks and packet/work transitions. The controlled failure phases and historical attribution limits above remain explicit even if those integration checks pass.

## Subsequently selected local test-file worker budget

After the measurements above, the integration owner selected a local test-runner resource budget of Math.max(1, Math.min(4, availableParallelism() - 1)) in scripts/test.tool.mjs. The earlier no-runner-change statements describe the preceding diagnosis and measured service correction. This later explicit selection adds at most four simultaneous test files, leaves a processor available when possible, and always permits at least one worker.

The selection uses the directly observed 23-worker timeout class, the fact that a four-worker cap alone did not fix the pre-correction case, and the post-correction four-case pass at 33.9–37.9 seconds. Four is the largest concurrency validated after the correction. New init fixtures also materialize complete skill bundles and journals; automatically selecting 23 overlapping test files on this machine would exceed that validated budget. No post-correction 23-worker failure was observed or claimed because that trial was not run.

All discovered test files remain in the runner's output list; the explicit concurrency/race scenarios inside their owning tests remain intact. The 45-second guard-init bound, assertions, selected files and skip behavior are unchanged. This is a bounded isolation/resource choice following the duplicate-probe correction, not evidence that a worker cap alone corrected the earlier failure. CONTRIBUTING.md documents the local test behavior. No framework adopter default, production worker pool, host home or dependency installation was changed.

The final Windows/Linux npm test runs must use this same runner, report all actual discovered test counts/failures/skips and verify the newly integrated init fixture. Source inspection and the syntax check alone do not qualify that full-suite result. The integration owner reviews this small runner diff before those full-suite runs.

## Final integration and review

The integration owner reviewed the service diff and both new preservation tests. The correction consolidates observations only inside one inspection/preflight invocation; it retains separate current inspections before file application, activation, under the writer lock and during final verification. It adds no cross-call cache and leaves the hook runtime/protected branch behavior unchanged. The runner diff changes only simultaneous file workers; it retains the discovered file list, internal concurrency scenarios, assertions and original 45-second guard-init bound.

The [final platform verification](../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/continued-platforms.verification.md) ran the rebuilt source with the current init fixtures. Windows Node 20.19.6 passed 479 of 480 tests, zero failed, one permission-dependent skip, in 431.373 seconds. Native Ubuntu 22.04.5/Node 24.11.0/Git 2.34.1 passed 478 of 480, zero failed, two explicit platform/Git-version skips, in 105.033 seconds. Both npm run check results contained zero diagnostics and notes. Linux guard-init took 4.333 seconds against the unchanged 45 seconds and exercised the actual commit/push/control assertions. All 448 frozen source files remained byte-identical across native verification.

This establishes the current reproduced failure class, measured duplicate-probe correction, justified bounded file-worker isolation and passing complete integrated acceptance. It does not recover the original mixed-suite process schedule or establish an exact historical trace; that attribution remains the stated inference. The review accepts this bounded endpoint without claiming a general latency guarantee or an unmeasured post-correction 23-worker pass. Required failure evidence, contrary passes and limits remain intact.

The supported work update removed the superseded unresolved-timing blocker from the first-npm-release initiative and records these actual results in the continuation record. Actual host acceptance, final candidate policies and publication authority remain separate open boundaries. General non-guard damaged-setup reconstruction was not added. All five onb-03 checks are supported by the retained failure receipts, measured comparisons, meaningful regression coverage, final full suites and source-backed work reconciliation.
