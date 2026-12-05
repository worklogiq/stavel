# Work records and schema upgrades

<!-- mdcomposer:meta
title: "Work records and schema upgrades"
kind: design
state: accepted
audience: internal
owner: repository-maintainer
updated: 2026-11-30
acceptance: "user:2026-11-26:eight-execution-contract-answers"
-->

## Authority and interfaces

The registry contains only schemaVersion and capability id/statusFile pointers. Capability records own actual work lifecycle, phase, mode, implementation status, canonical record/tracker references, next action, blockers and history. Queries produce transient summaries with source paths/hashes. They do not create another cached status authority.

work list/create/update/migrate/apply/recover share effective registry routing and configured vocabularies. Creation can register a meaningful empty capability without inventing an initiative. Updates preserve identities, unrelated fields and actual history; identical updates are no-ops. Completion requires explicit closure evidence. Schema 1 is readable but requires an explicit preview/apply migration to supported schema 2 before writes. Unsupported schemas refuse.

## Readable status

The owner's explicit 2026-11-30 request selects implementation of stavel status. The command reuses effective configuration and readWork; summarizeWork in the same service computes a transient view. The CLI adapter renders it. There is no new persisted state, index or lifecycle writer, and the original captured idea/source remains intact.

Human output counts all items and separates open initiatives from open workType=idea captures. It shows declared status/phase/mode/implementation, next action, blockers and repository-relative record/tracker/status-source paths. Only the explicit statuses completed and cancelled are omitted from open lists; custom status values remain visible even when a phase says closed. Summary ordering is stable by capability and work ID. Counts and presentation do not establish semantic completion or promote work.

--json retains the full work report, including closed items, source paths/hashes and findings, and adds summary and selected configuration-source hashes. --target and --scope use normal root/configuration resolution; --scope selects policy rather than inventing a capability filter. An explicit --registry uses the existing repository-relative override boundary. Status does not enumerate other repositories or query remote trackers.

The command never prompts. Competing roots return structured input-required under --json, actionable human output otherwise, and exit 2. Valid empty sources exit 0; missing or invalid registry/owner records exit 1 without a successful empty summary. Readable schema-1 records retain migration-needed warnings and exit 0. Configuration refusals remain failures. Preview/dry-run are read-only, and mutation-only flags refuse. Neither repository files nor user cache, locks, sessions or runtime journals are written.

Focused work-service cases cover grouping/counts, canonical references, custom declared states, legacy readability, unavailable sources and preservation. Actual CLI cases cover human/JSON output, configuration provenance, scoped routing, empty/missing/invalid work, mutation refusal, ambiguous/headless scope and unchanged filesystem snapshots. The help record and public command contract describe the same shipped interface. Actual integrated checks remain the delivery owner's verification responsibility.

## Writer and recovery contract

Plans bind selected configuration and all affected source/evidence hashes. Exclusive repository writers recheck under lock and journal transitions; multi-file atomicity is not claimed. Concurrent/stale writes, symlink escapes, invalid records and tampered recovery refuse. Dry-run creates no target records/locks/journals. Recovery never steals an uncertain live lock, and runtime data stays outside committed policy. Deterministic code migration preserves original fields/history and adds only a factual conversion event.

## Evidence and ownership

work.service.ts has direct colocated cases for readers, writers, migration, no-op/preservation, locks/recovery and vocabulary/configuration binding. The execution packet (archived; see historical context) owns scoped results. CLI participation is coordinated by the skill initiative; this feature does not duplicate its status.

## Historical context (archived)

- [execution packet](../../../../_archive/product/capabilities/cli/work-management/execution/work-records/work-records.execution-plan.md)
