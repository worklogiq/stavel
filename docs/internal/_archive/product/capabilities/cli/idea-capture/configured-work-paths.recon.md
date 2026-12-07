# Configured work-path capture repair

<!-- mdcomposer:meta
title: "Configured work-path capture repair"
kind: recon
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-06
-->

Source: user:2026-12-06:fortitune-configured-capture-handoff. The supplied Fortitune reproduction selected .stavel-config/work/index.json and failed with Refused: idea capture cannot overwrite repository/configuration authority: .stavel-config/work/research.status.json. A later existing response for manually constructed records did not prove native creation. Package/skill installation and the adopter's pinned configuration are separate authorities.

## Bounded plan and implementation

The existing IDEA capture contract supplies readiness: reproduce through the actual command, permit only the exact validated legacy registry/status destinations, retain actual configuration and unrelated-path protection, and verify initial registration, subsequent capture, preview, dry-run and retry. Use the existing configuration amendment/writer boundary for shared-root selection; preserve the baseline, other accepted choices and existing capture identity. No new migration command, automatic baseline change or capture-metadata workaround is needed.

src/idea/planning.service.ts now exempts the two validated legacy work destinations from the blanket .stavel-config directory restriction. Actual configuration inputs remain protected after path folding, including case aliases. Native Markdown records and unrelated capture destinations receive no such exemption. Existing work composition, source preconditions and journaled application remain unchanged.

The portable migration guide documents a separate explicit documentation.ownershipRoots.ideas amendment in the actual taxonomy override, preserving the pinned baseline. An explicit workflow.ideas.directory continues taking precedence until intentionally removed. This routes future captures; existing record paths, bytes and request IDs remain authoritative. The public CLI contract distinguishes successful fresh creation from unchanged identity recognition.

## Actual evidence

The four new cases in src/idea/planning.service.test.ts use isolated pinned adopters. Before the fix, both fresh-command workflows failed with the reported Refused error; the two protection cases passed. After the fix all four pass. Capture records are created only through the built CLI; fixture setup does not synthesize original capture metadata or use a work-registration bypass.

The CLI case verifies preview/dry-run are non-writing, first registration writes both selected work destinations, subsequent capture updates only its selected status, and retries preserve exact bytes and IDs. The amendment case starts with the actual old pin lacking the root despite the new packaged default containing it; a hash-bound configuration-only dry-run/apply preserves all other effective choices and the baseline bytes. An old request retries at its original owner-local record, while a new request creates a shared-root record. Refusal cases preserve unrelated configuration and case-aliased authority destinations.

Forty focused IDEA/native/TASK cases passed. The strengthened pinned-resolution case then passed all four cases again. Full npm test passed: 633 total, 632 passed, zero failed, one existing platform skip; duration 280985.0246 ms. Raw receipts: .stavel/runtime/configured-work-paths-before.log, configured-capture-focused.log, configured-capture-resolved-pin.log and configured-capture-full-test.log. The closing repository check receipt is .stavel/runtime/configured-capture-check.log.

Closing npm run check passed: formatting clean, zero diagnostics and the same 40 existing lint-debt allowances. git diff --check passed. All 15 existing packet readers and 81 pinned references validate without mismatch; the baseline and lint configuration remain unchanged.

## Delivery boundary

The repair is local source work on fix/configured-idea-work-paths. Fortitune, its earlier workaround files, actual installed packages and managed skills were not modified. A future release must carry this fix before installed CLI creation can be qualified. Updating that release still does not amend Fortitune's pinned configuration; select the shared-root override separately. Existing captures require their own preserving migration only if relocation is requested.
