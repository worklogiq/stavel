# Adversarial combined-root initialization assurance

<!-- mdcomposer:meta
title: "Adversarial combined-root initialization assurance"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

PASS for this scoped assurance: eleven controlled composition probes, the separately reviewed native Windows sharing probe and current-artifact corroboration passed. This record is actual assurance work for [INIT-03](./init-03.execution-slice.md), after the integration owner canonically completed INIT-02 and started INIT-03 through supported packet operations. No production source, tests, asset catalog or closed evidence record was changed by these probes. Canonical closure remains the integration owner's responsibility and is subject to independent final review.

## Qualified endpoint and evidence layers

The [integrated endpoint review](./init-02-review.verification.md), [coordinator verification](./init-02-coordinator.verification.md) and [CLI/session verification](./init-02-cli.verification.md) qualify the coherent implementation. [Platform verification](../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/continued-platforms.verification.md) binds the 448-file frozen source: Windows passed 479 of 480 cases with one explicit permission-dependent skip, and native Linux passed 478 of 480 with Windows-specific/reftable skips; neither had failures. Both structural checks passed. These are actual local platform results, not hosted CI, selected-host invocation or release publication.

This assurance composes previously tested owners through the actual current CLI and API. The selected source fixture contains the real complete portable catalog/config/templates and deliberately small runtime payloads. It tests plan/ownership/orchestration and refusal semantics without duplicating a large runtime in every negative fixture. Actual executable export/installation and positive mapped/shared-policy behavior belong to the separately owned current-tarball trial. A controlled runtime payload is never represented here as a real agent invocation or complete production-runtime acceptance.

## Actual controlled outcomes

The held built CLI SHA-256 was 03a1a8b2b267cbb142f1a3054217e4d901fc2d236d36842b44eff2db0372f9f8 before and after both runs. All selected repository, user, cache and outside destinations were isolated owned scratch roots; paths include spaces. No real agent home, npm prefix or global configuration was changed.

| Probe | Independent expected outcome and actual observation |
| --- | --- |
| Unknown receipt schema | Init returned exit 1/conflict. No repository creation or ownership takeover; selected user tree preserved. Passed. |
| Corrupt receipt JSON | Init returned exit 1/conflict with invalid receipt evidence. Both selected roots preserved. Passed. |
| Foreign same-name skill | Init returned exit 1/foreign without adopting the existing directory or generating repository files. Passed. |
| Complete legacy same-name export | A complete catalog export without a managed receipt remained legacy; init returned exit 1 and preserved all exported files/mtimes rather than importing it. Passed. |
| Competing committed configuration homes | Root and .stavel-config authorities conflicted; actual init refused before either child mutated. Passed. |
| Missing pinned configuration baseline | Removing the selected baseline file produced an explicit missing-pin refusal; no fallback to current package defaults and no user-home creation. Passed. |
| Unsupported configuration schema | Unknown entrypoint schema refused with the original policy and missing selected home preserved. Passed. |
| Selected-home junction | A real Windows junction from the selected .agents directory into an owned outside fixture refused. Outside marker bytes/mtimes, the link and repository absence were preserved. Passed. |
| User edit after retained preview | Adding actual user-owned AGENTS bytes after a real compound preview caused retained application to refuse stale inputs. Both roots stayed exactly as they were after the user edit. Passed. |
| Foreign arrival between children | The harness allowed the reviewed repository child to finish, then inserted a foreign skill exactly when its complete journal was durably renamed. Init reported partial: repository applied and independently verified against its child plan/readiness; skill failed with zero owned effects. Foreign bytes remained, no managed receipt appeared and completed adoption was not rolled back. Passed. |
| Unavailable old framework pin on bare repeat | A prepared repository child was applied alone; a pinned constitution was removed and its manifest hash deliberately set to unavailable old bytes. Bare init returned incomplete/exit 1 without reconstructing the repository or creating the selected missing user root. Passed. |

The main ten-probe run passed 10/10 in 32,426.1275 ms. The distinct unavailable-framework-pin probe passed 1/1 in 11,737.3741 ms. No product defect or basic mechanism repair was required.

Negative-case snapshots include each root's existence and directory mtime, each file's byte hash/size/mtime, and link targets without traversal. Exact before/after snapshots are retained, rather than only an eventual success flag. The between-child trial intentionally changes the repository and injects one foreign file, so it asserts the reviewed repository result and zero owned skill effects instead of claiming all-root no-op.

## Reproduction and retained receipts

The ignored helper .stavel/runtime/init03-assurance/trial.mjs checks that canonical INIT-02 is complete and the integration owner has started INIT-03 before creating any fixture. It never updates packet/work state. Each run retains its executed helper bytes, commands/stdout/stderr, before/after snapshots, intermediate results and summary. Re-execution is subject to the same actual authorization/dependency checks; do not bypass a closed packet to manufacture a later result.

Commands used:

~~~sh
node --check .stavel/runtime/init03-assurance/trial.mjs
node .stavel/runtime/init03-assurance/trial.mjs --run
node .stavel/runtime/init03-assurance/trial.mjs --run --case unavailable-framework-pin-repeat
~~~

The helper's complete CLI calls use explicit target/source/host/user roots, --json and --non-interactive. Subprocesses have a 120-second/32-MiB bound. The between-child case uses the real built API with a scoped filesystem observer to insert the foreign arrival at the actual repository journal-complete boundary, restoring that observer in finally. It does not modify production code or assume a model executed the skill.

| Receipt | SHA-256 |
| --- | --- |
| .stavel/runtime/init03-assurance/run-oohTed/summary.json, ten probes | 71f2770753684054eec65028535192cde58d89cc28bb033fc73011b75ff2e1ed |
| run-oohTed/executed-helper.mjs | f088341031a97c27f9dd77bc3db925d86ebc45f4977b5675988b737034de2573 |
| .stavel/runtime/init03-assurance/run-k5hcmG/summary.json, framework-pin probe | f59a851f93f26da2c27e51aa80465107f484987b139fee365ca4d427c84962f0 |
| run-k5hcmG/executed-helper.mjs, with case selection | 546fa28f00d700a3c8de994dc405d94f40c075c6b5b93fc76ca1e3f2b2ea8644 |

The preceding narrower preparation run is retained separately. The ten-probe receipt is the acceptance snapshot for complete root-presence/mtime comparisons and foreign/legacy cases; the one-case receipt records the subsequent distinct framework-pin challenge.

## Actual native Windows sharing and recovery

A separate reviewer ran one bounded native Windows test with a real PowerShell/.NET FileStream opened on the owned SKILL.md using FileAccess.Read and FileShare.Read after the reviewed update preview. Byte inspection remained possible while delete/write sharing was denied. The filesystem observer called the original native rename implementation and recorded its actual EPERM; it did not inject an exception or replace the operation with a synthetic failure.

Update stopped with an owning recoverable journal. The locked file's original bytes and mtime remained unchanged. The fixture released only its own handle/process, which exited 0. The exact managed wrapper was reconstructed from the checked journal, resume completed, inspection reported ready and every receipt-owned hash matched. The integration owner and this reviewer inspected the receipt and the original-rename observer before accepting that result.

The receipt is .stavel/runtime/init03-native-sharing/run-b4zohi/summary.json, SHA-256 03ef6feaa68ed7fd60b11a6fead9a8f2878b64973c8605145297b715fe39748a. It binds actual API bundle 51274dcad10732d6b388be4e06b2465fb1ae0f9c81225c4928b73c18debdabbc and the same held CLI above. Its helper SHA-256 is e47f453140ecfe88f588b601761d7e94582deed37454b6625ce2db060e0f9d11; the locker script SHA-256 is dd07cffb7fc3f4c0ff0d99df8b7cf7e667d96a8b8a90e863bf46dbe005794630.

This qualifies the measured FileShare.Read denial/recovery behavior; it does not establish every Windows lock/application integration. It is separate from the unresolved native Codex sandbox parent-lstat/Node EPERM. A safely handled sharing-denial trial is not proof that the agent host executed the bundled runtime successfully.

## Mapping every required INIT-03 check

| Required check | Source-backed defining coverage and actual assurance outcome |
| --- | --- |
| 1. Receipt/configuration/pin/path/schema/writer/stale adversaries | The eleven actual probes above challenge unknown/corrupt/foreign/legacy ownership, competing/missing/unsupported policy, unavailable framework pins, junctions and post-preview edits across both domains. [Coordinator tests](../../../../../../../../../src/initialization/init-orchestration.service.test.ts) additionally cover dual-root writers, all-source/destination/choice changes, package identity substitution, directory/guard receipt conflicts and current baseline preservation. [Configuration tests](../../../../../../../../../src/configuration/configuration.service.test.ts) preserve unsafe-reference, real-junction and pin/schema distinctions. Passed within the recorded Windows probe scope and both-platform defining suites. |
| 2. Repository/guard/host/receipt interruption and recovery | Coordinator cases preserve untouched/completed children at repository, between-child and managed failure boundaries; the actual foreign-arrival probe checks the second boundary against a changed destination. [Managed tests](../../../../../../../../../src/managed-skills/managed-skills.service.test.ts) cover receipt ordering, durable context, real process death, resume/rollback and intervening edits. [Guard tests](../../../../../../../../../src/git-guard/activation.service.test.ts) cover private activation interruption and exact config/assets recovery. The separately reviewed actual native FileShare.Read probe above records real rename EPERM, original locked bytes/mtime, handle release and exact-journal successful resume. Passed within those stated lock/platform limits. |
| 3. Saved personal policy, omission and CI/local-install separation | Actual CLI tests reuse saved hosts; unresolved selection stays input-required rather than a supported omission. [Current packed corroboration](../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/current-packed-init.verification.md) reused the same saved Codex/Claude policy across two unrelated repositories and all repeats, preserving every home file's bytes/mtime and directory inventory. Both target repositories have no package.json/node_modules and scans found no selected personal home, global prefix or intentional local-consumer paths in committed repository files. Offline scripts-disabled global and explicit local installs succeeded; package scripts contain no install/postinstall hook. Managed project receipts, pinned-baseline tests and retention qualification (archived; see historical context) retain the explicit setup boundary. Passed; directory/root mtimes were not part of the packed positive snapshot claim. |
| 4. Guard integration/control preservation | Real branch/commit/push, selected/disabled/foreign integration and scoped-control tests retain their original assertions in the passing platform suites. Current init also preflights foreign Git config locks and guard private receipt collisions. Managed refresh's separately reviewed effect scope and actual retention qualification (archived; see historical context) preserve instructions/templates/baselines/work/Git config; explicit guard runtime upgrade remains a separate owner operation. Passed; host invocation is not inferred. |
| 5. Equivalent routes, no-wait and bounded reconstruction | Ten actual init CLI cases cover guided/compatibility/terminal/JSON, in-memory decline, explicit project scope, source aliases, physical reset and partial recovery; coordinator/guided defining tests cover missing input, mapped owners and unsupported setup. The unavailable old framework-pin bare-repeat probe directly confirms incomplete/exit 1 with no reconstruction or host writes. Current packed corroboration applied the guided answers-file route to A and explicit name/answers route to B with framework_path engineering, then successfully repeated both through saved policy. The actual bundled runtime and intentional local runtime queried B successfully. Passed within these recorded routes. |
| 6. Historical hook-init failure and integrated acceptance | [Retained diagnosis](../../../../skill/guided-workflows/execution/release-onboarding/onb-03-resume.verification.md) preserves failed pressure/timeout evidence, measured duplicate-query correction, fresh-boundary checks and the selected bounded test worker budget. The same frozen source passed Windows 480/479/0/1 and native Linux 480/478/0/2 with structural checks; source hashes and explicit platform skips remain recorded in [platform verification](../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/continued-platforms.verification.md). Passed for these local integrated environments, not the unexecuted hosted CI/candidate matrix. |

## Current-artifact corroboration

The independent [packed initialization record](../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/current-packed-init.verification.md) retains the complete production-runtime trial, raw commands, snapshots and contrary harness evidence. The inspected result .stavel/runtime/packed-init-prequalification-results.json hashes to 334ddc63dbed7c99ac13bca162f9069659ee7ac84a71b1b3e81c94e455e8bcbc and binds tarball 900aabb8a9fc85875894f8253e249ad4793cb1262bf5c4b2ea4670970ebfe7b8 to the same held CLI above. Its actual global shim also passed --help. First two-host setup took 152.283 seconds, mapped second setup 23.618 seconds and repeats 20.990/20.835 seconds. Both targets remained independent of the third, explicitly selected local dependency consumer.

The complete selected home's final and initial snapshots are identical, SHA-256 254834b75573b54a9e79af6462392d941f66fe19a515f1b444ee4697ae3ce4b5. These positive snapshots cover file bytes/size/mtime and directory inventory; they do not establish unchanged directory/root mtimes. Missing-skill preview and same-version stale-source diagnosis preserved both reviewed roots, with the latter correctly returning exit 1 rather than silently refreshing. This is actual provisional corroboration, not canonical INIT-04 or final candidate acceptance.

## Closure recommendation and limits

All six required assurance checks have source-backed defining coverage and the actual composition observations above. No new basic implementation failure was found. Recommend integration-owner closure of INIT-03 once independent final review accepts this mapping and the retained receipts. This verification's complete state records its bounded finished work; it does not itself change packet lifecycle.

Actual selected-host invocation remains outside this assurance result: native Codex Windows trials encountered Node sandbox EPERM, and Claude Code is unavailable. Original INIT-01, skill-03/05, final INIT-04/candidate qualification and publication gates remain intact. No unexecuted remote CI or universal filesystem/host behavior is inferred.

## Historical context (archived)

- [retention qualification](../../../skill-export/execution/managed-skill-delivery/skill-04.verification.md)
- [actual retention qualification](../../../skill-export/execution/managed-skill-delivery/skill-04.verification.md)
