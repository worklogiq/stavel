# Stavel project profile

<!-- mdcomposer:meta
title: "Stavel project profile"
kind: "overview"
state: "accepted"
audience: "internal"
owner: "repository-maintainer"
updated: "2026-12-31"
acceptance: "user:2026-11-25:framework-v02-implementation"
-->

## Governing intent and authority

The effective repository binding `stavel.intent` selects the
[Stavel governing philosophy](../philosophies/stavel-governing.philosophy.md).
The [consolidated approval](../product/capabilities/skill/guided-workflows/consolidated-foundation.decision.md)
accepted that text for the identified work. Preserve the source's earlier draft language and the
approval's scope. The maintainer reaffirmed the principle for first-party adoption and authorized
this profile update on 31 December 2026. The constitution and accepted safeguards still apply.
No adopter inherits this binding. Preserve the mechanism that protects the intended outcome and
show how to detect its failure. Reject both inadequate evidence and needless operational burden.

### Finding applicable guidance

Run `stavel philosophies resolve --stage STAGE --json` at repository scope and again with the
actual `--scope PATH`. Compare the governing revision, subjects, triggers and coverage. Use the
matching digest for text retrieval. A scoped inventory can miss root evidence. A concept filter
can return no subject even when the repository has a binding. In either case read the relevant
local passages directly. Cite the source and revision and show how the principle affects a
decision or review finding. Report gaps instead of inventing surfaces or enabling unrelated rules.

| Change | Additional sources to consult |
| --- | --- |
| CLI behavior | [CLI interfaces](../philosophies/cli-tools.philosophy.md), [testing](../philosophies/stavel-testing.philosophy.md) and [service verification](../product/capabilities/cli/service-verification.test-plan.md) |
| Shared behavior or ownership | [Architecture](../philosophies/architecture.philosophy.md) and [capability ownership](../philosophies/capability-ownership.philosophy.md) |
| Guided interaction | [AI collaboration](../philosophies/ai-collaboration.philosophy.md), [question handling](agent-questions.guide.md) and [guided requirements](../product/capabilities/skill/guided-workflows/guided-workflows.requirements.md) |
| Authoring and checks | [Documentation](../philosophies/documentation.philosophy.md) and [tooling](../philosophies/tooling.philosophy.md) |
| Trust, diagnostics or external effects | [Security and privacy](../philosophies/security-and-privacy.philosophy.md) and the product rule below |
| Recovery and evidence | [Verification](../philosophies/verification.philosophy.md) and [data and persistence](../philosophies/data-and-persistence.philosophy.md) |
| Packaging or installation | [Delivery](../philosophies/delivery-and-infrastructure.philosophy.md), [distribution contracts](../product/contracts/distribution/index.md) and the asset catalog |
| Terminal, text or prompt changes | [Interfaces and accessibility](../philosophies/interfaces-and-accessibility.philosophy.md) and the CLI contract for cancellation and automation |

### Stavel product privacy

Stavel must never collect or transmit publisher-directed usage analytics, session replay,
behavioral telemetry or automatic diagnostic submissions. This includes third-party integrations
and local queues intended for later reporting. A crash, cancellation or retry grants no exception.
Keep operational evidence, diagnostics under user control and recovery journals local, scoped
and free of secrets. An explicitly authorized external operation may send only its intended
payload to the selected destination. Review new dependencies and verify attempted connections
and persisted data on success and failure.

This constraint governs Stavel itself. Keep generic [observability guidance](../philosophies/observability.philosophy.md)
neutral. Adopting products own their decisions about legitimate first-party analytics.

## Purpose and ownership

The [product overview](../product/product.overview.md) owns the product-level explanation, audience and scope. This profile maps local authority, conventions and commands.

Project: Stavel. Maintainer and acceptance authority: repository owner. Goal: preserve accepted intent across AI-assisted sessions with useful reusable tooling. The current package is [@worklogiq/stavel 0.5.0](../../public/release-0-5-0.overview.md), under the [scoped package decision](../product/contracts/distribution/scoped-package-name.decision.md). For December 9 history, the [0.4.0 release](../../public/release-0-4-0.overview.md) records the public artifact identity; the [execution owner](../product/capabilities/cli/philosophies/philosophy-packs.execution-plan.md#december-9-authorized-publication) records publication and runtime verification. This checkout deliberately pins default@3 with explicit repository-owned typed documentation, source roles and enforcement selections; neutral public defaults do not replace local conventions. Historical publication evidence remains in the [0.3.0 release record](../product/contracts/distribution/release-0-3-0.recon.md) and [0.2.0 verification](../product/contracts/distribution/release-0-2-0-scoped-publication.verification.md).

The owner's 2026-11-26 instruction selected a clean Stavel 0.1.0 restart on main. It retains the MenuLogiq-derived documentation taxonomy, independent documentation/source naming, Node tooling, question-led aligned adoption, generic migration, historical context, tool extraction and subagent delivery. It removes predecessor aliases and automatic legacy imports. See the [restart decision](../decisions/stavel-restart.decision.md).

## Canonical owners

The [constitution](../process/development-constitution.policy.md), [philosophies](../philosophies/index.md), [documentation policy](../process/documentation-taxonomy.policy.md), [default-conventions decision](../process/default-conventions.decision.md) and versioned configuration own portable behavior. Package [requirements](../product/contracts/framework/framework.requirements.md) and [design](../product/contracts/framework/framework.design.md) own release acceptance. [CLI behavior](../../public/framework-cli.contract.md) and actual command help own executable usage.

The [work registry](../work-index.json) references capability-owned status files for current work state, phase and next action. It does not duplicate status. The implemented work CLI reads/manages versioned source records; query summaries remain transient.

Captured ideas share [docs/internal/ideas](../ideas/index.md), under the [shared-home decision](../decisions/shared-ideas-home.decision.md). Their capability-owned status and stable capture identities remain authoritative.

This filled profile and package acceptance documents are local to Stavel and excluded from adopter assets.

## Environment and verification

Use supported Node LTS, npm install, npm run build, npm test and npm run check. TypeScript is this toolkit's implementation choice, not a requirement for adopting applications. Generated bundles and dependencies are development artifacts. Do not claim a check passed unless it ran.

## Local choices and boundaries

The owner's 2026-11-26 [documentation-home decision](../decisions/product-documentation-home.decision.md) selects [product](../product/index.md) as this repository's capability home. The current source documents use explicit capabilities and contracts branches. Skill and CLI are sibling current capabilities. The skill/guided-workflows feature owns the cross-capability separate-slice delivery directory; common framework and distribution contract topics have their own canonical homes. Configurable adopter defaults and neutral role keys are delivered under GW-24; current execution verification records the supported runtime scope. Current source slice/manifest records and execution verification own actual delivery readiness. The owner's later explicit test-placement task additionally produced bounded source/configuration changes with verification (archived; see historical context); it does not authorize unrelated feature execution.

Use main as the default branch and reviewable task branches for subsequent changes; do not commit/push to main or merge without authorization. Publication requires separate authorization. Earlier [release inputs](../product/contracts/distribution/release-0-2-0-inputs.decision.md) describe their own distribution only. Keep the portable export sourced from explicit asset catalog entries and include every executable dependency needed after relocation.

The [dependency snapshot contract](../product/contracts/distribution/dependency-snapshots.contract.md) distinguishes current registry inputs from historical builds. Accepted requirements remain distinct from completion evidence.

## CLI implementation conventions

Follow the [CLI architecture](../product/capabilities/cli/cli.design.md), [feature owners](../product/capabilities/cli/index.md) and portable [CLI philosophy](../philosophies/cli-tools.philosophy.md). Here .service.ts means a cohesive functional module, not a network service or mandatory class. CLI adapters handle arguments/output/exits; reusable operations own validation, effects and domain behavior. Shared helpers have explicit owners.

Every service requires identifiable meaningful behavioral tests and relevant failure/refusal cases. The [service verification plan](../product/capabilities/cli/service-verification.test-plan.md) maps the original twelve modules and new guided services to identifiable evidence; FND-02/FND-03 (archived; see historical context) record delivered foundation assurance. New/changed service behavior includes tests in its delivery increment. Existing suite success is not a claim that focused service coverage is complete.

## Hash-bound records in Git

The default text policy remains LF. The local .gitattributes exceptions preserve exact bytes for the pinned baseline snapshot, product-mirror archived evidence and the currently pinned guided-workflows design. Whitespace checks recognize preserved CRLF while still checking trailing spaces. The authorized 2026-11-27 pre-commit review found that automatic normalization would otherwise invalidate recorded design, review, dependency and execution-proof hashes. This repair's rule selection involved nondeterministic agent judgment; staged-byte validation verifies the concrete preservation result. Do not regenerate historical hashes to disguise line-ending conversion. These local exceptions are not portable adopter defaults.

## Local source readability direction

The owner's 2026-12-03 EXPLORE instruction selects human-readable progression, normal whitespace, fewer concepts per file and cohesive source-module directories for Stavel. In this TypeScript checkout, the intended examples are `src/planning/` and `src/effects/`, with meaningful collaborators, module-owned `*.types.ts` contracts and focused colocated tests. This direction does not impose those TypeScript filenames on adopters.

The [code-quality philosophy](../philosophies/code-quality.philosophy.md) owns the portable principle. The [readability and optional linting exploration](../product/capabilities/cli/checking/readable-code-and-optional-linting.recon.md) preserves the original measurements, dependency cycles and proposals; that historical documentation pass did not implement the refactor or lint command. The subsequent authorized VIBE implementation is described by the [current linting and structure design](../product/capabilities/cli/checking/linting.design.md): planning/effects collaborators, compatibility exports and optional lint/ratchet tooling. Existing shared definitions in src/framework.types.ts and public src/index.ts exports remain authoritative; do not duplicate contracts to achieve the new layout. Actual integrated verification, rather than the original exploration, establishes delivery readiness.

## Local test placement

The owner's 2026-11-26 instruction selects colocated test files under the [local testing philosophy](../philosophies/stavel-testing.philosophy.md). Focused service tests append .test before .ts, public API integration tests live at src/index.test.ts, and package checks at package.test.ts. The runner discovers colocated files and excludes dependencies/generated/cache paths; declaration generation excludes test sources. This local choice stays out of generic adopter assets.

The [placement guide](test-placement.guide.md) owns adopter choices and current answers-driven init support. Generic defaults follow repository conventions with a language-convention fallback; Stavel's own colocation preference is not imposed on other repositories.

## Guided workflow adoption

The owner accepted the eight execution contracts and amendments (archived; see historical context). Committed .stavel-config pins the selected defaults, actual product/CLI/skill/feature/contract owners, colocated tests and work-registry route. The CLI source schema migration converted registry/capability records explicitly to version 2, preserving actual history. AI-authored local policy mapping is labeled separately from deterministic serialization/application. The accountable capability status and execution verification own current completion/next action; no earlier provisional sentence supplies current readiness.

## Historical context (archived)

The completed [Stavel restart record](../_archive/delivery/stavel-restart.execution-plan.md) contains the implementation, consumer, installed-skill and repository-retirement evidence.

- [FND-02/FND-03](../_archive/product/capabilities/cli/services/execution/foundations/foundations.execution-plan.md)

- [verification](../_archive/product/capabilities/skill/guided-workflows/execution/guided-workflows/test-placement.verification.md)
- [eight execution contracts and amendments](../_archive/product/capabilities/skill/guided-workflows/execution/guided-workflows/execution-acceptance.decision.md)


## Local formatting and ratcheted source checks

Source: user:2026-12-03:lint-config-ratchet-prettier. Stavel chooses pinned Prettier 3.10.2 for this repository only, configured in [.prettierrc.json](../../../.prettierrc.json). Run npm run format and npm run format:check; npm run check includes formatting before framework/lint checks. The explicit scope is source, test/tooling code and editable local lint settings. [.prettierignore](../../../.prettierignore) excludes documentation, archives, pinned configuration and generated bytes. The source formatter selection/configuration is not exported as an adopter default.

[The canonical tooling topic](../../../.stavel-config/tooling.config.json) is the editable home for enabled checks, local source roles, file/glob overrides, exclusions and ratchet policy. Stavel explicitly preserves its selected compound source roles independently of the neutral public starting vocabulary. Documentation remains explicitly typed in the taxonomy topic. Current local limits are 500 physical lines and 120 columns; rules and ratchet can be disabled explicitly.

Reviewed numeric debt and rule-version bindings live in [.stavel-config/lint-baseline.json](../../../.stavel-config/lint-baseline.json), separate from policy. Ordinary lint/check never updates allowances. Preview npm run lint:tighten -- --instruction SOURCE, then apply the reviewed result with --apply. Do not widen debt or exclusions to silence findings. The December 9 cutover used an AI-selected nondeterministic mapping from the attached initiative brief and existing accepted policy; the checked plan/journal retained original bytes and the same captured entries. The [configuration execution owner](../product/contracts/configuration/repository-configuration.design.md#december-9-unified-configuration-execution) owns current integration evidence.

## Local source ownership and type contracts

Source: user:2026-12-03:types-and-directory-followup. New production modules belong under the existing meaningful src/<owner>/ directory; create a new owner directory for a distinct responsibility rather than adding another flat service at src. Root source is reserved for src/index.ts, its public API integration tests and the established shared framework.types.ts boundary. Implementations, collaborators and focused tests stay together in the owning directory. Transitional root forwarding services are retired after consumers and source links migrate.

Define stable domain interfaces and operation input/options/result records once in the owner's *.types.ts file. Implementations import those contracts directly with import type; consumers reuse the same owner instead of redefining matching shapes or reaching through a service to find its types. Framework-wide shared contracts retain their existing canonical boundary. Tiny callback shapes, inferred local values and private temporary maps do not require artificial named records. The package's index exports remain deliberate and compatible; extracting an internal alias does not automatically make it a new public export.

The [source structure follow-up](../product/capabilities/cli/checking/structure-followup.verification.md) owns the current directory/type inventory, statement/export/test preservation and remaining debt. This is Stavel's local TypeScript policy; adopters retain their selected language and layout conventions.

## Local repository organization

The root is one independently installed product. The CLI and library share a version, service layer and package tests. Keep the public surface in src, checkout automation in scripts and worked examples in examples. The config and skills directories carry portable product data and integration instructions. Local settings remain in .stavel-config. Build with the locked public mdcomposer development dependency. Retain the tools/vendor archives for historical replay. Do not introduce a second package hierarchy for any of these responsibilities.

Classify additions by their consumer. A reusable product warrants its own contract, version policy, tests and installed proof. A command for this checkout belongs with the [scripts](../../../scripts/README.md). Keep local rules out of generic defaults and exported assets. A maintainer should be able to infer the correct behavior from each name before opening its implementation.

For layout changes, update the [source map](../../../src/README.md) and [documentation guide](../../README.md) in the same change. Compare package contents, entry points, catalog membership and test discovery, exercise the unpacked CLI and verify the links. The local readme rule checks the declared entry files. Package tests check the distribution boundary. Review the intent and examples manually.
