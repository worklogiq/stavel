# CLI capability

<!-- mdcomposer:meta
title: "CLI capability"
kind: overview
state: active
audience: internal
owner: repository-maintainer
updated: 2026-11-26
-->

The CLI is an implemented Stavel capability alongside the [skill](../skill/index.md). It exposes deterministic inspection, planning, aligned application, checks, Markdown tooling and skill export. Agent workflows consume the same operations where supported.

[CLI overview](cli.overview.md) | [Architecture and service ownership](cli.design.md) | [Per-service test obligations](service-verification.test-plan.md)

## Feature owners

| Feature design | Current or explicitly planned interface |
| --- | --- |
| [Repository inspection and aligned decisions](inspection/inspection.design.md) | inspect; questions |
| [Adoption and migration planning](planning/planning.design.md) | plan; migrate plan |
| [Aligned initialization](initialization/initialization.design.md) | init; supported bootstrap/adopt planning routes |
| [Explicit guard controls](initialization/git-guard-controls.decision.md) | hooks enable/disable --local/--repo; git -c stavel.allow with true or false for an invocation |
| [Plan application, verification and recovery](migration/migration.design.md) | apply; verify; migrate apply/resume/rollback |
| [Repository checks and policy rules](checking/checking.design.md) | check; rules list |
| [Markdown tools and link integration](markdown/markdown.design.md) | docs <mdcomposer args> |
| [Portable skill export](skill-export/skill-export.design.md) | export-skill |
| [CLI help and capability discovery](help/help.design.md) | help; --help; -h |
| [Diagnosis and reviewed repair](doctor/doctor.design.md) | doctor; bounded preview/repair |
| [Work records, queries and schema upgrades](work-management/work-management.design.md) | work list/create/update/migrate/apply/recover |
| [IDEA capture](idea-capture/idea-capture.design.md) | idea; aligned capture, preview and stable retry |

## Shared services and delivery

The services directory documents filesystem, naming, distribution, test placement and shared policy helpers once; the architecture maps every current service to those or its owning feature. Shared framework/configuration/distribution contracts remain in their accepted homes.

[CI path-identity verification](services/filesystem/ci-paths.verification.md) records fresh-checkout and Windows path-alias corrections and the boundary between local checks and the PR matrix.

The [guided-workflow owner](../skill/guided-workflows/index.md) coordinates shared skill/CLI workflow scope. Each initiative has one accountable status owner; do not copy its state or execution packet into every participating feature. [CLI status](cli.status.json) owns CLI work, while skill-owned initiatives remain in the skill capability's status file.

Current CLI owner-local execution plans are indexed by the initiative coordination packet (archived; see historical context). CLI participates in that one accountable initiative; this index does not copy its phase/status.

## Historical context (archived)

- [initiative coordination packet](../../../_archive/product/capabilities/skill/guided-workflows/execution/guided-workflows/index.md)
