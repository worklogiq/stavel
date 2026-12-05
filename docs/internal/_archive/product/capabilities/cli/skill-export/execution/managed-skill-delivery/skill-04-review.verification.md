# Independent managed refresh/removal review

<!-- mdcomposer:meta
title: "Independent managed refresh/removal review"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

Verdict: PASS for the six skill-04 mechanics checks, within the explicit limits below. No concrete blocking preservation, ownership, recovery or package-retention gap was found. This reviews the endpoint; it does not change canonical state or accept real-host invocation, INIT-04 or the final release candidate.

The accepted [refresh execution-order decision](../../../../../../../product/capabilities/cli/skill-export/refresh-implementation-order.decision.md) qualifies mechanics through completed core/API and INIT-00, while retaining skill-03 host acceptance before skill-05. It also keeps actual freshness diagnosis with skills inspect/init, preserving general help and work status as separate read-only surfaces. Required checks were reviewed under that selected contract.

| Required check | Review result |
| --- | --- |
| 1. Older-to-newer refresh and repository preservation | Passed. The executed edge helper installs 1.0.0, refreshes to 1.1.0, compares installed bytes and every receipt hash against an independently rendered export, and snapshots instructions, baseline, template, work registry and Git configuration across refresh. These are controlled API fixtures, not host/version acceptance. |
| 2. Freshness, custom content and incompatible input refusal | Passed. Core/CLI coverage exercises same-version changes, additions, edited/deleted owned files, new-asset collisions, missing/invalid manifests, unavailable source and explicit downgrade. The additional edge trial directly refuses unsupported manifest schema and mismatched framework identity without destination changes. This establishes schema/runtime identity boundaries, not an unstated host-version compatibility matrix. |
| 3. Stale/concurrent/interrupted multi-host updates | Passed. Source/receipt/choice/destination changes and active writers refuse; activation and receipt fault cases retain recovery. The edge helper resumes after one host/receipt completed and checks its exact bytes and mtimes remain unchanged. Actual CLI process termination and durable journal-only recovery are separately retained. |
| 4. Preserving removal | Passed. Core/CLI cases and actual packed commands delete only unchanged owned bytes, retain modified/custom and hidden additions, report residuals and preserve unsafe/foreign paths. Actual complete-package cleanup covers both unchanged and edited/custom destinations. |
| 5. Prefix removal and retained matching runtime | Passed. Eight recorded actual commands install into a second isolated prefix, uninstall the first, run the retained standalone runtime from an unrelated repository and explicitly clean selected skills. The old runtime is absent; the replacement remains available. The exact provisional tarball hash is verified below. No real npm prefix or agent home was changed. |
| 6. Read-only diagnosis and ignored-script setup | Passed under the accepted surface responsibilities. The stale 1.2.0-source trial diagnoses selected 1.1.0 skills through skills inspect; help/status preserve skill bytes/timestamps and work source records. Actual ignored-scripts/offline installation and explicit setup/ensure/cleanup paths are retained. General help/status do not claim to read host receipts. |

## Independent receipt observations

Read-only inspection rehashed the retained provisional artifact as SHA-256 750cbf0bd21862bafe84f24a0a04b3ec4bf97721052028352841cb0a5ef4c6c5 and confirmed all eight lifecycle command exits were zero. It verified the old prefix CLI is absent, the new prefix CLI exists, the edited SKILL.md and custom note remain, unchanged bundled executables were removed, and the residual receipt neither claims the custom note nor relabels the edited bytes as unchanged ownership.

The review independently checked 140 currently retained owned-file hashes across the untouched actual project installation and both edge-fixture project skills. Each manifest/version relationship matches its receipt, and project receipts retain project-relative root/content provenance. All five protected edge-project files still match their original expected contents. Local detail is retained in .stavel/runtime/managed04-independent-review-results.json; no application or heavy trial ran for this review.

Evidence reviewed: [skill-04 qualification](./skill-04.verification.md), [core verification](./skill-02.verification.md), [CLI verification](./managed-skills-cli.verification.md), executed edge/lifecycle/read-only helpers and JSON/log receipts. The [current platform record](../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/continued-platforms.verification.md) retains the same-source full suites: Windows 480 total, 479 passed, zero failed, one skip, 431.373 seconds; native Linux 480 total, 478 passed, zero failed, two skips, 105.033 seconds, with npm check clean. These are current integrated results rather than replacing the retained earlier failures.

## Limits retained for closure

The actual cleanup artifact is an earlier frozen provisional feature snapshot, not the current init or final npm candidate. Controlled fixture runtimes are not represented as actual host invocation. Native Windows open-file sharing was not exercised; injected EPERM tests establish the failure/preservation branch and remain labeled as such. Actual Codex invocation trials are partial after EPERM and Claude Code is unavailable. Those existing host/release obligations remain incomplete; completing skill-04 must not close them or qualify publication.
