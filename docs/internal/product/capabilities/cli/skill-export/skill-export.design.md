# Portable skill export

<!-- mdcomposer:meta
title: "Portable skill export"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

## Scope and current evidence

Interface: export-skill. This feature owns the responsibility below. Existing behavior is observed from the linked source and tests; future changes require their actual accepted contract.

Resolve the source distribution; collect only explicit portable assets, skill source, license, bundled executables/notices and versioned manifests. Preflight differing output before writing and preserve reused identical bytes.

The pure assembly is shared with [managed skill delivery](managed-skill-installation.design.md), whose [selected baseline](managed-skill-baseline.decision.md) and execution evidence (archived; see historical context) own explicit host installation, receipts and recovery. The managed path can reuse a verified complete standalone bundle; export-skill itself retains its source-package requirement and differing-output refusal. These are separate effects and acceptance boundaries.

## Decisions, constraints and rationale

Exports must be relocatable/offline and self-contained. Filled product docs/status/profile remain local; export does not install or replace a host skill. Dry-run writes nothing. A failed multi-file export may leave earlier writes; report that actual boundary rather than promising rollback.

## Verification and gaps

Existing tests exercise export dry-run/conflicts, relocation, public library formats and offline package installation. Add focused missing assets/license/executable, unsupported catalog and identical-repeat cases with real byte assertions.

## Planned delivery and owners

S-09 verifies the richer catalog/guidance after relocation; publication and host skill replacement remain separately deferred.

[source boundary](../../../../../../src/export/export.service.ts) | [CLI architecture](../cli.design.md) | [public CLI contract](../../../../../public/framework-cli.contract.md) | [initiative requirements](../../skill/guided-workflows/guided-workflows.requirements.md)

## Historical context (archived)

- [execution evidence](../../../../_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/managed-skill-delivery.execution-plan.md)

## Generated CLI size and checked installation

The 2026-12-03 VIBE qualification observed a 65.6 MB recovery journal for a two-host install. Its repeated whole-journal checkpoints contain the bundled CLI for each host in both the plan and transition snapshots. The existing per-file and directory checkpoints, atomic journal replacement, hash algorithms, journal schema and recovery contracts remain required.

The bounded build change minifies only the generated main CLI, retaining function names for diagnostics, end-of-file legal comments and its existing source map. Source modules remain readable, and public library builds and the Git-hook build retain their existing options. The normal Node 24 build produced a 4,722,685-byte main CLI, compared with 11,161,161 bytes before this change (57.7% smaller). This reduces bytes copied and checkpointed; it does not establish a latency result or eliminate the journal's write amplification.

The three existing package checks passed against the rebuilt output, including missing/empty notice-input preservation, both public library formats, and offline packed installation with complete standalone export. Actual help/version/refusal behavior, source-map linkage and retained legal markers were also observed. Final timing, platform matrices and native host evidence remain the qualification owner's checks against a newly hashed candidate; the earlier artifact identity is not reused for the changed runtime.
