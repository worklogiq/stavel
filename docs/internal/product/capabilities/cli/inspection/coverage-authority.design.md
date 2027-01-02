# Proportionate review of document coverage

<!-- mdcomposer:meta
title: "Proportionate review of document coverage"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-31
-->

## Observed behavior

Reproduce the [isolated owner trial](../../../../dev/role-coverage.verification.md) with the published
0.5.0 CLI. Inspect the declared proposals, then run DESIGN context. The skill design locates a full
draft with five matching sections. The CLI requirements locate accepted material with four unmatched
sections. Both request a current substantive and negative-case review. No protected authority is
configured. A complete locator, accepted text and exact headings alone cannot supply that review.

In `src/artifact/artifact-obligations.service.ts`, qualify returns immediately without authority.
The triggered path still adds a finding when row.review is absent. Only a clean row becomes
substantiated. The protected authority in `src/lifecycle/review-policy.service.ts` must originate
outside the candidate. Coverage grants are specific to DESIGN, owner, role, subject, policy,
source hash, authorized grantor and validity window. A review needs substance and negative cases.
This also applies to ordinary local use, where developers may have no protected reviewer service.
A warning gate can leave authoring available while reporting that absence on every triggered row.

## Proposed product change

Keep substantiated reserved for protected evidence. Separately report source location, acceptance,
section matches, local substantive review and protected status. When no protection is selected or
required, show a usable local assessment with explicit limits. Present an actionable check for the
owner, including a real counterexample. Distinguish no local review, self-review and independent
local review. A solo developer should be able to inspect and record local evidence without deploying
a reviewer service. A declared reviewer identity alone cannot prove independence.

If local review evidence is supported, bind it to the current subject and source revisions, identify
the actual reviewer and scope, and invalidate on drift. Reuse existing evidence locations. Avoid
a new mandatory register. A local assessment never satisfies protected review, approves a draft,
waives content, activates a control or grants execution. Require explicit policy selection before
treating any local result as sufficient for a workflow gate. Absence of an environment variable
cannot downgrade an existing requirement. Report unavailable or malformed required authority
as a blocking policy condition. Retain existing protected checks and historical interpretation.

## Compatibility and acceptance

Expose additional fields through a versioned result and consistent inspection, context and help.
Keep older consumers conservative. Compare clean solo, independently reviewed local and governed
fixtures on identical accepted content with all headings. A local user should see exactly which
claims are supported without the protected badge. In a governed fixture require approved protected
evidence through the existing verifier. Repeat with missing, expired, changed, revoked, ambiguous
or candidate-controlled evidence. No downgrade is allowed. Repeat with drafts, placeholders,
missing sections, changed dependencies and an untriggered role. Preserve the distinctions through
JSON, text, restart and the integrated gate. Reverting the reader must leave existing policy and
evidence intact. This is a barrier to general solo coverage claims, independent of source authoring
and local review. No runtime change is part of this handoff.
