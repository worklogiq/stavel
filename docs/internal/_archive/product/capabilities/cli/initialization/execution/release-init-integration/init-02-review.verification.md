# Integrated init endpoint review

<!-- mdcomposer:meta
title: "Integrated init endpoint review"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

Result: **PASS for the INIT-02 implementation endpoint.** The integrated source has a coherent repository/selected-skill initialization path and the required preservation, preflight, no-op and partial-recovery mechanisms. The integration owner can reconcile and close [INIT-02](./init-02.execution-slice.md) against the actual checks below. This scoped review does not close INIT-03 assurance, original INIT-01 host qualification, skill-03/05, packed INIT-04 acceptance or the release.

## Review scope and attribution

The reviewer inspected the final coordinator, sibling CLI/guided integration, selected reset helpers, existing owner tests and actual Windows/Linux result receipts. This agent implemented the coordinator and independently reviewed the sibling adapter/session integration; the integration owner and separate timing/review agent independently challenged the coordinator's source identity and guard collision boundaries. Their concrete findings were corrected before these integrated runs. This is an explicit combined endpoint review, not a claim that one author supplied independent authorship review of their own entire change.

The [coordinator verification](./init-02-coordinator.verification.md) and [CLI/session verification](./init-02-cli.verification.md) retain focused checks, contrary evidence and corrected failures. [INIT-00 qualification](./init-00.verification.md) remains the actual prerequisite; no incomplete host acceptance was manufactured to unlock this endpoint.

## Defining properties reviewed

- Both guided and explicit name/answers routes now prepare the same repository augmentation and consume the same managed install child. CLI parsing/output stays in its adapter; shared readiness and checked effects stay with their owners.
- Explicit/saved host choices are resolved before repository progress can write. Missing input returns structured questions without waiting. The CLI's guided preparation is in memory; the existing lower-level API retains default session persistence.
- Sealed compound plans bind canonical roots, complete package/runtime identity, actual repository verification assets, current inputs, alignment and the selected repository-then-skills order. Package/export aliases work; mixed identities and resealed verification-root substitution refuse. Existing committed repository baseline versions remain preserved.
- Both children receive their owning dry-run preflight before any mutation. Known write/write and write/read ancestor checks include package sources, destination inventories, child journals, Git config/config.lock and guard activation receipts. Uncertain writers and a selected foreign Git lock refuse before effects.
- Source and child preconditions are checked again at application boundaries. Repository readiness/structure is verified before the skill step. Results preserve completed, failed and untouched children and their own recovery identities; interrupted counts can remain unknown rather than falsely zero.
- A verified no-op reaches actual coordinator verification before the CLI maps it to already-initialized. A no-effect broken-reference result is incomplete/exit 1 with no writes. The remaining duplicate repository verification is a performance cost, not an incorrect success shortcut; no optional optimization is needed for closure.
- Stale/modified/foreign skills do not cause an implicit update, adoption replay, legacy takeover or generic repair. Supported doctor restoration/work migration and existing guard contracts retain their independent checked owners.
- Explicit reset is sealed to the guided owner's derived filename/cache/root/hash, checked for current locks and collisions before either child, and physically cleared only after both domains verify. Partial outcomes preserve progress; cleanup failure preserves completed children and reports a separate finding. Absent reset files create no directory/lock.
- No cross-root atomicity, automatic sibling rollback, Git initialization, project dependency, host download or publication is introduced. Installed-byte readiness remains separate from agent discovery/invocation.

No unresolved basic implementation defect was found in this final review. Later assurance must return any new contrary result to the responsible owner rather than treating its repair as an acceptable deferred INIT-02 mechanism.

## Actual integrated verification inspected

The reviewer read the result JSONs and final raw log summaries and independently matched their hashes. The runs used the same 448-file allowlisted source fingerprint f9251fce6267d95254dca581936d2eed43fe7488093bb04843adb8df2d43b797; its inventory SHA-256 is 96bb241e73175dd53f5e8dff363f2a6e3d3bacf438f76008e02d8c54f8fc7d7b. The platform owner reported no changed frozen files. These are uncommitted integrated working-tree results, not a release commit or published artifact.

| Environment | Actual npm test result | Other checks and limits |
| --- | --- | --- |
| Windows, Node 20.19.6 | Process exit 0; 480 tests, 479 passed, zero failed, one skipped; 431,373.3569 ms | npm run check and git diff --check exit 0. The existing unreadable-input permission case skips on Windows. |
| Native Linux under WSL2, Ubuntu 22.04.5, non-root user, Node 24.11.0/npm 11.6.1/Git 2.34.1 | Process exit 0; 480 tests, 478 passed, zero failed, two skipped; 105,032.883894 ms | npm run check exit 0 with no diagnostics. Windows-specific case-alias test skips; installed Git lacks reftable support. Linux permission coverage executes under the non-root user. |

Both use the selected maximum-four-worker runner without changing the existing 45-second guard-init assertion or its branch/push/control checks. The native Linux guard-init diagnostic passed at 4,332.548268 ms. The [retained timeout diagnosis](../../../../skill/guided-workflows/execution/release-onboarding/onb-03-resume.verification.md) documents earlier failures, duplicate subprocess correction, controlled pressure results and the separately selected bounded runner budget. Passing current runs do not erase those failures or prove an exact reconstruction of historical machine scheduling.

Primary local receipts inspected:

| Receipt | SHA-256 or binding |
| --- | --- |
| .stavel/runtime/continued-windows-results.json and continued-execution-windows-suite.log | Raw Windows log e1959eb03928b6f5fc9f06ceb9d415a3c962800d093072b0edbb3b4a8661a463 |
| .stavel/runtime/linux-verification/summary.json and npm-test.log | Raw Linux log e6394a39b85ae735b898744de6fe5f40ad9e1eec4d39b1743f5b52d455b464b9 |
| .stavel/runtime/linux-verification/npm-check.log | 432eeb0f0bd48c43800ddf8c62b3bd45a939d55dcf3146378a47d3aab2b73a57 |
| .stavel/runtime/linux-verification/source-freeze.json and source-inventory.json | 448 files; matching inventory digest above; unchanged after verification |

The final inspected source identities are:

| Source | SHA-256 |
| --- | --- |
| src/init-orchestration.service.ts | 7b81a76d7bfcc48700dc2006404d8dfe9c987bca72b550d2799a9b0e987ee348 |
| src/init-orchestration.service.test.ts | 8bfcfc90bfcabb9eefbb8a050663430220014b5958ea1577e7ed20513a604b08 |
| src/init.cli.ts | 98662c518378eebed96b7ce62a0a3603a9c47f0f8ffdf89d853bf3ceb43ae543 |
| src/init.cli.test.ts | 7274a1ae1b890743db6fabbe020a8582d28df979be6bc8918bef69947ae120d4 |
| src/guided.service.ts | b03461fe9bc418541e33ff9f2e509e4781781cf8b785df12b39723fc82ac3927 |
| src/guided.service.test.ts | 5f727fe6651a0cdb4c1411271c140db796191b2cf18fdafae03c86117e7b6640 |

The reviewer did not launch another full suite or modify code/test/catalog bytes during the platform runs. New uncatalogued verification records are documentation after the frozen-source run and require normal link/metadata checking, not a claim that the frozen inventory included future records.

## Remaining assurance and host boundaries

INIT-03 can independently compose existing defining tests with bounded actual CLI probes for corrupted/unknown managed receipts, competing/missing/unsupported configuration pins, unsafe junctions, retained-preview edits and custom mapped roots. The packed-smoke owner separately covers two unrelated repositories sharing saved user policy, whole-home byte/mtime preservation and absence of personal paths in committed policy. These probes challenge the coherent endpoint; they do not replace missing basic mechanisms or downgrade existing checks. They must not run as canonical INIT-03 work until the integration owner closes INIT-02 and starts its dependent slice.

Actual selected-host runtime acceptance remains open. Native Codex observations include project skill/reference reads, while Windows sandbox EPERM prevented the required Node entrypoint from completing; a model-process exit 0 does not turn that tool exit 1 into runtime success. Claude Code remains unavailable. Those are explicit host gates, separate from successful filesystem orchestration and Windows/Linux suite results. Packed candidate acceptance and separately authorized npm publication remain pending.
