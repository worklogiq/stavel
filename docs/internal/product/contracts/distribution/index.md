# Distribution contract

<!-- mdcomposer:meta
title: "Distribution contract"
kind: overview
state: active
audience: internal
owner: repository-maintainer
updated: 2026-12-26
-->

The proposed [release evolution contract](release-evolution.design.md) connects
packaged changes, repository decisions and adoption checks through release qualification.

The [operational safeguards proposal](operational-safeguards.design.md) covers Windows
startup, immutable distribution identity and independent repository controls.

The [dependency contract](dependency-snapshots.contract.md) owns registry build inputs and historical snapshots. See [published mdcomposer qualification](published-mdcomposer.verification.md) for the acquisition change. [Capabilities](../../capabilities/index.md) consume that common delivery contract.

The draft [npm release design](npm-release.design.md) specifies candidate artifacts, dependency decisions, checks, publication preflight and registry verification under the [first-release requirements](../framework/first-npm-release.requirements.md). It does not authorize publication.

The [initial release input selection](initial-release-inputs.decision.md) fixes 0.1.0 and the existing bundled dependency snapshot for candidate preparation. Actual host/CI/artifact acceptance and separate publication authority remain required.

The candidate/release execution packet (archived; see historical context) separates local preparation, real upstream evidence qualification, exact candidate acceptance and separately authorized publication. All slice states begin planned.

The [0.3.0 release record](release-0-3-0.recon.md) owns the current source/tag selection, candidate qualification and actual registry verification.

## Historical context (archived)

- [candidate/release execution packet](../../../_archive/product/contracts/distribution/execution/first-npm-release-validation/first-npm-release-validation.execution-plan.md)
