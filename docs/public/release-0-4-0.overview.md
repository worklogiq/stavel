# Stavel 0.4.0 release

<!-- mdcomposer:meta
title: Stavel 0.4.0 release
kind: overview
state: complete
audience: public
owner: repository-maintainer
updated: 2026-12-09
-->

Stavel is a philosophy-driven engineering governance and development-management framework. This iteration consolidates machine-enforceable preferences into its existing modular configuration architecture and adds selectable profiles to immutable hosted philosophy packs. Version [0.4.0](https://www.npmjs.com/package/@worklogiq/stavel/v/0.4.0) was published on December 9, 2026 and selected as npm's latest version.

## Breaking changes and preservation

`.stavel-config/stavel.config.json` remains the canonical entrypoint, referencing cohesive taxonomy, tooling, workflow, philosophies and decisions topics. Root `stavel.lint.json`, its schema and its `LintSettings`/`LINT_CONFIGURATION_FILE` APIs are retired. A remaining independent lint file refuses actionably. Reconcile actual rule options, source roots, exceptions and reviewed debt before removing it. Captured debt moves to the separate file referenced by `tooling.lint.baseline`; policy stays in tooling. Normal checks do not create or widen debt.

New full adoption pins default@3. Its plain documentation names, concise workflow kinds and language-neutral source preferences replace the previous consumer-derived defaults. Existing pinned baselines and explicit local choices remain authoritative; installing a new CLI does not migrate them. New registered rules stay disabled for an existing pin without an explicit selection. Direct `checkPolicy` callers must select rules explicitly. New adoption defaults to directory configuration; supported legacy root policy still requires deliberate migration.

Objects compose, arrays replace, and explicit disabling survives incidental check definitions. Selected hosted profiles compose after the baseline and before repository topics, scopes and authorized task amendments. Conflicting profile leaves require an explicit repository resolution. Lock/cache state pins accepted profile manifests but never independently selects policy. Profile and document updates retain independent accepted source identities. Existing authored-content preservation, immutable Git verification, managed regions, offline inspection and checked recovery remain required.

## Recommended rule inventory

| Rule | New full-adoption default | Applicability |
| --- | --- | --- |
| doc-naming | Disabled | Selected governed documentation naming convention |
| doc-metadata | Enabled | Governed documentation with shared exceptions/exclusions |
| doc-states | Enabled | Governed document lifecycle metadata |
| doc-audience | Enabled | Governed document audience/link boundaries |
| doc-archive | Enabled | Configured execution-artifact kinds and archive policy |
| readme | Disabled | Explicitly selected README conventions |
| encoding | Enabled | Selected documentation encoding |
| docs-impact | Enabled, warning | Configured implementation/document mappings and explicit attestations |
| image-manifest | Disabled | Selected image ownership/manifest |
| lifecycle-consistency | Enabled, warning | Applicable metadata-governed lifecycle artifacts |
| source-naming | Disabled | Configured source extensions/scopes across supported languages |
| file-length | Disabled | Configured mechanical source scopes across supported languages |
| line-width | Disabled | Configured mechanical source scopes across supported languages |
| api-client-usage | Disabled | Explicit TypeScript/JavaScript API boundaries and callback/transport choices |
| api-error-codes | Disabled | Explicit TypeScript/JavaScript API contexts and code policy |
| frontend-i18n-copy | Disabled | Selected JSX/localization scopes, including Unicode text |
| frontend-error-surfaces | Disabled | Selected TypeScript/JavaScript UI error identifiers/properties/helpers |

Managed-region integrity remains foundational where Stavel owns regions. Rule activation does not prove semantic conformance. Documentation-impact configuration with no mappings reports incomplete assessment; Changesets are optional, native execution/verification attestations are supported, and reasoned no-change or tracked deferral can satisfy assessment. Standing verification notes are not automatically execution packets requiring archival.

Recommended workflow retains PLAN and EXECUTE/STRICT, proportional design/review, optional external inputs, on-demand Markdown-native work and conventional commits. Default branch protection uses discovered local evidence or an explicit selection; an inconclusive default requires a choice. Existing hook managers and local guard controls remain preserved.

## Lightweight tooling and updates

A canonical entrypoint without a baseline is neutral configuration-only usage: select applicable tooling topics without documentation scaffolding, native tracking or skills. No rule is implicitly enabled. Full adoption selects a pinned baseline deliberately.

CLI installation, complete skill refresh, baseline upgrades, philosophy-document updates and profile updates remain separate operations. Complete portable skills include their runtime and offline references; a successful filesystem update does not establish that an already running host reloaded it.

## Qualification boundary

The owner-local execution record identifies actual source, consumer, packed-artifact and relocated-skill results. Publication used merged source commit `4d020b7bf153f61fbe379e3e416a8195f2702d42`. The publicly downloaded tarball matched the approved 398-member archive at SHA-256 `e6df35eb4218de7ec011ddb822223b00723825cdecf365582c6b0e3dee07fd1e`; a fresh registry installation matched every packaged file and passed API, CLI, configuration-only and relocated-runtime checks. This release note does not substitute for those receipts. See [configuration](configuration.guide.md), [linting](linting.guide.md), [installation](installation.guide.md) and [philosophy packs](../internal/dev/philosophy-packs.guide.md).

Source-language and source-naming choices may be deferred during adoption, including documentation-only repositories. Explicit invalid choices still require correction. Stavel's Node runtime requirement does not choose the target repository's implementation language.

The npm distribution includes public guides and exactly the catalog-selected portable internal documentation. Local product/work records, private consumer checkpoints, archives and recovery reports remain source-checkout evidence. Complete portable assets, runtimes and legal notices remain included. Contributor links to source-only configuration and verification use the source repository.

Portable `ORIGINS.md` is derived from the catalog-selected public extraction overview, consistently in checkout and packed exports. Local extraction history is excluded; original license and third-party notice bytes remain unchanged.

Hosted profile resolution also supports legacy root configuration. Root fields remain explicit overrides; preview and root/directory serialization retain inheritance through later profile updates. Written-document-only adoption retains its existing behavior.
