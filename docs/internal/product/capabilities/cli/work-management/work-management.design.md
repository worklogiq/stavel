# Work records and schema upgrades

<!-- mdcomposer:meta
title: "Work records and schema upgrades"
kind: design
state: accepted
audience: internal
owner: repository-maintainer
updated: 2026-12-28
acceptance: "user:2026-11-26:eight-execution-contract-answers"
-->

## Authority and interfaces

For the legacy-json backend, the registry contains only schemaVersion and capability id/statusFile pointers. Capability records own actual work lifecycle, phase, mode, implementation status, canonical record/tracker references, next action, blockers and history. Queries produce transient summaries with source paths/hashes. They do not create another cached status authority. Existing installations retain this backend until an explicit authority migration.

work list/create/update/complete/migrate/apply/recover share effective registry routing and configured vocabularies. Creation can register a meaningful empty capability without inventing an initiative. Updates preserve identities, unrelated fields and actual history; identical updates are no-ops. The [TASK completion amendment](task-completion.design.md) replaces mandatory TASK closure evidence. A passing requested review and an explicit user direction use the same checked update. Preserve observed gaps and keep engineering readiness separate from tracking status. A TASK marked done by request cannot satisfy a dependent solely by changing status. Schema 1 is readable but requires an explicit preview/apply migration to supported schema 2 before writes. Unsupported schemas refuse.

## Readable status

The owner's explicit 2026-11-30 request selects implementation of stavel status. The command reuses effective configuration and readWork; summarizeWork in the same service computes a transient view. The CLI adapter renders it. There is no new persisted state, index or lifecycle writer, and the original captured idea/source remains intact.

Human output counts all items and separates open initiatives from open workType=idea captures. It shows declared status/phase/mode/implementation, next action, blockers and repository-relative record/tracker/status-source paths. Only the explicit statuses completed and cancelled are omitted from open lists; custom status values remain visible even when a phase says closed. Summary ordering is stable by capability and work ID. Counts and presentation do not establish semantic completion or promote work.

--json retains the full work report, including closed items, source paths/hashes and findings, and adds summary and selected configuration-source hashes. --target and --scope use normal root/configuration resolution; --scope selects policy rather than inventing a capability filter. An explicit --registry uses the existing repository-relative override boundary. Status does not enumerate other repositories or query remote trackers.

The command never prompts. Competing roots return structured input-required under --json, actionable human output otherwise, and exit 2. Valid empty sources exit 0; missing or invalid registry/owner records exit 1 without a successful empty summary. Readable schema-1 records retain migration-needed warnings and exit 0. Configuration refusals remain failures. Preview/dry-run are read-only, and mutation-only flags refuse. Neither repository files nor user cache, locks, sessions or runtime journals are written.

Focused work-service cases cover grouping/counts, canonical references, custom declared states, legacy readability, unavailable sources and preservation. Actual CLI cases cover human/JSON output, configuration provenance, scoped routing, empty/missing/invalid work, mutation refusal, ambiguous/headless scope and unchanged filesystem snapshots. The help record and public command contract describe the same shipped interface. Actual integrated checks remain the delivery owner's verification responsibility.

## Writer and recovery contract

Plans bind selected configuration and all affected source/evidence hashes. Exclusive repository writers recheck under lock and journal transitions; multi-file atomicity is not claimed. Concurrent/stale writes, symlink escapes, invalid records and tampered recovery refuse. Dry-run creates no target records/locks/journals. Recovery never steals an uncertain live lock, and runtime data stays outside committed policy. Deterministic code migration preserves original fields/history and adds only a factual conversion event.

## Selected Markdown-native authority

Source: user:2026-12-06:resolve-remaining-architecture and the owner's explicit choices of derived canonical progress and Git-first references with retained fallback objects. workflow.work.backend selects markdown or legacy-json; workflow.work.participation selects on-demand or native. The new default is Markdown/on-demand. Ordinary read-only reporting and engineering activities do not initialize a store. Actual IDEA/TASK or selected native management writes canonical records through checked operations. Existing JSON authority is not silently ignored when selecting Markdown; incomplete authority migration is reported explicitly.

Markdown discovery uses configured work/document roots, bounded Git inventory including eligible untracked files, and a filesystem fallback limited to those roots. Only a supported stavel:work identity/role section registers native work. The section contains a visible typed Field/Value table, with one authority for coordination facts and stable identity/history. Ordinary designs remain ordinary designs. Duplicate identities, broken authority relationships, invalid owners and dependency cycles refuse rather than producing a successful empty report.

Capture records retain original intent and source identity. Promotion preserves the identity; a linked initiative execution record owns delivery coordination. Its packetFile points to actual execution evidence. Delivery progress, implementation state and slice counts derive from the plan-owned graph and slice execution records; independent status/phase/implementation fields on the packet-backed record refuse. Explicit coordination pause/cancel/closure is distinct from derived slice progress. Optional phase-status records may own useful assignments/milestones without a second lifecycle ledger.

Configured architecture, infrastructure, tooling, concept and product owners can capture work without manufacturing a capability ancestor. The legacy capabilityId API/output field remains a compatibility identifier for the selected actual owner; it is not permission to reclassify that owner. Native records and JSON reports retain source paths and hashes. External story IDs and assignment/sprint state can stay external; the technical execution record links them without recreating their backlog.

Native previews bind the complete discovery inventory as well as contributing bytes. Adding a new identity after preview is a stale input even when every previously read file is unchanged. The same source-inventory contract applies under the shared writer and during recovery, permitting only the operation's own planned path transitions. Historical-reference preconditions preserve proof availability across preview/application. Runtime caches are not authorities.

Explicit work migration validates legacy records and packet proofs, transfers supported current records to their Markdown owner, and retains immutable legacy history/provenance. Unmappable or pinned authority conflicts refuse; no historical hash is rewritten. Completed historical records can remain read-only under the preserved historical source; automatic reactivation is not claimed. A backend flag alone does not constitute a completed migration. Detailed integrated observations and current limitations belong to the active architecture-refinement execution record, not this enduring contract.

## Evidence and ownership

The [standalone archive amendment](standalone-archive.design.md) adds `work archive` for IDEA/TASK/work records without fabricating delivery packets. It owns checked physical moves, reference preservation and backend integration. Archive location is separate from work status and implementation progress. The [lifecycle audit](standalone-archive.recon.md) distinguishes existing generic updates from missing preservation workflows.

work.service.ts has direct colocated cases for readers, writers, migration, no-op/preservation, locks/recovery and vocabulary/configuration binding. The execution packet (archived; see historical context) owns scoped results. CLI participation is coordinated by the skill initiative; this feature does not duplicate its status.

## Historical context (archived)

- [execution packet](../../../../_archive/product/capabilities/cli/work-management/execution/work-records/work-records.execution-plan.md)
