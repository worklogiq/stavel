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
