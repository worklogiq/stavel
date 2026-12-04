# Managed refresh and removal qualification

<!-- mdcomposer:meta
title: "Managed refresh and removal qualification"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

Implementation, targeted qualification and full integrated suites pass; canonical closure additionally consumes independent review. The [reviewed execution-order decision](../../../../../../../product/capabilities/cli/skill-export/refresh-implementation-order.decision.md) permits these mechanics to consume actually completed core/API qualification while actual host acceptance remains required by skill-03/skill-05. No required check was removed or marked passed merely by changing a dependency.

## Targeted defining-property checks

The prepared controlled API helper ran against a separate owned temporary fixture and passed. It installed version 1.0.0, refreshed to 1.1.0, independently rendered the expected export, and compared actual installed bytes and every ownership receipt hash with that export. Repository instructions, local template, baseline fixture, work data and Git configuration retained their exact bytes and timestamps specifically across refresh.

The same helper interrupted a two-host update after one host/receipt completed, reconstructed the exact sealed wrapper from its checked journal, resumed, and proved the completed host's file/receipt hashes and mtimes were unchanged. This tests no reapplication, rather than merely checking eventual output. Separate missing, invalid, unsupported-schema and mismatched-version standalone manifests, plus unavailable source, refused while destination snapshots stayed unchanged. Runtime fixtures are synthetic; this does not establish actual host/version compatibility.

The [core evidence](./skill-02.verification.md) and [CLI evidence](./managed-skills-cli.verification.md) separately retain same-version changed-content detection, additions, edited/missing owned files, new-asset collisions, receipts/sources/choices changed after preview, unknown/live writers, downgrade refusal/selection, interruption before/after receipt transitions, actual CLI process death, hidden residuals and case/junction/path refusal. Windows EPERM is injected; actual Windows open-file locking is not claimed.

## Actual package retention and cleanup

The integration owner ran the prepared full-package lifecycle helper after the timing measurement lane ended. It consumed only the earlier named temporary feature workspace and independently verified all computed paths remained inside that owned root before mutation. Its exact provisional tarball SHA-256 is 750cbf0bd21862bafe84f24a0a04b3ec4bf97721052028352841cb0a5ef4c6c5; no real npm prefix or agent home was changed.

Actual offline ignored-scripts npm installation into a second fresh prefix succeeded. The new prefix inspected the existing selected skills as ready. Actual npm uninstall from the original prefix removed that CLI while preserving every byte/mtime in the installed user skill and separate project fixture. The retained complete standalone runtime then inspected an unadopted repository with spaces and its own managed skills successfully, with no repository writes.

Explicit removal through the second installed runtime removed an unchanged host's owned files/receipt with no residuals. Another host had an edited owned SKILL.md and a custom note; removal preserved both, reported completed-with-residuals and retained the conflict receipt. The separate project skill remained byte/mtime-identical. The original fixture's installation proof is historical after this deliberately tested cleanup; the tarball and detailed lifecycle receipts remain retained. Its final two removals took 15.528 and 14.729 seconds, respectively.

## Read-only and setup responsibility

The selected skills inspect path diagnoses freshness/conflicts without applying an update. Existing help/status tests preserve their declared read-only responsibilities; general work status does not read host receipts and is not represented as a freshness report. The explicit setup path works with npm scripts disabled. No npm lifecycle hook automatically installs, refreshes or removes a skill, and no host binary is downloaded. Installed-byte readiness remains separate from host discovery/invocation.

A further actual CLI trial changed only the controlled source fixture to 1.2.0, then diagnosed both still-installed 1.1.0 project skills as stale. Skills inspect, general help and work status returned without changing the selected skill/receipt tree's bytes or timestamps; work status also preserved its actual registry/capability source hashes and timestamps. The held CLI SHA-256 was e62f1dcb6a480379cbeaf000de4cfa903e504bcfc40009b25daf078a5485b2f7 throughout. This distinguishes freshness diagnosis from the separately preserved help/work-status responsibilities explicitly.

## Receipts, review and integration boundary

Local helpers and receipts: .stavel/runtime/verify-managed04-fixture-edges.mjs, managed04-fixture-edge-results.json, verify-managed04-package-lifecycle.mjs and managed04-package-lifecycle-results.json. They record actual commands, outcomes, durations and owned fixture paths. Earlier focused/core/CLI and failed-cutoff evidence remains intact; this qualification does not replace final candidate acceptance.

Read-only follow-up helper/receipt: .stavel/runtime/verify-managed04-readonly.mjs and managed04-readonly-results.json.

The integrated pre-init baseline passed 438 of 439 tests with one existing Windows permission-dependent skip. The current init/guard changes still require their rebuilt complete suite and final repository checks before skill-04 closure. Actual selected-host invocation and final managed-delivery/release qualification remain incomplete, independently of these successful refresh/removal observations.

## Final integrated qualification

The subsequent [full platform verification](../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/continued-platforms.verification.md) passed against the final init/guard source: Windows 479 passed, zero failed, one skipped of 480 in 431.373 seconds; native Ubuntu/Node 24.11.0 478 passed, zero failed, two skipped of 480 in 105.033 seconds. Both npm run check results had zero diagnostics and notes. All 448 frozen Linux input files retained their exact bytes. This supersedes the pending current-suite obligation above while preserving its earlier baseline and contrary evidence.

The integration owner reviewed the actual package lifecycle/read-only receipts and source mechanisms. A separate independent review assesses all six slice checks before supported canonical closure. The selected freshness responsibility is skills inspect and init; general work status remains a source-backed read-only work summary. Current package trials remain provisional artifacts, and actual selected-host runtime acceptance remains explicitly incomplete.
