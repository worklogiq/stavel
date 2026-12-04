# Local eight-cell release matrix

<!-- mdcomposer:meta
title: "Local eight-cell release matrix"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-02
-->

PASS for the bounded local Linux/Windows, Node 20/22/24/26 matrix described here. Every cell completed all five selected CI steps successfully and preserved all 461 frozen source inputs. This immutable record describes the tested source snapshot before the subsequent final LF representation repair and Codex documentation note. It does not qualify those future bytes, a final npm candidate, a reviewed commit, hosted GitHub Actions, native agent invocation or publication.

## Exact tested source

The integration-owner freeze at 2026-12-02T22:23:56.229Z selected the uncommitted task-branch snapshot at `docs/workflow-ideas-research`, HEAD `b6abbd68b93565609c7e950bd0dfa4b549e6725d`, with its actual working-tree inputs. It is not a claimed merge. The inventory contains 461 regular files, sorted by `path.localeCompare(other.path, 'en')`, with each entry `{path,size,sha256}`.

| Identity | SHA-256 |
| --- | --- |
| Fingerprint of `JSON.stringify(sortedInventory)` | `84380e7c90cb41391a907bb55c0f68ff681821039acebed68ef67859848b1f5a` |
| Actual pretty-printed inventory file bytes | `d5d970b0fd1ce8c512b6d9a810a6b54ac06548483d4063f6d0cf8bdc19ebb120` |

The shared inventory is `.stavel/runtime/distribution-readiness/final-source-inventory.json`; its descriptor is `final-source-freeze.json`. Independently copied Linux and Windows inventories have the same file digest, fingerprint and 461 entries. The freeze descriptor retains the complete allowlist/exclusions. Copies omit `.git`, dependencies, generated output, private editor/agent state and runtime caches. Each cell begins from a fresh source copy and separate environment; dependency installation and build output are generated there. Source checks after all five steps match the entire selected inventory. This verification record was written afterward and is not one of those 461 inputs.

The tested implementation includes the approved [distribution ownership correction](release-implementation-audit.verification.md), its actual CLI/CJS/ESM regression cases, and the independently reviewed build refusal for missing/empty required legal inputs. Their focused results remain separate evidence; no test assertion, original guard timeout or required host check was weakened for this matrix.

## Actual environments and results

Linux ran natively as an unprivileged user in Ubuntu 22.04.5 under WSL2, kernel `6.6.87.2-microsoft-standard-WSL2`, x64, Git 2.34.1. Windows ran natively on Windows 11 Home, release `10.0.26300`, x64, Git 2.51.0.windows.1. These describe the observed machines, not hosted `ubuntu-latest`/`windows-latest` runners.

| Platform | Node | npm | Tests | Pass | Fail | Skip | Test-runner duration, ms |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Linux | 20.19.6 | 10.8.2 | 484 | 482 | 0 | 2 | 128170.974348 |
| Linux | 22.23.5 | 10.9.9 | 484 | 482 | 0 | 2 | 141327.929318 |
| Linux | 24.11.0 | 11.6.1 | 484 | 482 | 0 | 2 | 129290.415359 |
| Linux | 26.14.0 | 11.21.3 | 484 | 482 | 0 | 2 | 139641.069183 |
| Windows | 20.19.6 | 10.8.2 | 484 | 483 | 0 | 1 | 413437.0365 |
| Windows | 22.23.5 | 10.9.9 | 484 | 483 | 0 | 1 | 218826.3267 |
| Windows | 24.23.0 | 11.21.3 | 484 | 483 | 0 | 1 | 205869.4289 |
| Windows | 26.14.0 | 11.21.3 | 484 | 483 | 0 | 1 | 198027.1834 |

Every cell has zero cancelled/todo tests. Durations above are the actual test-runner summaries; enclosing npm/build commands have their own longer elapsed times in the receipts. Raw TAP and newer Node spec summaries were independently parsed and matched to the recorded counts. A successful process with an unknown/empty summary was not sufficient to qualify a cell.

Each Windows cell skips the unreadable-package-input case because that fixture cannot enforce native permission denial there. Each Linux cell skips the Windows-only branch-case alias and the reftable case unsupported by Git 2.34.1. Linux actually executes its unreadable-input permission check as a non-root user. A skip is not an observed pass of its defining property.

The four Linux cells ran serially before the four Windows cells. Explicit per-cell Node/npm paths and PATH selection were used without changing the user's default runtime. Homes, npm user/global configuration, caches and temporary directories were isolated. Windows additionally isolated USERPROFILE/AppData/prefix. Both groups used empty fixture Git global/system defaults without overriding repository hooksPath, bypassing guards or replacing real user skills. Inherited credentials/invocation contexts were excluded from the Windows process environment; Linux used an explicit minimal environment. Exact environment names, executable hashes and command arrays are retained.

Linux Node 26 required the reviewed Ubuntu `libatomic1` package extracted into an owned temporary directory, selected only through that cell's `LD_LIBRARY_PATH`. Package `12.3.0-1ubuntu1~22.04.3` hashes to `56573c81b5dd84817882400cfea49fe671f5e6cfdd0f88b5d3a894c08b150462`. No system package installation, maintainer script or default environment change occurred. `.stavel/runtime/distribution-readiness/libatomic-runtime-validation.json` records that prerequisite rather than claiming a stock machine needed no runtime preparation.

## Five steps and artifact observations

All eight cells actually ran these steps, each with exit 0 and no command timeout or launch failure:

1. `npm ci` (Linux additionally used `--no-audit --no-fund`, suppressing ancillary network/output rather than test checks).
2. `npm test`, including the production build and every discovered colocated/API/package test, with the selected maximum-four-file worker budget and unchanged internal concurrency cases.
3. `npm run check`, reporting zero diagnostics/notes and `ok: true`.
4. `npm pack --dry-run`, including its normal build hook and actual file listing.
5. `node dist/stavel.cli.cjs export-skill --output .generated/stavel-skill`, producing the complete standalone export.

These steps match the functional checks of the checked-in workflow; they do not substitute for executing that workflow on the eventual reviewed commit. The dry-run does not create an accepted final tarball. Offline packed installation/export and both public API formats are also exercised by the actual package tests, without claiming registry publication or host behavior.

All eight post-step CLI hashes agree, and all eight actual standalone-export manifest hashes agree:

| Output | SHA-256 |
| --- | --- |
| `dist/stavel.cli.cjs` | `e1421718bcc125d3d3e0ec8af28f025302469f3870f5e9572b970c3993f80221` |
| `.generated/stavel-skill/assets/manifest.json` | `ff381d48d2c4ab384d2e3c3ea918226d6866cfe3c74a1aaa68ff24dabeb8ee9e` |

The Windows collector additionally checked every manifest-listed payload: 113 payload files plus the manifest itself, 114 files total, with zero byte-hash mismatches and nonempty bundled notices. Its collected build/export artifact hashes agree across all four Windows cells. The Linux post-step receipt retains hashes/sizes for every emitted runtime/notice and actual export manifest. Artifact hashes establish these output bytes, not publisher identity, an actual model invocation or equivalence to a future rebuild.

## Original guard bound retained

Actual aligned-hook-init telemetry reports status 0, no signal/error and the original `timeoutMs: 45000` in every cell. No global Git cache or test timeout increase was introduced. The earlier diagnosis (archived; see historical context) remains historical evidence rather than being erased by this pass.

| Node major | Linux init elapsed, ms | Windows init elapsed, ms |
| --- | --- | --- |
| 20 | 5288.667903 | 30982.3279 |
| 22 | 5876.849424 | 17349.0369 |
| 24 | 5895.316846 | 16375.0835 |
| 26 | 5549.979472 | 16354.0011 |

The telemetry and original assertions support those actual local runs. The exact scheduling trace of the original historical mixed-suite timeout remains unrecoverable; this record does not manufacture it.

## Independently checked receipts

The reviewer rehashed all 33 copied Linux and 48 copied Windows receipts, with zero missing/different files. Every raw command log hash also matches its command receipt. Shared/copied inventory digests, raw test summaries, step exits, source checks, artifact identities and original guard bounds were cross-checked by `.stavel/runtime/distribution-readiness/audit-matrix-receipts.mjs`. Its result is `release-matrix-receipt-audit.json`, SHA-256 `65d67e892b75d5fbcbdc446c83a2c1735b26189ec02eef493fecbd66523a8303`.

| Retained receipt under `.stavel/runtime/distribution-readiness/` | SHA-256 |
| --- | --- |
| `linux-matrix-results/summary.json` | `1f5e8932524241b0072c66828350b9547149537f82347def07484d9cb7cf5a94` |
| `linux-matrix-results/copied-receipts.json` | `78c310b7f9510c5126deb18b8e85d341eb19cd7a1c639357182bfc3bfdc37a4b` |
| `linux-matrix-results/post-step-artifacts.json` | `40bdcebd60bfd53051562d5e05c200362eda733d69b1a278562ab47cb81e1e77` |
| `windows-matrix-results/windows-matrix.results.json` | `4f3966ab7531b34b3974728f67c09de53c6384c873f7b6a998b5d6d13ad8d36b` |
| `windows-matrix-results/collection-summary.json` | `42cb76bd347a5d46bc90cb71669e9bc72e299ea085d8ec4df632f40bdc63474b` |

Both copied directories retain the actual executed driver, preparation/source inventories, complete stdout/stderr or combined command logs, counts/skips and source-preservation observations. The owning agents independently reviewed source/evidence boundaries; the resolver's author did not replace independent source review with this document. The broader [implementation audit](release-implementation-audit.verification.md) records that review and the previous wrong-source reproduction.

## Immutable scope and next boundary

Keep this record and its qualified identities unchanged after handoff. The final LF repair, final Codex note, subsequent verification metadata, candidate archive and reviewed branch commit are later inputs. They require their own identity and proportionate verification; a planned final native Node 24 run and eventual GitHub Actions on the exact reviewed task-branch commit are not claimed here. This result neither closes required selected-host acceptance nor supplies publication authority. No main merge, npm publish, real-user skill replacement or hosted-CI success occurred through these local matrix runs.

## Historical context (archived)

- [earlier diagnosis](../../../../../../_archive/product/capabilities/skill/guided-workflows/execution/release-onboarding/onb-03-resume.verification.md)
