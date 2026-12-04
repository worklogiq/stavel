# Guided taxonomy customization and decision reconciliation

<!-- mdcomposer:meta
title: "Guided taxonomy customization and decision reconciliation"
kind: design
state: active
audience: internal
owner: repository-maintainer
updated: 2026-12-03
-->

## Intent and provenance

Sources: the [taxonomy customization request](../../../../ideas/idea-first-class-owner-local-ideas-directories-in-the-4efba81797b5.recon.md), the [first-install feedback](../../../../ideas/idea-first-install-feedback-stavel-0-1-0-on-windows-w-f0fc62e75fff.recon.md), and user:2026-12-03:vibe-open-work-completion. The user selected implementation in VIBE, with independent work continuing until concrete unresolved decisions remain. This design and implementation are AI-assisted and nondeterministic; the concrete diff and behavioral checks provide bounded review evidence, not a claim of semantic certainty.

The inspection feature owns applicable decision discovery; planning owns aligned generation and persistence; configuration owns effective taxonomy merging. Source naming stays independent. No external writes, publication or existing adopter document moves are selected.

## Selected behavior

The documentation.taxonomy question offers default, augmented and mapped. The augmented option requires a documentation.taxonomy.customization JSON object. Its roots, kinds, states, audiences, exceptions and templateRoots lists add distinct members to the inherited lists. Other documentation fields use the existing object merge. Normal explicit configuration overrides apply last and retain their established array-replacement semantics. This avoids introducing a second persistent taxonomy schema or silently dropping inherited document kinds.

Customization accepts the same known documentation fields as the repository configuration contract. Unknown fields, malformed additions, unsafe relative roots and non-kebab document kinds refuse before a plan or target write. Required artifact/section concerns stay protected by existing definitions/amendment validation. A custom kind or owner location configures naming/routing/checking; it does not invent an artifact template. Custom templates and artifact definitions use the existing workflow.definitions / workflow.amendments contracts.

The questions report exposes an effective taxonomy recap. The terminal's complete alignment recap already includes the effective configuration; no target generation is authorized until alignment. Directory configuration persists effective taxonomy overrides and accepted decision provenance. Repeat setup deduplicates list additions. Baseline updates retain standing overrides through the existing explicit upgrade flow. Migration and history preservation remain with the existing hash-bound migration owner.

Taxonomy, lifecycle and tooling options advertise the IDs and requirements of their conditional follow-ups before selection. The terminal displays the same metadata. Selecting an option then returns its concrete unresolved follow-ups; questions --answers FILE remains the supported iterative discovery path. Questions observations point to the bundled answers-format contract.

Free-text workflow.review cannot reliably establish a structured commit convention. When such prose is supplied, configuration.workflow.commits requires an explicit choice even with useDefaults. The recap presents both; the tool does not guess whether arbitrary prose agrees. Conflicting values explicitly supplied in both answers[configuration.*] and configuration remain unresolved. Previously accepted saved decisions are inherited normally and are not mistaken for duplicate current answers.

## Acceptance and evidence

Colocated configuration cases exercise default retention, actual augmented planning/application, persisted taxonomy, custom-kind check recognition, repeat deduplication, dry-run preservation and invalid-input refusal. Decision cases exercise option follow-up discovery, mapped/lifecycle follow-ups, answers-format discovery, explicit free-text reconciliation and conflicting structured values. Existing configuration/guided cases retain baseline upgrades, mapped routes, stale sessions, zero-prompt repeats and aligned preview preservation.

The current implementation consumes settings through the shared resolver. Mechanical tests establish these bounded contracts; custom application templates and agents' interpretation of prose still require appropriate review. Integrated suite and repository-check evidence is recorded by the parent VIBE delivery owner after all workstreams are combined.
