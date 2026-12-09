# Stavel

<!-- mdcomposer:meta
title: "Stavel"
kind: overview
state: active
audience: public
owner: repository-maintainer
updated: "2026-12-09"
-->

Stavel is a philosophy-driven engineering governance and development-management framework. It helps developers and coding agents establish repository-owned philosophies, preserve decisions, plan deliberate changes, enforce selected policies and verify actual evidence.

## Start here

This checkout prepares Stavel 0.4.0 (unpublished). With Node >=20.19.0, build and install the qualified local package:

~~~sh
npm run build
npm pack
npm install --global ./worklogiq-stavel-0.4.0.tgz
stavel init --target /path/to/project --agent codex,claude-code --save-selection
~~~

See [installation](docs/public/installation.guide.md) for checkout builds, local package testing and optional project dependencies, and the [0.4.0 release notes](docs/public/release-0-4-0.overview.md) for changes and upgrade boundaries.

Choose codex, claude-code or both. Init asks project questions, offers a preview and ensures selected complete skills in your user home. Saved choices work across repositories; no project dependency is added. [Skill setup](docs/public/skill-installation.guide.md) also works before repository adoption.

## Philosophy and configuration

Adopt repository-hosted normative documents and selectable enforcement profiles through the [philosophy pack workflow](docs/internal/dev/philosophy-packs.guide.md). Packs retain immutable identities, offline inspection, explicit updates and checked recovery. Consumers own applicable conventions and local adaptations.

One authoritative configuration starts at `.stavel-config/stavel.config.json`, with cohesive taxonomy, tooling, workflow, philosophies and decisions topics. The [configuration guide](docs/public/configuration.guide.md) covers pinned full adoption and lightweight tooling-only usage. Recommended new adoption enables metadata/lifecycle/encoding and documentation-impact assessment; typed filenames and technology-specific rules are explicit choices.

## Daily use

In your agent, invoke `/stavel` in Claude Code, or `$stavel` / a selected `@stavel` skill mention in Codex. See [skill invocation](docs/public/skill-installation.guide.md#invoke-the-installed-skill).

~~~sh
stavel status --target /path/to/project
stavel doctor --target /path/to/project
stavel help --json
~~~

[Daily workflows](docs/public/workflows.guide.md) covers idea capture, source-backed status and delivery; the [CLI contract](docs/public/framework-cli.contract.md) defines exact options and preservation/refusal behavior. After upgrading the npm package, run `stavel update` to refresh saved managed skills from that distribution. This also works outside an adopted repository; it does not migrate repository policy or upgrade a project dependency. See [skill setup](docs/public/skill-installation.guide.md).

## Recommended workflow

For substantial work, use this route through the [agent workflows](docs/internal/process/prompts/index.md):

```mermaid
flowchart LR
    Idea[IDEA] --> Design[DESIGN]
    Task["TASK"] --> Design
    Explore[EXPLORE] --> Design
    Design --> Plan[PLAN]
    Plan --> Execute[EXECUTE]
    Execute --> Review["REVIEW / CLOSE"]
```

TASK captures actionable outcomes and acceptance, or promotes an existing idea while preserving identity. REVIEW verifies results and closes work; CLOSE labels that outcome. Small changes can take a shorter [proportional path](docs/internal/process/development-lifecycle.policy.md).

## Guides and contributions

- [Public documentation](docs/public/index.md)
- [Configuration](docs/public/configuration.guide.md)
- [Troubleshooting](docs/public/troubleshooting.guide.md)
- [Contributing](CONTRIBUTING.md)

Version [0.4.0](VERSION). Licensed under [MIT](LICENSE). Instructions and structural checks support review; they do not prove application correctness or agent compliance.
