# Repository-hosted philosophy workflows

<!-- mdcomposer:meta
title: "Repository-hosted philosophy workflows"
kind: design
state: active
audience: internal
owner: repository-maintainer
updated: 2026-12-07
-->

## Source and owner

This extends the existing [repository-hosted philosophy IDEA](../../../../ideas/idea-repository-hosted-shareable-philosophy-packs-962691e1a359.recon.md), preserving its identity and the guided-workflows feature's cross-capability ownership. The maintainer's December 7 supplied alignment accepts repository-hosted packs, pinned offline composition, authored additions, explicit scoped exceptions and conservative semantic review. The [CLI feature](../../cli/philosophies/index.md) owns observable commands, checked effects and recovery; [configuration](../../../contracts/configuration/repository-configuration.design.md) owns shared policy resolution. No parallel work registry or stories are introduced.

## Accepted workflow direction

The composed local philosophy remains the canonical reading surface. Preserve the selected reference's complete applicable engineering guidance, examples, terminology and normative strength. Existing accepted application-specific requirements remain authoritative in authored local sections. Applicability distinguishes technology or product scope; generic defaults must not compete with the selected engineering authority.

For initial adoption, read the existing local policy, selected pinned sources and actual enforcement/implementation before proposing reconciliation. Explain material conflicts instead of categorizing every textual difference automatically. The maintainer has already approved this initiative's architecture and no-story choice; do not repeat settled questions or globally change the standing story-generation policy.

PHILOSOPHY follows the existing [mode prompt](../../../../process/prompts/philosophy.prompt.md), with these planned pack-specific routes:

- A local elaboration belongs in the authored addition section and survives composition unchanged.
- A local exception identifies its inherited obligation, scope, rationale and actual acceptance source. A proposed exception is not accepted merely because it is written.
- A shared improvement becomes an explicit upstream proposal. No automatic publication or propagation occurs.
- An unexpected edit to an accepted generated body is a conflict to inspect and reconcile, never permission to overwrite.
- An update affecting inherited content with exceptions conservatively requires semantic review. Deterministic diff/composition cannot establish natural-language compatibility.
- Removal of inherited selection preserves local authorship or requires an explicit reviewed migration; stable IDs retain identity across source renames.

Ordinary development and verification read locally available pinned source/support closure. Explicit updates choose upstream movement and expose revision/content changes. The lock/cache is an input/provenance mechanism outside the canonical philosophy hierarchy, not a second policy authority.

## Provenance and distribution

Warning: AI-authored semantic extraction/reconciliation is nondeterministic, sourced from the supplied December 7 alignment and accepted maintainer decisions. Expose the actual diff, rationale and review evidence. Exact historical byte restoration is separately verified against known revision/hash; applying fixed reviewed bytes deterministically does not make their semantic selection deterministic.

Preserve source provenance and ownership/license notices. Private intra-organization extraction does not create an open-source license. Public framework/skill artifacts contain generic mechanisms and permitted guidance only; private source text and cached closure must remain excluded and actual artifacts inspected.

## Delivery and evidence

Use the CLI owner's [execution plan](../../cli/philosophies/philosophy-packs.execution-plan.md), [requirements](../../cli/philosophies/philosophy-packs.requirements.md) and [test plan](../../cli/philosophies/philosophy-packs.test-plan.md). M2.5 integrates actual prompt/guide/catalog changes only after reusable operations and contracts exist. This document records accepted direction and a planned workflow extension; it does not claim the shipped PHILOSOPHY prompt, init or CLI already implements pack adoption. The existing capability record remains the actual lifecycle owner until supported work operations update it.
