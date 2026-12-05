# Actionable capture and external references

<!-- mdcomposer:meta
title: "Actionable capture and external references"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-03
-->

## Selected VIBE scope

Source: user:2026-12-03:vibe-open-work-items, implementing the registered TASK, optional tracking and external metadata ideas. The skill owns the human workflow and first-use questions; the CLI/library own deterministic capture, draft preparation, preserving plans and receipts. No external issue has been created by this delivery.

TASK records actionable outcome and acceptance through the existing capture/template/work composition and migration journal. A stable request ID prevents silent replacement. New tasks use the selected shared tasks root, explicit owner-local policy or compatible fallback. They remain planned until authorized execution is selected. Promotion retains the idea ID, source document and literal capture identity, appends work history and creates the actionable record in one checked plan. Existing destination collisions refuse. Repeating original IDEA capture still locates its original source.

The task role uses draft internal recon metadata to remain compatible with existing adopter kind vocabularies; workType and mode distinguish actionable intent. The supplied task template is editable through the same artifact amendment mechanism as IDEA. New adopter defaults add a shared tasks owner root. Existing pinned configurations are not silently upgraded or relocated.

## Optional tracking and metadata

IDEA/TASK tracking policies are independent and default to no external effects. Unanswered is a first-use question; explicitly disabled suppresses it. Provider/project/template choices are explicit, without storing credentials. Draft preparation reads the selected repository template and does not contact a provider. The host transport boundary accepts scoped authorization and records pending state before creation. Completed requests are deduplicated and uncertain outcomes refuse blind replay. Transport behavior is verified with a controlled boundary, not a claim of live GitHub/Jira qualification.

External references are independent of work.tracker, which remains local. Entries carry provider, external ID, HTTP(S) URL and optional relationship. The metadata field is caller-configurable and must not replace lifecycle/local tracker fields. Plans bind original bytes, retain unknown metadata and document body, and reject ambiguous metadata instead of silently discarding it.

The original metadata idea ends at “configurable so that”. This delivery supports configurable field names and multiple provider-neutral references, but cannot establish the missing intended condition; that portion remains a concrete owner question.

## Verification owners

Task tests exercise preview preservation, stable retry/conflict, stale config refusal and promotion preserving one identity/source. Issue-tracking tests exercise unanswered/disabled/custom-template states, explicit authorization, completed/uncertain request behavior and preserving metadata/refusal paths. CLI tests cover actual capture/preview and no-effect tracking questions. The [integration verification](../../skill/guided-workflows/open-work-vibe.verification.md) owns actual full-suite results and limitations.
