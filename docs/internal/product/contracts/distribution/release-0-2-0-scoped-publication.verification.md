# Worklogiq Stavel 0.2.0 publication

<!-- mdcomposer:meta
title: Worklogiq Stavel 0.2.0 publication
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-05
-->

Source: user:2026-12-05:publish-scoped-stavel-0.2.0. The owner explicitly instructed publication of the restored scoped package and commitment of all intended branch work. The [scoped-name decision](scoped-package-name.decision.md) selects @worklogiq/stavel and cancels the unscoped migration/deprecation plan. Existing release version 0.2.0, public npm registry and latest channel remain selected. The earlier rejected unscoped attempt and its contrary evidence remain unchanged history; no fallback or hidden name change was used here.

## Committed source and exact published bytes

[PR #5](https://github.com/worklogiq/stavel/pull/5) merged source 2f2ecaadb1b26ca3fb143dfd23be6a3384665047 through f135b643c7c7122e34c44091395c078f0b04e90c. All intended source was committed before freezing the candidate. Initial Git status showed no uncommitted tracked files or untracked source; only ignored .cache, .generated, .stavel, dist and node_modules directories existed. Those contain generated/local runtime data and dependencies, not omitted source delivery. Publication reporting postdates the frozen candidate and must be committed separately without silently repacking it.

- Package: @worklogiq/stavel@0.2.0; public registry https://registry.npmjs.org/; latest = 0.2.0.
- Archive: .stavel/runtime/release-0.2.0/scoped-final/worklogiq-stavel-0.2.0.tgz.
- Source commit: 2f2ecaadb1b26ca3fb143dfd23be6a3384665047.
- SHA-256: ddc0c80a6e87267446b8a20eb97ca189810e2b391123d731b61b3794f3cfcce9.
- SHA-1: 65f8d3f9c843ec3a671811f9f17d4a1b2f4500ee.
- Integrity: sha512-11XEDQROnvZL4irl0Ncg2LXidaB1e5g4MdPI5GXacFkUwiQgt3VFZHGIzEF+LyWmrKRZBBsAFGLrv6huyzagRw==.
- 677 files; 9819042 packed bytes; 52892274 unpacked bytes.

The clean exact-commit clone completed offline npm ci, build, check and ignore-scripts pack with Node v24.23.0 and npm 10.8.2. Runtime code and metadata match the restored scoped source, whose immediately preceding local suite passed 541 tests, zero failed and one platform permission case skipped (542 total). Only final public preparation wording changed before this candidate; the fresh exact-head hosted suite below qualifies the committed source. The archive audit verified all 465 non-dist payloads against Git blobs, all 677 safe regular entries, and all 212 built runtime/type/notice payloads byte-identical to the previously independently reviewed scoped artifact. No forbidden local/test/vendor members, unsafe or duplicate paths were found. Package, VERSION and catalog agree on 0.2.0.

## Actual pre-publication qualification

All 43 isolated installed local-tar commands met expected outcomes, including global/local installation, two-repository first/repeat setup with byte/mtime preservation, selected Codex/Claude skill filesystem setup/inspection, human/JSON help/status, config, inspect/questions/check/doctor, edited-update refusal, preserving removal/ensure, missing-plan refusal, complete export/relocation and ESM/CommonJS entrypoints. Public source and portable links/headings passed: 11 public source docs, 102 exported Markdown files and 121 portable files. The final scoped tar passed credential-free publish dry-run with 677 files and unchanged digest.

Fresh [CI run 47582762684](https://github.com/worklogiq/stavel/actions/runs/47582762684) qualified exact source 2f2ecaadb1b26ca3fb143dfd23be6a3384665047. All selected Windows/Linux Node 20/22/24/26 cells passed install/test/check/pack/export; the selected Linux artifact upload passed. Actual tests / passes / failures / skips:

| Cell | Actual toolchain | Result |
| --- | --- | --- |
| ubuntu-latest, 26 | node: v26.13.1; npm: 11.20.0 | 542 / 541 / 0 / 1 |
| ubuntu-latest, 20 | node: v20.20.2; npm: 10.8.2 | 542 / 541 / 0 / 1 |
| windows-latest, 22 | node: v22.23.5; npm: 10.9.9 | 542 / 541 / 0 / 1 |
| ubuntu-latest, 24 | node: v24.22.3; npm: 11.19.1 | 542 / 541 / 0 / 1 |
| ubuntu-latest, 22 | node: v22.23.5; npm: 10.9.9 | 542 / 541 / 0 / 1 |
| windows-latest, 24 | node: v24.22.3; npm: 11.19.1 | 542 / 541 / 0 / 1 |
| windows-latest, 20 | node: v20.20.2; npm: 10.8.2 | 542 / 541 / 0 / 1 |
| windows-latest, 26 | node: v26.14.0; npm: 11.21.3 | 542 / 541 / 0 / 1 |

The initial Windows Node 20 and Node 26 failures and subsequent unchanged failed-job reruns are explicitly retained in the CI receipt and raw logs. Six initially successful cells are retained alongside the selected rerun results. Node 20 logged 30s manual-repeat and 45s first-hook-init ETIMEDOUT failures; its 15s preview also returned null. Node 26 first hook init succeeded in 37691ms and its following repeat returned null against 30s, consistent with timeout. The exact full hook case passed locally on Node26.14.0 in 43.35s with unchanged bounds; the recent full local Node20 suite also passed. Selected passing rerun results do not assert an underlying scheduling/performance fix. Linux skips the Windows protected-branch case-alias test; Windows skips the unreadable-package permission case. The existing 40 local test/tooling lint allowances remain unchanged. Earlier related-source timing failures and the unscoped rejection remain in their original records. No timeout, required assertion, guard or selected baseline was weakened. The owner's accepted native Claude/Mermaid closure remains explicit; these filesystem/runtime checks do not claim a newly observed native agent session.

## Publication and registry verification

npm authentication initially returned E401. The owner refreshed login; actual whoami and package-access checks confirmed dakota-menulogiq with read-write permission for @worklogiq/stavel. The incomplete temporary npm copy could not load its access command; a complete official npm 11.21.3 client was installed in an isolated tool prefix with lifecycle scripts disabled. Build/test dependencies and frozen package bytes were unchanged.

Manual npm 11.21.3 on Node v24.23.0 published the exact tar with ignore-scripts, access public, tag latest and the explicit public registry. The command completed with exit 0 at 2026-12-05T23:59:46.864Z. Independent registry metadata then reported name/version/latest correctly; dist SHA-1 and SHA-512 integrity matched the descriptor. A direct registry download is byte-for-byte identical to the qualified archive, including SHA-256 ddc0c80a6e87267446b8a20eb97ca189810e2b391123d731b61b3794f3cfcce9.

The publisher required a separate browser security-key verification after login; the owner completed it. The client then received HTTP 202 and returned exit 0 while fresh public registry checks still showed latest 0.1.0 and returned 404 for 0.2.0. That intermediate state was treated as unconfirmed, and the upload was not retried. The registry later recorded publication at 2026-12-06T00:04:56.800Z; the package page and public API then showed 0.2.0. Final acceptance relies on those later public observations and exact downloaded bytes, not the earlier command exit alone.

Separate fresh global/local caches performed actual explicit-version installs of @worklogiq/stavel@0.2.0 from the public registry. All 43 runtime/scenario commands passed again. These are registry-install results, distinct from offline local-tar checks. Before/after registry inspection confirmed existing version tarball identities and deprecation states unchanged. No unpublish, deprecation, package-name migration, ownership/access change or Git release/tag was performed.

## Receipt identity

- .stavel/runtime/release-0.2.0/scoped-final/candidate.json; SHA-256 896670aac6aa7bf417e85577a9ef455ebed46217ba1ff342c49de93e9942c800.
- .stavel/runtime/release-0.2.0/scoped-final/qualification.json; SHA-256 5043e24f58151278cfd08bc603ebe8892698d95d1719b0f3678912a225892b33.
- .stavel/runtime/release-0.2.0/scoped-final/archive-audit.json; SHA-256 2227a80ebbeb95a925a68d42c4bef470a6d70df3de7a5d1dd08adf3184ff1a19.
- .stavel/runtime/release-0.2.0/scoped-final/public-doc-review.json; SHA-256 91a212425c05fe31837f6d886d58772c36224771774f1df9d815f98873b9b8a6.
- .stavel/runtime/release-0.2.0/scoped-final/publish-dry-run.json; SHA-256 bc0896b05ede90089a02bc1cf4f899de4a02df5393ed036e6e4f751086852a2d.
- .stavel/runtime/release-0.2.0/scoped-final/authenticated-preflight.json; SHA-256 73074b0e013a1a54b5a5169d9868b1f4f6a455aa837164d5d9c6b6d98d8053c6.
- .stavel/runtime/release-0.2.0/scoped-final/publisher-client.json; SHA-256 4159a87ab5b04fbc1f7b8803c75afcfe1b7f7ecbb3d8937cc67eb0edb90580cf.
- .stavel/runtime/release-0.2.0/scoped-final/publication-attempt.json; SHA-256 d75c95d1ba3790647196d4a68e4236b7ae4f2b424f3bf6cc81e693bef8cd702e.
- .stavel/runtime/release-0.2.0/scoped-final/submission-confirmation.json; SHA-256 5875e017cadd8c6563cd78cecad53c2c31e1f6bd39ec5646830778c3527e8381.
- .stavel/runtime/release-0.2.0/scoped-final/registry-artifact-verification.json; SHA-256 f4ad6ec45fe67dccddcd6740b1966dd68294bc05ebae9b80a23c7d49cdcf5302.
- .stavel/runtime/release-0.2.0/scoped-final/registry-qualification.json; SHA-256 446863d8a68b573043177c1f7a2069672559e605f8be535df72337d956d2c8c0.
- .stavel/runtime/release-0.2.0/scoped-final/older-version-preservation.json; SHA-256 37e5abd3850266f7216488fd0ab60de05014607fc2e022debc16be0115639293.
- .stavel/runtime/release-0.2.0/scoped-ci-logs/review.json; SHA-256 d997146535607eb1116435711b671a89b3603a62472b1bdbd42f96fca30bcdb1.
- .stavel/runtime/release-0.2.0/scoped-ci-logs/first-attempt-review.json; SHA-256 7e36679e9b6511ef78540a2d86680fe00dd7a50256027273728d543302d0ced0.
- .stavel/runtime/release-0.2.0/scoped-final/windows-node26-focused.log; SHA-256 6f0774cd3b4a4ec86b1b7bb3fbf66ee9d944103c662a92be4f764380512085c8.
