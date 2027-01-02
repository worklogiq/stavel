# CLI capability

<!-- mdcomposer:meta
title: "CLI capability"
kind: overview
state: active
audience: internal
owner: repository-maintainer
updated: 2026-12-26
-->

The CLI is an implemented Stavel capability alongside the [skill](../skill/index.md). It exposes deterministic inspection, planning, aligned application, checks, Markdown tooling and skill export. Agent workflows consume the same operations where supported.

[CLI overview](cli.overview.md) | [Architecture and service ownership](cli.design.md) | [Per-service test obligations](service-verification.test-plan.md)

The [shared ideas-home amendment](../../../decisions/shared-ideas-home.decision.md) owns current IDEA placement. Hash-pinned capture and release designs retain their historical bytes and links; the amendment supersedes their owner-local placement default for new adopters.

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
| [Philosophy packs](philosophies/index.md) | philosophies inspect, adopt, update, status, resume and rollback. [Concept resolution and selective refresh](philosophies/concept-resolution.design.md) are proposed extensions. |
| [Portable skill export](skill-export/skill-export.design.md) | export-skill |
| [CLI help and capability discovery](help/help.design.md) | help; --help; -h |
| [Diagnosis and reviewed repair](doctor/doctor.design.md) | doctor; bounded preview/repair |
| [Work records, queries and schema upgrades](work-management/work-management.design.md) | status; work list/create/update/migrate/apply/recover |
| [Standalone work archival](work-management/standalone-archive.design.md) | work archive; checked physical placement independent of work disposition |
| [IDEA capture](idea-capture/idea-capture.design.md) | idea; aligned capture, preview and stable retry |

## Shared services and delivery

`stavel lint` runs enabled tools. `stavel lint baseline` previews debt capture or tightening. The [readable-code and optional linting exploration](checking/readable-code-and-optional-linting.recon.md) records the original rationale. The [unified engineering context](../../contracts/configuration/engineering-context.design.md) remains proposed.

The selected release planning scope has owner-local managed-skill delivery (archived; see historical context) and init integration (archived; see historical context) packets. The [single coordination plan](../skill/guided-workflows/execution/first-npm-release/first-npm-release.execution-plan.md) describes future evidence gates; packet presence does not imply implementation readiness or closure.

First-release proposals have local owners for [managed skill installation/refresh](skill-export/managed-skill-installation.design.md) and [initialization/skill readiness](initialization/first-release-initialization.design.md), coordinated by the [draft release requirements](../../contracts/framework/first-npm-release.requirements.md). Existing feature contracts stay authoritative until a scoped amendment is selected.

The [workflow and onboarding ideas research](../skill/guided-workflows/workflow-ideas.recon.md) links new CLI-owned installation, refresh, status and lifecycle-review proposals alongside related skill workflow ideas.

The services directory documents filesystem, naming, distribution, test placement and shared policy helpers once; the architecture maps every current service to those or its owning feature. Shared framework/configuration/distribution contracts remain in their accepted homes.

[CI path-identity verification](services/filesystem/ci-paths.verification.md) records fresh-checkout and Windows path-alias corrections and the boundary between local checks and the PR matrix.

The [guided-workflow owner](../skill/guided-workflows/index.md) coordinates shared skill/CLI workflow scope. Each initiative has one accountable status owner; do not copy its state or execution packet into every participating feature. [CLI status](cli.status.json) owns CLI work, while skill-owned initiatives remain in the skill capability's status file.

Current CLI owner-local execution plans are indexed by the initiative coordination packet (archived; see historical context). CLI participates in that one accountable initiative; this index does not copy its phase/status.

## Historical context (archived)

- [initiative coordination packet](../../../_archive/product/capabilities/skill/guided-workflows/execution/guided-workflows/index.md)

- [managed-skill delivery](../../../_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/managed-skill-delivery.execution-plan.md)


The [actionable capture extension](idea-capture/actionable-capture.design.md) owns TASK promotion and optional external issue/reference preparation alongside IDEA.

The [linting design](checking/linting.design.md) owns optional aggregation and debt policy; the [delivery evidence](checking/readable-code-linting.verification.md) records its focused checks.

- [init integration](../../../_archive/product/capabilities/cli/initialization/execution/release-init-integration/release-init-integration.execution-plan.md)

- [configured work-path capture repair](../../../_archive/product/capabilities/cli/idea-capture/configured-work-paths.recon.md) records the Fortitune refusal, narrow destination exception, explicit shared-root amendment and actual creation/preservation tests.

## Planned work

- [External tools](work-management/external-tools.design.md) proposes explicit capability selection and qualified delegation for issue exchange.
- [Engineering context](../../contracts/configuration/engineering-context.design.md) proposes a shared read-only view for agents, people and automation.
- [Preview safety](preview-safety.design.md) covers read-only requests and links to the [proposed patch plan](preview-safety.execution-plan.md).
- [Document integrity](markdown/document-integrity.design.md) covers output handling, metadata and safe navigation.
- [Evidence continuity](work-management/evidence-continuity.design.md) covers byte preservation, successor decisions and policy exceptions.

- [Story retirement](planning/story-retirement.design.md) proposes removal of supplementary output with compatibility for existing repositories and external stories. The [historical interpretation proposal](planning/historical-interpretations.design.md) covers ambiguous references and owner labels. See [delegated approval and execution amendment](planning/historical-interpretations.decision.md).
- [Native engineering work](work-management/native-engineering-work.design.md) and [tracker interoperability](work-management/tracker-interoperability.design.md) propose defect registration, promotion continuity and explicit exchange.
- [TASK completion amendment](work-management/task-completion.design.md) covers one local update after passing REVIEW or explicit user direction. See the [approved revision and corrective PLAN](../skill/guided-workflows/task-completion.execution-plan.md).

- [Starting a philosophy pack repository](philosophies/pack-authoring.recon.md) explores a guided producer workflow. Existing consumers can inspect and adopt an already authored pack.
- [Workflow template selection and packet validation](planning/workflow-templates.recon.md) defines the questions for a proposed authoring and validation contract. Existing story selection remains available.
