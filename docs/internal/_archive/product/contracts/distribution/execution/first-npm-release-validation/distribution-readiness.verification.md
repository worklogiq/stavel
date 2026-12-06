# Distribution implementation and local matrix preparation

<!-- mdcomposer:meta
title: "Distribution implementation and local matrix preparation"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-02
-->

PASS for bounded distribution review, required-notice refusal and local runtime preparation. This is an uncatalogued preparation record, not closure of [rel-02](./rel-02.execution-slice.md), acceptance of a frozen release artifact, a passing eight-cell matrix or permission to publish. The integration owner selected continued release preparation, retained package version 0.1.0 and the bundled build snapshot, and approved the concrete notice fix below. That scoped selection does not authorize registry writes, authentication changes, commits or publication.

## Actual implementation gap and correction

The [build script](../../../../../../../../scripts/build.tool.mjs) previously treated mdcomposer's bundled notices as optional. A missing upstream notice could produce a nonempty aggregate containing only TypeScript notices; downstream nonempty export validation would not detect the omitted component. The build also read TypeScript legal inputs after emitting runtime files.

The corrected script resolves, reads and rejects missing or whitespace-only mdcomposer notices, TypeScript LICENSE.txt and TypeScript ThirdPartyNoticeText.txt before creating dist or invoking output-producing builds. Existing successful notice composition is retained byte for byte. This is a mechanical input-integrity check, not a legal-content completeness judgment or an atomic build guarantee for unrelated later failures.

The new [package test](../../../../../../../../package.test.ts) executes the actual build script in twelve isolated real fixtures: each of the three inputs missing or empty, with either no output or prior binary output. Every refusal preserves dist absence or its exact directory/file inventory, bytes and mtimes. Minimal dependencies are fixture-owned; only esbuild resolves through a read-only link to the checkout's existing package. Shared node_modules, vendor bytes and real host homes are untouched. Existing package assertions remain unchanged.

The first genuine pre-fix challenge reached the later missing-source entry failure instead of refusing the absent mdcomposer notice; the old script had already reached its output phase. An initial fixture-only error creating the esbuild link before its parent directory was corrected. No product expectation was relaxed. Final focused execution passed one defining test containing all twelve conditions, with two unrelated existing tests filtered, zero failures and 848.4802 ms total. node --check also passed. A complete successful build and the final integrated suite remain integration-owner checks after all selected source/docs freeze.

| Final focused input | SHA-256 |
| --- | --- |
| scripts/build.tool.mjs | 610597fc190bea0aa5bd5249f3b903bb52d48f165b5ca3e994bc5019b67a2ea7 |
| package.test.ts | 9f629eeb75f9584207e4cd4e6938038249f6d7e821e779539a4995914042710f |
| .stavel/runtime/distribution-readiness/notice-preflight-focused.log | 2e4d27eed2519024f27c59cdbd20d7a6ff21f700d63589c9aa2d44ecf1cb4cb0 |

The independent distribution reviewer inspected this change and all twelve fixture conditions, found no actionable issue and confirmed the source stable. A separate discovered default-distribution ownership fix belongs to its source/service owner; this record does not claim that fix or its pending final integrated qualification.

## Package boundary, emitted imports and dependency provenance

The committed configuration authority is .stavel-config/stavel.config.json. [package.json](../../../../../../../../package.json) declares @worklogiq/stavel 0.1.0, public access, Node >=20.19.0, the stavel executable, ESM/CJS main and rules exports and declaration entrypoints. It declares no runtime npm dependencies and no install/postinstall hook. Its allowlist includes runtime JS/CJS/notices, declarations, config, docs, examples, skill sources and explicit root license/version/readme/contribution files. A broad docs entry requires actual final-content review; it is not authorization for all future private operational content.

The inspected existing build has seven runtime files. A TypeScript-AST scan of literal import/require calls found builtins plus an optional TypeScript source-map-support require inside try/catch. The separate dynamic require(modulePath) belongs to TypeScript's guarded module-loader hook. Neither finding is an unconditional missing build-snapshot dependency; this bounded scan is not a proof of every possible dynamic path. All relative imports in 36 emitted declarations resolve to shipped declarations; no external nonbuiltin declaration imports were found. Existing [offline packed and relocated-runtime observations](../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/current-packed-init.verification.md) corroborate executable independence, with their stated scope.

tools/vendor/worklogiq-mdcomposer-0.1.0-d5bd0b7.tgz still hashes to 6ea7d0aabaa953036b720cd350a0b4190152755f7d0ca4a6d793c321f8376415, matching [recorded source provenance](../../../../../../../../tools/vendor/README.md). Its calculated SHA-512 matches package-lock.json's exact integrity. The snapshot remains a development/build input; no archive modification or registry replacement was performed. The historical current packed tarball 900aabb8a9fc85875894f8253e249ad4793cb1262bf5c4b2ea4670970ebfe7b8 has 412 entries with no test/cache/vendor archive paths in its actual retained inventory. That earlier artifact predates this correction and later documentation; final acceptance requires a newly frozen candidate and manifest.

The emitted-import audit is .stavel/runtime/distribution-readiness/emitted-imports.json, SHA-256 8b21c54abead4f64bb72416259d9287837e246be1984f956656076eab774c1e8. It binds the inspected existing runtime bytes, rather than asserting a later build is identical.

## Read-only registry readiness

Actual requests to https://registry.npmjs.org/ on 2026-12-02 returned:

| Read-only operation | Observed result | Meaning |
| --- | --- | --- |
| npm ping | exit 0 | Registry reachable from this environment |
| npm whoami | exit 1, ENEEDAUTH | No authenticated identity established |
| npm view @worklogiq/stavel version | exit 1, E404 | No visible public result; ownership/creation rights not established |
| npm view @worklogiq/mdcomposer version | exit 1, E404 | No visible public result; upstream registry release not established |

Only operation, status, sanitized error code, timing and registry were retained. No username, raw output, configuration or credential values were inspected or retained; no login, permission change, publish or tag operation occurred. E404 does not distinguish absence from insufficient visibility. Authentication and scope creation/publish rights are external access conditions, not missing CLI implementation. The [existing runbook](./rel-01.runbook.md) already supplies explicit operator and ambiguous-publication procedures; a dedicated publish workflow is not required for that selected operator path and has not been added speculatively.

The sanitized receipt is .stavel/runtime/distribution-readiness/registry-sanitized.json, SHA-256 1d510168a13c79e042201b80ab38b5cb7a48743030b41dffdd343192d3a604a1. [Official npm trusted-publisher documentation](https://docs.npmjs.com/trusted-publishers/) and [GitHub Node matrix guidance](https://docs.github.com/en/actions/tutorials/build-and-test-code/nodejs) were consulted. Neither documentation nor a locally suitable toolchain proves configured account/OIDC authority.

## Prepared local eight-cell tooling

The [existing workflow](../../../../../../../../.github/workflows/framework-checks.cicd.yml) declares Windows/Linux x Node 20/22/24/26, runs npm ci/test/check/pack/export and has contents:read only. No workflow was triggered, edited or pushed by this preparation. Earlier Windows20/Linux24 results remain historical observations; they do not automatically qualify new source or all eight cells.

Read-only inventory found Windows NVM only has Node20.19.6/npm10.8.2; native Ubuntu22.04 WSL has Node18.20.8,20.19.6 and24.11.0. Node18 is below the declared engine floor and is not a selected cell. Noninteractive WSL PATH can find Windows npm without native node, so each job must select the exact native node and matching npm CLI and prepend that runtime's bin only within its child environment. Existing defaults were not changed.

The integration owner authorized official portable downloads for missing cells. Versions were selected from the actual fetched [Node release metadata](https://nodejs.org/dist/index.json), and every archive's SHA-256 was compared to its version's official SHASUMS256.txt before extraction. No global install, NVM switch or persistent PATH change occurred.

| Portable archive | Observed runtime/npm | Verified SHA-256 |
| --- | --- | --- |
| node-v22.23.5-win-x64.zip | 22.23.5 / 10.9.9 | 4a191082e9706866830379d577d2cc8a50c776fcd9436a8d061b063ed0d9a0e3 |
| node-v24.23.0-win-x64.zip | 24.23.0 / 11.21.3 | 7f8cb5585b380e593928948c25f94dedea987f5f5a8d51fbbf3b2a1511cc8772 |
| node-v26.14.0-win-x64.zip | 26.14.0 / 11.21.3 | 3a86e25cddbf8d669289f91130c59ba6b0d4a0f4726a5a1d85f26ea50806920c |
| node-v22.23.5-linux-x64.tar.xz | 22.23.5 / 10.9.9 | cdeb8670a0c81f51b4dc4ac61919f9b1ad917b304bf8221eb939570663d240f8 |
| node-v26.14.0-linux-x64.tar.xz | 26.14.0 / 11.21.3 with scoped library below | 9d71dc178e15eb59247e7acfc863b1ad501d0c8feffbec81ff775d43cfb0e8f1 |

Windows runtimes are under C:/Users/steve/AppData/Local/Temp/stavel-node-matrix-x9qTmF, and native Linux runtimes under /var/tmp/stavel-node-matrix-Pjmrlt. The first native /tmp extraction disappeared across WSL sessions; the persistent native temporary stage was recreated from the same verified archives and rehashed before use. The retained helper/read-only version commands expose this tooling preparation, not suite results.

Linux26 initially failed with a real missing libatomic.so.1 error. With the integration owner's explicit tooling authorization, existing official Ubuntu apt metadata selected libatomic1 12.3.0-1ubuntu1~22.04.3 from http://archive.ubuntu.com/ubuntu jammy-updates/main amd64. apt-get download fetched its 10,470-byte archive; calculated SHA-256 56573c81b5dd84817882400cfea49fe671f5e6cfdd0f88b5d3a894c08b150462 matched the cached metadata. dpkg-deb -x extracted it into the owned temporary stage without installing a package or executing maintainer scripts. No apt update, sudo or system/config change occurred. Node26 and its matching npm then both exited 0 using only per-process LD_LIBRARY_PATH=/var/tmp/stavel-node-matrix-Pjmrlt/libatomic-stage/usr/lib/x86_64-linux-gnu. This is local verification tooling, not a Stavel application dependency or a bypass of application/agent permissions.

| Retained tooling receipt | SHA-256 |
| --- | --- |
| .stavel/runtime/distribution-readiness/runtime-preparation.json | 91fea53fb54a5f7dccf94d744db41e7dee64e29158ea27f222f9a2170b7ad1a4 |
| .stavel/runtime/distribution-readiness/runtime-preparation-linux.json, including initial Linux26 limitation | f1669c4951619579aa36d4d6122bbb97b91a29b528b6663409f6f045ba0ca8f2 |
| .stavel/runtime/distribution-readiness/libatomic-runtime-validation.json, subsequent actual success | a96c219330e63e937005593ca6255435439f32f5fa602accbee899d1813b86c3 |

## Remaining acceptance boundary

No heavy suite ran in this preparation. After selected code/docs freeze, integration must serialize isolated jobs for all eight cells with the validated four-worker budget, preserve full logs/counts/skips and source identities, run checks and pack/export against those same inputs, then inspect the actual new candidate. A local native Windows/WSL matrix is useful local compatibility evidence; it is not a hosted GitHub Actions run for the reviewed release commit. That remote proof needs the separately authorized source/CI path. Real agent invocation, final candidate acceptance, npm scope authority and registry publication remain separately open. This record does not amend pinned designs or canonical packet/check states.
