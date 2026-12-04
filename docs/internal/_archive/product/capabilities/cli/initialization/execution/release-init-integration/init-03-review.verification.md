# Independent initialization assurance review

<!-- mdcomposer:meta
title: "Independent initialization assurance review"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

PASS for the scoped independent review of [INIT-03](./init-03.execution-slice.md). All six required checks have defining source coverage and actual supporting observations. No blocking implementation or evidence gap remains for this assurance slice. Recommend integration-owner closure; this record does not itself change packet state or qualify publication, final release-candidate acceptance or agent invocation.

## Review scope and independence

The reviewer inspected the coordinator, CLI, managed-skill, configuration, initialization, guided-session and Git-guard tests; the actual assurance helpers and retained receipts; the [owner's six-check mapping](./init-03.verification.md); the [current packed initialization trial](../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/current-packed-init.verification.md); and the immutable [integrated platform record](../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/continued-platforms.verification.md).

The reviewer did not author the init coordinator/adapter or the eleven-probe composition helper. Earlier independent findings about source identity, cross-child resource ownership and recovery were corrected before this endpoint. The reviewer authored the bounded Git-observation correction and its two freshness regressions; the integration owner separately reviewed that source change, and both full platform suites qualified it. The reviewer also authored and ran the separate native Windows sharing probe below, whose helper and receipt the assurance owner and integration owner independently inspected.

This review adds only this record. It makes no production, test, catalog, guard-setting, selected-user-home or closed-evidence changes and launches no additional full suite.

## Receipt inspection

The ten-probe run's executed helper, rather than a subsequently extended helper, binds its observations. The reviewer independently matched all nine negative/stale before-and-after snapshot pairs to their reported hashes, all eleven retained invocation stdout/stderr hashes, and the between-child compound-result hash. Snapshots cover root existence, file bytes/size/mtime, directory/root mtimes and non-traversed junction targets. The separate unavailable-framework-pin repeat's before/after snapshot hashes also match. The between-child case deliberately changes the repository and injects foreign bytes, so its assertion is verified repository completion plus zero owned skill effects, rather than a claim of no changes everywhere.

| Retained input | SHA-256 |
| --- | --- |
| Ten-probe summary, `.stavel/runtime/init03-assurance/run-oohTed/summary.json` | `71f2770753684054eec65028535192cde58d89cc28bb033fc73011b75ff2e1ed` |
| Its executed helper | `f088341031a97c27f9dd77bc3db925d86ebc45f4977b5675988b737034de2573` |
| Unavailable-pin repeat summary, `run-k5hcmG/summary.json` | `f59a851f93f26da2c27e51aa80465107f484987b139fee365ca4d427c84962f0` |
| Its executed helper | `546fa28f00d700a3c8de994dc405d94f40c075c6b5b93fc76ca1e3f2b2ea8644` |
| Actual native sharing summary, `.stavel/runtime/init03-native-sharing/run-b4zohi/summary.json` | `03ef6feaa68ed7fd60b11a6fead9a8f2878b64973c8605145297b715fe39748a` |
| Actual packed trial result, `.stavel/runtime/packed-init-prequalification-results.json` | `334ddc63dbed7c99ac13bca162f9069659ee7ac84a71b1b3e81c94e455e8bcbc` |
| Provisional packed artifact | `900aabb8a9fc85875894f8253e249ad4793cb1262bf5c4b2ea4670970ebfe7b8` |
| Held built/installed/bundled CLI | `03a1a8b2b267cbb142f1a3054217e4d901fc2d236d36842b44eff2db0372f9f8` |

The controlled composition fixtures contain the complete portable catalog/configuration/templates and deliberately small runtime payloads. They support ownership, orchestration and refusal observations. The separately inspected packed trial supplies the actual complete executable package/runtime corroboration; neither evidence layer claims an agent executed the skill.

## Six-check assessment

| Required check | Independent assessment |
| --- | --- |
| 1. Ownership, policy, paths, locks and stale inputs | PASS. The ten main probes refuse unknown/corrupt receipts, foreign and complete legacy same-name installs, competing configuration authorities, missing pins, unsupported schemas, an actual selected-home junction and post-preview user edits without losing either root. The eleventh probe refuses unavailable old framework bytes on bare repeat without reconstruction or host creation. [Coordinator tests](../../../../../../../../../src/initialization/init-orchestration.service.test.ts) additionally exercise both writers, changed source/destination/choice inputs, source/verification identity substitution, directory and guard-receipt collisions. [Configuration tests](../../../../../../../../../src/configuration/configuration.service.test.ts) preserve unsafe-reference, real junction, baseline and schema distinctions. |
| 2. Interruption and owning recovery | PASS within the explicit filesystem limits below. Coordinator tests cover repository failure, between-child stop and managed failure without replaying completed adoption. The actual foreign arrival after the repository journal becomes complete independently verifies the repository plan/readiness while the skill child refuses with zero owned effects. [Managed tests](../../../../../../../../../src/managed-skills/managed-skills.service.test.ts) cover host activation, receipt transitions, abrupt process death, durable outer-context recovery, resume/rollback and intervening edits; [guard tests](../../../../../../../../../src/git-guard/activation.service.test.ts) cover private activation interruption and exact recovery. Actual native sharing denial/recovery is recorded below, separately from injected EPERM tests. |
| 3. Saved personal policy and install separation | PASS. [CLI tests](../../../../../../../../../src/initialization/init.cli.test.ts) distinguish missing input from explicit supported omission and reuse saved choices. The actual packed trial reuses the same saved Codex/Claude user policy across two unrelated repositories, preserves the selected home's file bytes/size/mtime and directory inventory, and finds no personal home/prefix/local-consumer paths in committed repository files. Neither target acquires a package dependency. Only the explicitly selected third local consumer receives a development dependency. Offline scripts-disabled global/local installs pass, and package scripts contain no install/postinstall host mutation. |
| 4. Guard integration and control preservation | PASS. The complete platform suites retain actual selected/disabled/foreign guard, commit/push/branch and scoped-control assertions. Init checks foreign Git locks and activation ownership before effects. Managed refresh remains confined to its reviewed resources and cannot implicitly upgrade guard runtime/settings. The two freshness regressions preserve independent observations after prior preflight and after acquiring the writer lock; the measured optimization introduces no cross-boundary cache. |
| 5. Equivalent routes, headless behavior and reconstruction limits | PASS. Actual CLI and [guided tests](../../../../../../../../../src/guided/guided.service.test.ts) cover terminal/answers/JSON/explicit routes, missing-input return, declined decisions, supported omission, retained previews, project scope and partial recovery. The actual old-framework-pin bare repeat returns incomplete/exit 1 with no reconstruction or user-root creation. Packed A uses guided answers and packed B explicit name/answers with `framework_path: engineering`; both apply and repeat successfully using saved hosts. Actual global shim help and bundled/local runtime status calls also pass. |
| 6. Historical hook-init failure and integrated acceptance | PASS for the scoped local environments. The [retained timing diagnosis](../../../../skill/guided-workflows/execution/release-onboarding/onb-03-resume.verification.md) retains historical failure, actual 23-worker ETIMEDOUT reproduction, pre-fix control failures and bounded post-fix comparisons. It records duplicate Git observations removed within each call while fresh mutation-boundary checks and the original 45-second assertion remain. The four-file worker budget preserves all discovered files and internal concurrency checks. Both integrated platform suites pass with the exact skips below. The original historical mixed-suite scheduling trace is unrecoverable; no claim of a one-to-one historical trace is required or made. |

## Native Windows refusal observed directly

After a fresh owned managed update preview, an owned PowerShell process opened the existing target `SKILL.md` with .NET `FileAccess.Read` and `FileShare.Read`. This permits byte inspection and denies write/delete sharing. A scoped observer called the original `renameSync`, recording its real native `EPERM`/`rename`; it did not inject an error. Apply retained a recoverable owning journal, preserving the locked file's original bytes and mtime. Releasing only that owned handle/process exited 0. The exact checked-journal wrapper matched the original update; resume completed, inspection reported ready and every receipt-owned hash matched.

The executed helper hashes to `e47f453140ecfe88f588b601761d7e94582deed37454b6625ce2db060e0f9d11`; the saved locker script hashes to `dd07cffb7fc3f4c0ff0d99df8b7cf7e667d96a8b8a90e863bf46dbe005794630`. The API bundle is `51274dcad10732d6b388be4e06b2465fb1ae0f9c81225c4928b73c18debdabbc`, and the held CLI identity matches the table above. No ACL, lock bypass or real skill-home replacement was used.

This proves the tested sharing-denial/update recovery class. Controlled injected-EPERM tests remain a separate mechanism check. It does not prove every native handle, antivirus, network filesystem or agent sandbox behavior.

## Packed and integrated corroboration

The independently owned 412-file provisional package installed into isolated global and intentional local prefixes. The actual generated global shim returned help successfully. First two-host initialization took 152.283 seconds, mapped second initialization 23.618 seconds, and saved-policy repeats 20.990/20.835 seconds. The full selected home's initial and final snapshots both hash to `254834b75573b54a9e79af6462392d941f66fe19a515f1b444ee4697ae3ce4b5`. These positive snapshots establish file size/hash/mtime and directory inventory; they do not assert unchanged directory/root mtimes. Missing-skill preview and same-version stale diagnosis preserve reviewed roots. The stale diagnosis exits 1 instead of silently updating. The owner retains the initial harness-only dependency-path assertion failure and the complete fresh rerun; no product assertion was weakened.

The immutable platform record binds source fingerprint `f9251fce6267d95254dca581936d2eed43fe7488093bb04843adb8df2d43b797` and the 448-file inventory. Native Windows Node 20.19.6 completed 480 tests: 479 pass, zero fail, one permission-dependent skip, in 431373.3569 ms. Native Ubuntu/WSL Node 24.11.0 completed 480 tests: 478 pass, zero fail, two skips, in 105032.883894 ms. Both structural checks passed; all 448 frozen inputs remained unchanged after Linux verification. The actual guard-init case completed in 34309.5963 ms on Windows and 4332.548268 ms on Linux under its unchanged 45000 ms bound.

Windows skips the unreadable-package-input case where native permission refusal cannot be enforced. Linux skips the Windows branch-case alias and unsupported reftable case on Git 2.34.1. Those are explicit limits, not passing observations. Remote CI cells, final candidate qualification, registry publication, automatic host discovery and native agent invocation remain outside this review. The native Codex sandbox refusal and unproven Claude invocation retain their separate owning acceptance boundaries.

The evidence supports integration-owner closure of INIT-03's assurance scope. Later changes to the qualified source or artifact require proportionate new verification.
