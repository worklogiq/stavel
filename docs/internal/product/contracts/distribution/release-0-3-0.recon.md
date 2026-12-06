# Stavel 0.3.0 release

<!-- mdcomposer:meta
title: "Stavel 0.3.0 release"
kind: recon
state: active
audience: internal
owner: repository-maintainer
updated: 2026-12-06
-->

Publication status: published and registry-verified as @worklogiq/stavel@0.3.0 with latest pointing to 0.3.0. The exact artifact comes from c7764cfde7dfa95f2de22ef6842ea8498c460bf2; subsequent documentation records the observed qualification and registry result.

Source: user:2026-12-06:commit-push-build-publish. The owner authorizes committing/pushing the configured-work-path repair, building and publishing @worklogiq/stavel to npm. The selected version is 0.3.0 because the candidate also includes the merged adoption/workflow/native-authority features since published 0.2.0. Publish with the latest tag; no unscoped package, dependency snapshot refresh or adopter baseline change is selected.

Registry preflight confirmed authenticated publisher dakota-menulogiq and latest 0.2.0. The immediate pre-version repair suite passed 633 cases: 632 passed, zero failed and one platform skip. Those results do not substitute for qualification of the versioned release candidate.

## Candidate plan

Keep package.json, package-lock.json, VERSION and the asset catalog release version aligned; profile/schema versions remain independent. Update current public entrypoints and retain historical release/proof documents. Commit and push on the existing task branch with normal guards, then build and qualify the actual candidate. Run the declared Linux/Windows Node 20/22/24/26 workflow on that pushed ref, plus local tests/checks, package dry-run and an isolated tarball installation/export. Publish the exact checked tarball only after those gates pass. Verify registry version/tag/integrity and install from the registry into an isolated prefix. Record actual source commit, tarball digest and observations here without treating package bytes as native-host reload evidence.

Publication and installation of this release do not select Fortitune's shared-root override. Existing captures retain their identities and routes until an explicit configuration or relocation selection. No real adopter or installed user skill is part of the isolated qualification.

## Initial qualification and test isolation correction

Candidate a976c87ca40d64ea04fa55587bd86e3f003cf215 passed local qualification (632 passed, zero failed, one skip) and seven matrix jobs in workflow 47638482224. Windows/Node 20 failed twice: attempt 1 timed out manual-init-repeat at 30013.7916 ms against its existing 30000 ms deadline (631 passed, one failed, one skip); attempt 2 repeated that timeout at 30024.0268 ms and also timed out aligned-hook-init at 45010.0744 ms against 45000 ms (630 passed, two failed, one skip). Both complete-job attempts are retained; isolated passing cases were not substituted for a full suite. Raw failed logs are .stavel/runtime/release-0-3-0-ci-failed.log and release-0-3-0-ci-retry-failed.log.

The CLI file runs filesystem-heavy init, Git, source-assembly and managed-install scenarios while other test files independently exercise the same checkout distribution. Local and seven matrix configurations pass, while this contended Windows/Node 20 workload repeatedly reaches its deadlines. The correction stages that existing top-level CLI test file separately from other files; remaining files retain their bounded parallelism. Every test and its existing assertion/deadline remains. Both batches execute and any failed batch fails npm test. This is a test resource-isolation change, not an application performance claim or a relaxed timeout. Compare complete subtest-name multisets and rerun the full matrix before publication; underlying hosted filesystem/CPU behavior is not diagnosed from an elapsed-time message alone.

The first 717-file tarball (SHA-256 1de37a704e07889b9d091a0ac8388054bb20be8df7f9378b766af404c07eb5e3) passed nine isolated offline runtime/API/export/fresh-capture probes, but was not published because the full matrix failed. Preserve it as initial candidate evidence and prepare a new exact tarball from the qualified follow-up source.

## Qualified source and artifact

Source c7764cfde7dfa95f2de22ef6842ea8498c460bf2 includes the capture repair and test resource isolation. Local npm test passed both batches: 617 cases (616 passes, one existing permission skip), then all 16 isolated CLI cases. The sorted subtest-name multiset is identical to the preceding complete run: 633 cases total, 632 passes, zero failures and one skip. No test, assertion or subprocess deadline was removed or widened. Local manual-init-repeat decreased from 13647.2205 to 11183.429 ms and aligned-hook-init from 18328.0933 to 14687.1766 ms; these are observed test-workload timings, not a universal application performance guarantee. npm run check passed with zero diagnostics and the same 40 lint allowances.

All eight Linux/Windows Node 20/22/24/26 jobs passed in [workflow 47640978568](https://github.com/worklogiq/stavel/actions/runs/47640978568), including the full Windows/Node 20 suite on the corrected scheduler. Local receipts: .stavel/runtime/release-0-3-0-isolated-test.log, release-0-3-0-isolated-check.log and release-0-3-0-isolation-audit.json. An initial ignored audit helper attempted to parse unrelated escaped TAP diagnostic payloads as JSON; it was narrowed to the three intended timing records after subtest/count comparisons had already passed. No product/test behavior changed for that helper correction.

The new 717-file tarball is worklogiq-stavel-0.3.0.tgz under the isolated release root's qualified artifacts directory:

- SHA-256: a5cb30a0ad08c712908980214d5c73a67e7d8dd8d27f27f39cb740589c7c7a91.
- SHA-1: 7da43e15a3d73e8dc5cd5f09439832ad2c8c7c47.
- Integrity: sha512-m/a/kaSi/bE75PdOiIejWnZlfwc6yP7osoQrOFKpYN5POjqN+Kr4aca7nkSzB0LKezTRxhf3zV9wIUeirT4gtw==.

Exact-source/clean-tree/hash gates passed before publication. Package publication dry-run and nine isolated offline runtime/API/export/capture probes passed. Source baseline and all 15 existing packet readers/81 pinned references remain valid. Reports: .stavel/runtime/release-0-3-0-candidate-qualified.json and release-0-3-0-offline-qualified.json.

## Publication and registry verification

The first publication request required npm 2FA (EOTP). A later interactive npm 10 authentication attempt reported Exit handler never called and did not publish. After the owner authenticated, npm publish of the exact qualified tarball exited successfully. Its HTTP result was 202 and npm explicitly reported processing; the successful CLI exit was not treated as proof of public registry availability. Initial public queries still returned no 0.3.0 and latest 0.2.0. The authenticated [version lifecycle API](https://api-docs.npmjs.com/) reported validating and subsequently published. No second upload was made while validation was pending.

Final public registry queries confirm version 0.3.0 and latest 0.3.0. Registry dist.integrity and dist.shasum exactly match the qualified tarball above. The public tarball is [stavel-0.3.0.tgz](https://registry.npmjs.org/@worklogiq/stavel/-/stavel-0.3.0.tgz). Publication is complete; no unscoped package, deprecation or tag replacement of historical versions was performed.

A fresh registry installation used a separate temporary global prefix/cache with lifecycle scripts disabled. Its real executable shim reports 0.3.0. All nine public API/runtime/complete-export/capture/update-preview probes passed again: all 123 manifest hashes validate; 68 non-template Markdown link/fragment checks have no diagnostics; the physically relocated runtime works; preview/dry-run preserve the target; actual fresh capture creates the record and configured legacy registry/status registration; a later retry returns that identity without writes. The old baseline pin remains unchanged. This registry-install evidence verifies actual creation before retry recognition, rather than accepting a manually synthesized record as proof.

Reports: .stavel/runtime/release-0-3-0-registry.json, release-0-3-0-tags.json, release-0-3-0-processing-status.json and release-0-3-0-registry-probe.json. Isolated package/skill checks do not prove a running native host reloaded the skill. Actual user installations and Fortitune's pinned configuration remain their separate explicit update/amendment steps. The follow-up source commit changes publication evidence/profile facts only; the immutable published artifact remains the qualified c7764cf candidate.
