# Adoption taxonomy and decision feedback verification

<!-- mdcomposer:meta
title: "Adoption taxonomy and decision feedback verification"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-03
-->

## Scope and provenance

This is bounded verification of the [guided taxonomy/reconciliation design](adoption-taxonomy.design.md), implemented from user:2026-12-03:vibe-open-work-completion. AI-assisted source and documentation transformations are nondeterministic; review the concrete diff alongside these results. This record does not establish external host behavior, publication or integrated release readiness.

## Actual checks

TypeScript no-emit checking passed. Five new behavior cases passed under Node 24.23.0: augmented adoption retains inherited kinds and persists/checks the custom kind; unsafe or malformed additions refuse without writes; taxonomy/lifecycle options advertise follow-ups before selection; free-text policy cannot silently select structured commit defaults; and conflicting explicit structured values stay unresolved.

The focused configuration/decisions/guided run executed 65 cases: 62 passed, two failed, one existing Windows permission case skipped. The two failures exposed newly added issue templates copied while their metadata was still being authored by another concurrent workstream. After those source templates were corrected, both affected configuration cases passed on rerun. The initial run also caught a genuine duplicate-setting false conflict during repeat setup; the implementation now compares only explicitly supplied duplicate answers, preserving previously accepted saved decisions. The subsequent guided repeat cases passed.

The configuration checks include actual plan/application, effective persisted taxonomy, naming/metadata acceptance for a custom research-note kind, repeated deduplication and preview/dry-run preservation of an absent target. Existing focused cases also cover mapped ownership, baseline upgrades, templates, stale inputs/sessions and zero-prompt ready repeats. Parent integrated npm test/npm run check results supersede this component run for combined delivery.

## Independent documentation review

Reviewed TASK and PHILOSOPHY prompts, source skill routing, asset membership, task capture/promotion source, public workflows, templates and optional issue-tracking boundaries. Corrected stale public TASK-proposed and owner-local default claims. Added portable tracking guidance and navigation. Reported task-promotion owner hardcoding and task default source-label issues to the coordinator for its source fixes. The issue-tracking implementer independently confirmed stable public API names and six passing transport/receipt/metadata cases; those remain that feature's evidence rather than results attributed to this reviewer.

No concrete adopter-choice question remains for this bounded implementation. New arbitrary document kinds configure taxonomy; they do not automatically invent templates. External creation still requires a real host transport and explicit scoped authority. Actual integrated checks and work closure are owned by the parent VIBE delivery record.
