# Filename conventions

<!-- mdcomposer:meta
title: "Filename conventions"
kind: "policy"
state: "accepted"
audience: "public"
owner: "repository-maintainer"
updated: "2026-12-09"
acceptance: "user:2026-12-09:philosophy-driven-governance-and-ecosystem-cutover"
-->

## Independent decisions

Ask about documentation and source naming separately. For documents offer camelCase, snake_case, kebab-case, PascalCase or the default typed shape identifier.file-type.md. With typed names, ask whether identifiers use camel, snake, kebab, pascal or any case. With any case, preserve existing identifiers and choose a generator case explicitly. Types follow the selected exact registry and patterns, including registered dotted types; split the identifier at the first dot and retain the full remaining type.

The public default@3 uses plain names with kebab identifiers; typed names remain an explicit configurable convention. This source repository selects typed names with kebab identifiers. Examples are product-intent.philosophy.md, repository-migration.guide.md and order-processing.requirements.md. Identifiers can contain letters, numbers and the selected separators; paths, traversal, empty identifiers and ambiguous type boundaries are invalid. A simple naming selection still records document kind in metadata.

Pinned and repository-selected registries preserve their accepted kinds and patterns. The public baseline uses a concise workflow taxonomy; consumer-specific kinds, patterns and archive-only forms belong to repository or hosted profile selections. Archive-only forms apply only within the configured archive root, not a similar prefix or an arbitrary folder named archive. Dotted examples include payments.integration.contract.md and payments.high-level.design.md. Generation, schema validation, metadata and scanning must agree; preserve older explicit registries and casing until selected migration.

Source conventions are scope-aware. A Python module, Java class, frontend component and shell script need not share one case. Preserve language- and host-required filenames and accepted scoped exceptions.

## Required exceptions

AGENTS.md, SKILL.md, README.md, root CONTRIBUTING.md and index.md retain their conventional names. LICENSE, VERSION, package.json, package-lock.json, tsconfig.json, Git dotfiles, manifests, configuration formats and agents/openai.yaml retain the exact names required by their consumer. Template source agents.template.md produces the host-required AGENTS.md. These are explicit exceptions, not implicit bypasses.

When a repository selects root CONTRIBUTING.md as its contributor entrypoint, preserve that host filename explicitly. Repositories checking it inside a documentation root must include the applicable exception in their selected policy. One project's publishing history does not establish another project's current instructions or broaden general rename permissions.

## Changes and verification

Use the [migration workflow](../dev/repository-migration.guide.md) for renames. Check collisions, case-insensitive Windows destinations, local links, images, anchors, navigation, root routing and configured file references before applying. Retain decision history and preserve the user-selected source naming conventions. Do not weaken expectations merely to make a filename check pass.
