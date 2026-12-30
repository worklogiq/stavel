# Stavel governing philosophy

<!-- mdcomposer:meta
title: "Stavel governing philosophy"
kind: philosophy
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-26
-->

Proposed for Stavel by the maintainer on 2026-12-26. Independent review and
acceptance are pending. The [project profile](../dev/project-profile.overview.md)
identifies the local proposal. No adopter inherits it from installing Stavel.

## Governing intent

> Establish a rigorous and pragmatic approach to AI-assisted software engineering that preserves engineering intent, architectural integrity, maintainability and verifiable outcomes while minimizing unnecessary complexity, ceremony and operational burden.

## Applying this principle

For every applicable philosophy, decision and implementation choice, explain what
must remain true, how the proposed mechanism protects it and what evidence would
show a failure. Compare the simplest credible alternative that preserves those
guarantees. Consider the burden on the next contributor, reviewer and operator.
Apply this throughout Stavel, including human-only work on its tools and guidance.

Both of these outcomes are engineering failures.

- **Insufficient rigor.** Starting implementation prematurely, losing an accepted
  mechanism, drifting across architectural boundaries, leaving material decisions
  undocumented, skipping meaningful verification or claiming unsupported completion.
- **Overengineering.** Adding layers without demonstrated need, repeating authoritative
  documents, demanding ceremonies without a decision to make, provisioning speculative
  infrastructure or taking on maintenance a qualified existing tool can handle.

For a reversible correction the existing task and focused regression may suffice.
A change to authorization needs explicit trust boundaries and evidence that denied
operations have no effect. If a qualified tool preserves the required guarantees,
avoid owning a second provider client. Where it cannot, document the missing property
before proposing a more costly mechanism.

Use existing decision and review evidence. The cost is comparing alternatives and
checking the result, scaled to risk, reversibility and uncertainty. Do not introduce
a separate report or numeric complexity quota. A reviewer should be able to reproduce
the protected behavior, identify the failure prevented and explain the ongoing cost.
If either the safeguards or the extra work cannot be justified, record a finding
and revisit the affected choice with its owner.

For Stavel releases, protect an existing adopter's ability to understand and
decline optional changes without missing required action. Check one real upgrade
path as well as clean setup where relevant. A declaration for an internal refactor
or a full inspection on every read would impose cost without that protection.
The [release proposal](../product/contracts/distribution/release-evolution.design.md#development-and-release-ownership)
assigns responsibility across the lifecycle.

The [constitution](../process/development-constitution.policy.md), accepted local
policy, authorization and mandatory safeguards remain binding. Proportionality
cannot waive them. Resolve conflicts through the [amendment process](../process/framework-extension.policy.md).
The [semantic role](../product/capabilities/cli/philosophies/concept-resolution.design.md#governing-philosophy)
defines how a future resolver would identify this source.
