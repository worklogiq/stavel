# Verified npm candidate and remaining release acceptance

<!-- mdcomposer:meta
title: "Verified npm candidate and remaining release acceptance"
kind: verification
state: active
audience: internal
owner: repository-maintainer
updated: 2026-12-02
-->

## Result and frozen identity

The selected release implementation is delivered. The corrected exact-source candidate passes the full hosted matrix, actual packed installation/update/refusal checks and a native Codex project invocation. Final release acceptance remains open for the actual user/Claude host checks, registry identity/scope rights and publication instruction below. No npm publication, main merge or real-user skill replacement occurred.

| Input | Verified identity |
| --- | --- |
| Package/version | @worklogiq/stavel 0.1.0 |
| Source commit | bae59302cf961609d0acfcee523c8549e8e878e6 |
| Git tree | 7ecee0e8a888d517321778a0f41a5beeec477641 |
| Source inventory | 470 files; SHA-256 fingerprint 4e86aa9cb2b142dc1129b5f7b40c1af9c0033cacb0191b8e9d38d7e43486e4df |
| Retained tarball | .stavel/runtime/release-candidate2-0.1.0/worklogiq-stavel-0.1.0.tgz |
| Tarball SHA-256 | e28cffc94a6d0c334adc3bce2955d0bf370fa9d34b4072d2bf57b7f87e3357d9 |
| Archive contents | 427 files; 9,929,633 compressed bytes; 57,986,459 unpacked bytes |
| Bundled CLI SHA-256 | b2c470898e267492f1bfb04b8e6311b9ac36a0ae8368c54e3f9d06c3e6027066 |
| Standalone manifest SHA-256 | a28527d0745835ae33e4f654c678ecb67367f234eb656aa044ce24be0ac820bc |
| Standalone contents | 113 payloads plus manifest; all payload hashes verified |
| Proposed publication target | public https://registry.npmjs.org/, dist-tag latest; actual authority remains required |

This reporting record and later work-state updates are separate from the frozen source commit and tarball. Do not repack them into the candidate or describe a later reporting commit as the revision exercised by this CI run. Normal task-branch commit/push guards passed; main was untouched. The [selected release inputs](../../../../../contracts/distribution/initial-release-inputs.decision.md) retain the reviewed mdcomposer snapshot and baseline version 1.

## Implemented and exercised

Managed Codex/Claude adapters supply the complete catalog-derived skill, user scope by default, optional project scope, saved host selection, explicit content-aware refresh/removal and journal recovery. Combined init ensures selected skills and preserves healthy repeats, edits, repository pins and independent child outcomes. No npm install hook is required. Global npm use across repositories and intentionally selected project dependency installation both work.

Readable source-backed status, the sparse README, CONTRIBUTING and public setup/configuration/workflow/troubleshooting guides are delivered. The exact README diagram passed local rendering and visual review; actual GitHub rendering remains separately unobserved. Runtime source-integrity refusal, required-notice build preflight and the [bounded checkpoint correction](../../../../cli/migration/journal-checkpoint-cost.verification.md) are tested. Broader TASK/issue integration/lifecycle heuristic/website ideas were not added to this release.

The [corrected hosted run](https://github.com/worklogiq/stavel/actions/runs/46997536931) completed successfully for the exact source commit above: Windows/Linux with Node20/22/24/26, every cell 490 tests, 489 passed, zero failed and one explicit platform skip. All eight jobs passed npm ci, npm test, npm run check, npm pack --dry-run and standalone export. The original time limits and real child-exit recovery checks passed. Windows22 story apply was 137.561 seconds against 180, repeat 20.638 against 30 and guard init 27.960 against 45. Successful completion is observed evidence, not a universal latency promise.

The downloaded Ubuntu24 Actions skill artifact independently matches the exact 114-file inventory and every payload hash. Local non-root Linux Node24 also passed all five steps with 490 tests, 488 passed, zero failed and two explicit older-Git/platform skips. All 470 source files stayed unchanged. The [original failed hosted run](https://github.com/worklogiq/stavel/actions/runs/46992594401), its three failing assertions and the provisional b4a artifact remain distinct historical evidence; nothing was rerun merely to hide that result.

The fresh exact Git archive was checked against all blob identities and executable modes before its offline cached build. Full archive paths/modes, source preservation, seven runtime dependency closures, 36 declarations, 101 catalog assets and required notices were reviewed. It has no runtime npm dependencies or sibling checkout requirement. Full manifests, inventories, provenance and 17 successful build/archive commands are retained beside the tarball in candidate-receipt.json and related receipts.

Actual fresh offline/scripts-disabled global and local installs, generated Windows shims, public API, two unrelated repositories including mapped ownership, saved two-host user policy, first/repeat init and human/JSON status passed. All 27 smoke commands had their expected results: 25 zero exits and two meaningful preserving refusals. A complete b4a installation was explicitly refreshed to this same-version candidate; preview/dry-run, stale/edited refusals and removal preserving edits/additions passed. All installed bundle/receipt hashes and selected repository/shared-home file bytes and mtimes were independently checked.

One fresh native Codex project trial discovered this exact managed skill, read its actual SKILL/EXECUTE resources and invoked this exact bundled CLI using verified Node24.23.0 without a symlink flag. Three actual tool exits were zero and fifteen expected rules matched the normal control. Independent review parsed raw command events and payloads; model exit zero alone was not used as proof. This qualifies the observed project path, not default user loading, Claude or automatic duplicate-name selection.

The exact tarball's npm publish dry-run passed with --ignore-scripts, public access, latest and the explicit public registry. Its complete 427-file manifest matched the pack manifest; the tarball digest stayed unchanged. Both npm configs were isolated empty files. The authentication warning is retained: a dry-run does not establish identity, scope rights or successful publication.

## Open gates and concrete next step

| Gate | Current boundary and required action |
| --- | --- |
| Actual managed-user discovery/invocation and name selection | Real read-only inspection reports Codex legacy/unmanaged and Claude missing. The existing Codex skill has 88 files; its bytes/mtimes and policy/receipts remain preserved. Explicit approval is pending for the concrete backup/install proposal, or a suitable separate actual host environment is needed. No legacy takeover/force overwrite occurred. |
| Claude Code host qualification | Official isolated tooling version/help succeeded, but normal authentication and actual skill invocation are unqualified. A signed-in environment is needed; do not send credentials in conversation. |
| GitHub diagram observation | Local exact-source render passed. Browser UI automation was stopped by automatic approval review because it could not verify the current URL sufficiently for policy enforcement. Actual GitHub rendering remains a manual/unavailable observation. |
| npm publishing identity and first-package scope rights | The explicit public-registry whoami recheck at 2026-12-02T23:57:12Z returned ENEEDAUTH. Authenticate in the selected environment and verify actual @worklogiq first-package creation rights. Ping, public 404 and dry-run do not prove ownership. |
| Publication and registry verification | Obtain the concrete final instruction for this exact archive, 0.1.0, public registry and latest channel after acceptance. Actual publication and clean registry installation are subsequent authorized steps and cannot be marked passed beforehand. |

The reviewable user-skill proposal pointer is .stavel/runtime/candidate2-real-user-proposal.latest.json. The proposed complete legacy backup is C:/Users/steve/.stavel/skill-backups/stavel-legacy-2026-12-02T23-52-10.344Z-706324a6, outside discovery roots; it was not created. The legacy inventory SHA-256 is d4918412781e5a30d35437d6c39b554a7bcbd41325b4a0377387a026c33678af. The initial install preview safely refused before writes. Any later authorized migration must recheck current identity/timestamps and paths, retain that whole backup, then prepare/apply the managed plan rather than bypass ownership checks.

All 44 source pins across 30 unique source documents, protected byte exceptions, baseline/vendor bytes, ten completed canonical slices and original idea captures remain preserved. The 19 canonical slices remain ten complete, two in progress and seven planned because their actual host/prerequisite/publication acceptance is incomplete. No remaining gate was manufactured as complete from successful package tests. Capability status files remain the lifecycle owners.

## Codex Windows permission explanation

The [measured runtime research](../../../../cli/skill-export/codex-windows-runtime.recon.md) and [public troubleshooting](../../../../../../../public/troubleshooting.guide.md) distinguish this from registry publication. In native Codex with Node20.19.6, a trivial script and an npm-installed Stavel copy failed during main-file realpath/lstat of C:/Users/steve before Stavel loaded; normal PowerShell controls passed. The observed default C:/nvm4w/nodejs prefix is a symlink back into the user profile. Publishing does not grant additional read rights or change that physical installation path/runtime.

The tested portable Node24.23.0 runs the complete profile bundle normally; the scoped Node20 --preserve-symlinks-main invocation and a real outside-profile prefix also worked. The [Node flag documentation](https://nodejs.org/download/release/v20.19.6/docs/api/cli.html#--preserve-symlinks-main) describes main-module resolution, not a permission grant. The [Windows sandbox documentation](https://learn.chatgpt.com/docs/windows/windows-sandbox) describes filesystem permission profiles. Exact underlying ACL/backend and universal Node-version claims remain unproven; no default Node, global NODE_OPTIONS, ACL or sandbox setting was changed.

## Retained final receipts

The candidate directory contains the full immutable artifact/provenance inventory. New proof pointers are .stavel/runtime/candidate2-artifact-smoke.latest.json, candidate2-independent-acceptance.latest.json, candidate2-exact-codex-host.latest.json and candidate2-publish-dry-run.latest.json. Independent reviews are candidate2-artifact-smoke-independent-review.json (SHA-256 3aaec08028e43ec96c945df2e901244836c72dec812acdb8d82e3cfbefc11b99), candidate2-exact-codex-host-independent-review.json (898727d03fbc7dfd04af9a88bade2dea7461daa147d540de99c4fd6fc4eb53dc) and candidate2-publish-dry-run-independent-review.json (28ecfb3183a0446254eb5fa7d56746f1a4111f2cdaedffa08a967c8854b4e83f).

Hosted receipts are .stavel/runtime/hosted-release-ci-46997536931/final-review.receipt.json, review.json, artifact-review.json and all eight raw logs. Its independent-review.md SHA-256 is 1a06b74222d00fd66cf6b0435b260a731308d51279db8ae3e691ed1bce389991. Local full-suite receipts are under .stavel/runtime/distribution-readiness/checkpoint-linux-results. Recheck the frozen tarball digest before any later authorized publication; npm publish . would select different source bytes.

## Subsequent authorized publication

The owner subsequently authorized this exact 0.1.0/public/latest publication, completed npm authentication and publishing 2FA, and the [publication record](npm-publication.verification.md) now confirms registry availability and clean anonymous installations of the byte-identical artifact. The earlier open-authority statements above describe this handoff's original boundary; they are not current authentication/publication blockers. Actual user/Claude/name-selection and GitHub visual observations remain unqualified. Original source and artifact identities were not rebuilt or altered.
