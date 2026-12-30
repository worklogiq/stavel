# First npm release distribution design

<!-- mdcomposer:meta
title: "First npm release distribution design"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-26
-->

This proposed distribution design serves [first-release requirements](../framework/first-npm-release.requirements.md) NPM-01 and NPM-08 through NPM-10. It prepares a concrete release procedure without authorizing publication. The skill-owned work record coordinates the initiative; this document does not own a second release-status register.

## Subsequent release qualification

Pending DESIGN amendment. For future candidates apply the
[adopter impact and distribution checks](release-evolution.design.md#development-and-release-ownership)
before candidate acceptance. Retain failed upgrade and recovery evidence alongside
clean installation results. Historical first-release records retain their original scope.

## Current evidence and gap

[package.json](../../../../../package.json) defines @worklogiq/stavel, version 0.1.0, a stavel bin, bundled library exports and public access configuration. [Build tooling](../../../../../scripts/build.tool.mjs) bundles runtime dependencies and notices; [package tests](../../../../../package.test.ts) exercise packed offline installation and standalone export. The [CI workflow](../../../../../.github/workflows/framework-checks.cicd.yml) tests/checks/packs/exports, but does not publish.

Current packed global command mechanics have bounded evidence in the [global installation recon](../../capabilities/skill/guided-workflows/global-installation-and-skill-availability.recon.md). Public registry availability, npm organization access and authenticated publication are not established. A source checkout build and npm pack dry-run are not a published-product acceptance result.

## Candidate identity and support contract

Choose the exact package version/tag, source commit, supported Node/OS matrix and agent hosts before final artifact preparation. Keep npm package version, repository default baseline/schema, installed skill content/version and local repository adoption separate. Selecting 1.0.0 would require a deliberate public compatibility promise; “first release” alone leaves existing 0.1.0 untouched.

Record release evidence against one reviewed commit and one candidate tarball digest. Keep source inputs, packed file list, runtime/notices, dependency provenance, test results, CI references and supported-host invocation receipts together. Product/CLI public docs must agree with what that artifact actually exposes.

## Artifact and dependency policy

Review npm pack output from the candidate, including every shipped documentation/config/runtime/skill input and license. Use the package files allowlist as a starting point, then inspect the actual archive for unexpected internal/private/development content; an allowlist declaration is not enough. The npm artifact and catalog-derived standalone skill have distinct intended file sets.

The [dependency contract](dependency-snapshots.contract.md) selects the exact public mdcomposer development dependency. Verify the frozen registry install, build and bundled notices without vendor archives or sibling checkouts. Keep the package and relocated skill independent of runtime dependencies and registry access.

Fresh extracted installs must work with development dependencies omitted and install scripts disabled. Verify global npm command links, local package API/CLI use and complete relocated skill export. User-host skill setup remains owned by [managed skill installation](../../capabilities/cli/skill-export/managed-skill-installation.design.md); npm package installation alone does not certify host discovery.

## Proposed release sequence

1. Select the draft scope and resolve version, supported hosts/platforms, dependency policy and release channel. Reconcile accepted contract amendments and public “publication deferred” prose for the selected release without granting publication through text.
2. Implement/test selected prerequisites in their feature owners and integrate the final source. Run repository checks and require the declared CI matrix for the exact candidate commit.
3. Produce a candidate tarball and manifest/digest. Inspect contents, notices and installability; exercise global use across two repositories, optional local installation and supported host skill setup/invocation/refresh.
4. Run the documented public quick start against the actual candidate. Retain errors, unsupported environments and skips rather than silently narrowing promised support.
5. Verify npm scope/package access and select an authenticated publication path. Record the concrete reviewed artifact/version/tag and the user's publication authority.
6. Publish only within that authority. If the selected pipeline builds another artifact, compare its bytes/provenance and bind evidence to what is actually published; do not assume a tested local tarball and CI rebuild are identical.
7. Verify public registry version, manifest and artifact, then install that explicit version in clean global/local environments. Repeat representative help/init/skill/work read flows. Record outcome and support links.

The [npm publishing guide](https://docs.npmjs.com/creating-and-publishing-scoped-public-packages/) defines scoped public publication/access. [Trusted publishing](https://docs.npmjs.com/trusted-publishers/) is a recommended repeatable authentication option where available, not proof that this account is configured or a mandatory automation project before a first release.

## Refusal and recovery boundaries

Missing scope access, unresolved version/host promises, candidate drift, failed checks, unavailable runtime/dependency, conflicting tags or missing publication authority stop the dependent release step. Continue independent preparation and report the specific gap. A review/check pass never authorizes a commit, merge, publish or tag move.

On publication/network ambiguity, inspect registry state before retrying. Do not attempt to replace already published version bytes or treat npm uninstall as remote rollback. Corrections may require a separately authorized new version or release-channel action. Preserve candidate receipts and contrary evidence.

## Reconciliation and delivery boundary

Before claiming release ready, reconcile the public CLI/installation/configuration guides, package product overview, profile and shared requirements that still describe publication as deferred or implemented commands as planned. The accepted current contract's automatic-skill-installation non-goal needs an explicit selected amendment for managed host setup. Draft documents here do not silently accept that amendment.

Keep first-release implementation scope bounded: a reliable documented publishing procedure is required; a comprehensive website, every agent/cloud adapter, issue-provider integrations, TASK mode and lifecycle heuristics are not prerequisites unless the owner adds them. The owner explicitly added the README Mermaid diagram and readable status command to this preparation scope.

Actual release acceptance follows the [test plan](../framework/first-npm-release.test-plan.md). Next: select the baseline and concrete open choices, then PLAN the implementation and final release-verification slices.

