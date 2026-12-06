# Stavel 0.3.0 release

<!-- mdcomposer:meta
title: "Stavel 0.3.0 release"
kind: recon
state: active
audience: internal
owner: repository-maintainer
updated: 2026-12-06
-->

Source: user:2026-12-06:commit-push-build-publish. The owner authorizes committing/pushing the configured-work-path repair, building and publishing @worklogiq/stavel to npm. The selected version is 0.3.0 because the candidate also includes the merged adoption/workflow/native-authority features since published 0.2.0. Publish with the latest tag; no unscoped package, dependency snapshot refresh or adopter baseline change is selected.

Registry preflight confirmed authenticated publisher dakota-menulogiq and latest 0.2.0. The immediate pre-version repair suite passed 633 cases: 632 passed, zero failed and one platform skip. Those results do not substitute for qualification of the versioned release candidate.

## Candidate plan

Keep package.json, package-lock.json, VERSION and the asset catalog release version aligned; profile/schema versions remain independent. Update current public entrypoints and retain historical release/proof documents. Commit and push on the existing task branch with normal guards, then build and qualify the actual candidate. Run the declared Linux/Windows Node 20/22/24/26 workflow on that pushed ref, plus local tests/checks, package dry-run and an isolated tarball installation/export. Publish the exact checked tarball only after those gates pass. Verify registry version/tag/integrity and install from the registry into an isolated prefix. Record actual source commit, tarball digest and observations here without treating package bytes as native-host reload evidence.

Publication and installation of this release do not select Fortitune's shared-root override. Existing captures retain their identities and routes until an explicit configuration or relocation selection. No real adopter or installed user skill is part of the isolated qualification.

## Initial qualification and test isolation correction

Candidate a976c87ca40d64ea04fa55587bd86e3f003cf215 passed local qualification (632 passed, zero failed, one skip) and seven matrix jobs in workflow 47638482224. Windows/Node 20 failed twice: attempt 1 timed out manual-init-repeat at 30013.7916 ms against its existing 30000 ms deadline (631 passed, one failed, one skip); attempt 2 repeated that timeout at 30024.0268 ms and also timed out aligned-hook-init at 45010.0744 ms against 45000 ms (630 passed, two failed, one skip). Both complete-job attempts are retained; isolated passing cases were not substituted for a full suite. Raw failed logs are .stavel/runtime/release-0-3-0-ci-failed.log and release-0-3-0-ci-retry-failed.log.

The CLI file runs filesystem-heavy init, Git, source-assembly and managed-install scenarios while other test files independently exercise the same checkout distribution. Local and seven matrix configurations pass, while this contended Windows/Node 20 workload repeatedly reaches its deadlines. The correction stages that existing top-level CLI test file separately from other files; remaining files retain their bounded parallelism. Every test and its existing assertion/deadline remains. Both batches execute and any failed batch fails npm test. This is a test resource-isolation change, not an application performance claim or a relaxed timeout. Compare complete subtest-name multisets and rerun the full matrix before publication; underlying hosted filesystem/CPU behavior is not diagnosed from an elapsed-time message alone.

The first 717-file tarball (SHA-256 1de37a704e07889b9d091a0ac8388054bb20be8df7f9378b766af404c07eb5e3) passed nine isolated offline runtime/API/export/fresh-capture probes, but was not published because the full matrix failed. Preserve it as initial candidate evidence and prepare a new exact tarball from the qualified follow-up source.
