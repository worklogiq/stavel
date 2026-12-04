# CLI architecture and service ownership

<!-- mdcomposer:meta
title: "CLI architecture and service ownership"
kind: design
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

## Authority and conventions

The owner on 2026-11-26 explicitly identified the CLI as a separate capability, requested feature-level design owners and required CLI philosophy/service tests. This applies the existing product/capabilities/contracts model to observed behavior. The [CLI philosophy](../../../philosophies/cli-tools.philosophy.md) supplies portable principles; this document selects local TypeScript conventions. Current code is evidence, not automatic acceptance of every implementation detail.

## Adapter and services

The command adapter in [stavel.cli.ts](../../../../../src/cli/stavel.cli.ts) parses arguments, maps command actions, renders output/errors/exits and delegates reusable work. The init adapter prepares questions and reviewed repository effects; the reusable init coordinator owns compound validation, ordered child application and partial outcomes. Docs process launching remains in the command adapter. Do not duplicate validation in skill/terminal adapters or force orchestration tests to mock away real effects.

Locally, .service.ts denotes a functional module with a cohesive operational responsibility and exported functions. It does not mean a remote service, class or microservice. Preserve this existing convention while documenting each boundary. A new generic helper must have a real role rather than receiving the suffix automatically. This is the rationale adopted now; the original author's unrecorded rationale is not asserted as historical fact.

Feature docs map observable behaviors; shared services can support multiple features. Keep src/framework.types.ts as the type/schema interface owner and src/index.ts as the public export barrel, linked to shared contracts. These are not service modules and do not need artificial service tests. Test compatibility at compile/API boundaries.

## Complete service ownership map

| Source module | Canonical design owner |
| --- | --- |
| [src/checking.service.ts](../../../../../src/checking/checking.service.ts) | [checking](checking/checking.design.md) |
| [src/decisions.service.ts](../../../../../src/inspection/decisions.service.ts) | [inspection](inspection/inspection.design.md) |
| [src/distribution.service.ts](../../../../../src/distribution/distribution.service.ts) | [services](services/distribution/distribution.design.md) |
| [src/export.service.ts](../../../../../src/export/export.service.ts) | [skill-export](skill-export/skill-export.design.md) |
| [src/managed-skills.service.ts](../../../../../src/managed-skills/managed-skills.service.ts) | [managed skill delivery](skill-export/managed-skill-installation.design.md), with the [selected baseline](skill-export/managed-skill-baseline.decision.md) |
| [src/init-orchestration.service.ts](../../../../../src/initialization/init-orchestration.service.ts) | [initialization](initialization/initialization.design.md), with the qualified implementation boundary (archived; see historical context) |
| [src/filesystem.service.ts](../../../../../src/filesystem/filesystem.service.ts) | [services](services/filesystem/filesystem.design.md) |
| [src/markdown.service.ts](../../../../../src/markdown/markdown.service.ts) | [markdown](markdown/markdown.design.md) |
| [src/migration.service.ts](../../../../../src/migration/migration.service.ts) | [migration](migration/migration.design.md) |
| [src/naming.service.ts](../../../../../src/naming/naming.service.ts) | [services](services/naming/naming.design.md) |
| [src/planning.service.ts](../../../../../src/planning/planning.service.ts) | [planning](planning/planning.design.md) |
| [src/rules/policy.service.ts](../../../../../src/rules/policy.service.ts) | [checking](checking/checking.design.md) |
| [src/rules/shared.service.ts](../../../../../src/rules/shared.service.ts) | [services](services/policy-support/policy-support.design.md) |
| [src/testing.service.ts](../../../../../src/testing/testing.service.ts) | [testing policy and inspection](services/testing/testing.design.md) |
| [src/idea.service.ts](../../../../../src/idea/idea.service.ts) | [IDEA capture](idea-capture/idea-capture.design.md) |
| [src/git-guard.service.ts](../../../../../src/git-guard/git-guard.service.ts) | [selected guard installation](initialization/commit-safety-hooks.design.md) |

The capability documentation correction did not refactor implementation boundaries. The subsequent authorized test-placement task moved existing suites beside their actual owners and added the testing service with colocated tests. Documentation ownership does not require changing public imports or making every implementation file a product feature. New services must add their contract/test owner; feature growth can justify a new owner directory without copying shared definitions.

## Effects, compatibility and verification

Managed skill delivery has a reusable service for complete export assembly, inspection, checked installation/update/removal and receipt-bound recovery. The dedicated [managed CLI adapter](../../../../../src/managed-skills/managed-skills.cli.ts) owns prompts, arguments, rendering and exits; the top-level CLI routes to it. User and project roots are separate explicit scopes. The service uses the existing migration journal for snapshots and file-wise activation under one root; this does not promise atomic directory replacement or cross-root atomicity. Actual host discovery and model invocation are separate acceptance evidence from manifest integrity.

The [init coordinator](../../../../../src/initialization/init-orchestration.service.ts) consumes a prepared checked repository child or actual ready no-op, derives shared readiness, and always builds a managed install child, including a hash-bound no-op for ready selected skills. Its sealed envelope binds the selected complete source/runtime identity, repository assets root, roots and child inputs. Both children preflight before either writes. Cross-child write/write and write/read checks include ancestor paths, selected destination inventories, package sources and known guard/journal effects. Selected foreign writer/Git config locks refuse before application. The order is repository then skills, with revalidation at each boundary and shared repository/skill verification afterward. Existing repository pins remain their owner's choices; init does not refresh a stale skill or upgrade repository baselines implicitly.

The coordinator returns completed, failed and untouched child states with their own journal/recovery identities. Partial file counts remain unknown rather than falsely zero when a retained interrupted journal prevents an exact count. Recovery stays with the existing migration/guard and managed owners; a fresh retry rechecks completed setup and prepares untouched work without replaying adoption. No compound atomicity or automatic sibling rollback is introduced. The qualified implementation endpoint remains separate from original INIT-01 host acceptance and final release verification.

An explicit reset-session selection adds a sealed descriptor derived by the guided session owner from the actual root/cache namespace and current file hash. Its lock/hash and cross-child resource checks preflight before either child writes. Only after both domains verify does the guided owner's checked cleanup clear that one file; no preview, decline, unresolved choice or partial child outcome clears it. An absent file is a no-op. Cleanup failure is a separate result/finding that retains completed repository/skill states. Default reusable guided-session persistence remains compatible; the CLI prepares questions in memory and never implicitly saves progress through this reset mechanism.

The [CLI contract](../../../../public/framework-cli.contract.md) owns shipped commands, outputs and effects. Persistence/configuration and portable distribution definitions remain shared contract topics. Preserve existing automation and both public library formats when refactoring. Planned feature docs explicitly identify unimplemented behavior.

The [service verification plan](service-verification.test-plan.md) owns the test matrix. Each service needs identifiable focused behavioral coverage and relevant refusal/failure cases, with temporary real filesystem/process cases at side-effect boundaries. Existing aggregate tests remain useful; dedicated service contract gaps are explicit planned work in S-11. Tests named after files are insufficient without independent observable expectations.

## Decisions and tradeoffs

Selected local organization: CLI and skill are sibling capabilities; CLI feature folders own design/decision/acceptance references; shared service contracts live under services; guided workflows is a feature under skill. One cross-capability initiative remains at that feature owner. This follows the user's instruction without an unrelated source refactor.

The existing broad services and adapter may merit future decomposition when evidence exposes mixed responsibilities. Record that change with its consumers and tests; do not silently rename/refactor modules during a documentation move. CLI feature and library boundaries remain compatible until a separately verified change establishes otherwise.

Story bootstrap extends the existing planning/checking services: editable repo-owned templates, configured policy/refusal and shared kind registry validation. Mode summaries are currently static CLI help reused by skill guidance. No new service or command executor is implied.


## Execution packet for this owner

CLI foundations and service contracts execution plan (archived; see historical context) links concrete source slices, prerequisites, acceptance and scoped design inputs. The initiative coordination packet owns the cross-packet graph; no parallel lifecycle/status owner is introduced here.

## Guard runtime boundary

[src/git-hook.cli.ts](../../../../../src/cli/git-hook.cli.ts) is the self-contained Git adapter built into the owned runner. It delegates policy/runtime inspection to the guard service and executes no project scripts. File plans own asset effects; the guard descriptor owns local Git configuration activation and private recovery. The [delivery evidence](../skill/guided-workflows/ideas-delivery.verification.md) records real Git and recovery checks.

## Current directory and type ownership

The owner's 2026-12-03 follow-up completes the source grouping described by the code-quality philosophy. Production implementations now live under meaningful src directories: artifact, checking, cli, configuration, distribution, doctor, effects, export, filesystem, git-guard, guided, help, idea, initialization, inspection, issue-tracking, lifecycle, lint, managed-skills, markdown, migration, naming, planning, rules, task, testing and work. Root src retains the public index, its integration tests and framework.types.ts. The service ownership table above links to current canonical directory owners; names in historical verification inventories still identify their original snapshots.

Domain interfaces and stable operation input/options/result records have canonical *.types.ts homes. CLI adapters delegate command groups through named handlers with one typed invocation context; the main CLI and Git hook build entrypoints are under src/cli. Planning's createPlan reads as eight ordered stages with shared typed preparation/stage contracts. The public package index and rules entrypoint preserve their original export sets. Internal imports target concrete implementations/type owners, and removed root compatibility shims are no longer part of source organization.

See [source structure verification](checking/structure-followup.verification.md) for the actual inventory, public API/declaration/test evidence, source-link preservation and remaining ratcheted legacy test/tooling debt.

## Historical context (archived)

- [CLI foundations and service contracts execution plan](../../../_archive/product/capabilities/cli/services/execution/foundations/foundations.execution-plan.md)

- [qualified implementation boundary](../../../_archive/product/capabilities/cli/initialization/execution/release-init-integration/init-00.verification.md)
