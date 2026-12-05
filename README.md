# Stavel

<!-- mdcomposer:meta
title: "Stavel"
kind: overview
state: active
audience: public
owner: repository-maintainer
updated: 2026-12-04
-->

Stavel gives developers and coding agents a repository-owned workflow for preserving decisions, delivering reviewable slices and checking actual evidence.

## Start here

Stavel 0.2.0 is not published: npm rejected the requested unscoped name `stavel` as too similar to `save`. The existing `@worklogiq/stavel@0.1.0` release remains unchanged. The new name is awaiting resolution under npm's [package-name guidelines](https://docs.npmjs.com/package-name-guidelines/).

To test 0.2.0 locally, use Node satisfying package.json (currently >=20.19.0), build the checkout and install the actual archive returned by npm pack:

~~~sh
npm ci
npm pack
npm install --global /path/to/stavel-0.2.0.tgz
stavel init --target /path/to/project --agent codex,claude-code --save-selection
~~~

See [installation](docs/public/installation.guide.md) for checkout builds, local package testing and optional project dependencies, and the [0.2.0 release notes](docs/public/release-0-2-0.overview.md) for changes and upgrade boundaries.

Choose codex, claude-code or both. Init asks project questions, offers a preview and ensures selected complete skills in your user home. Saved choices work across repositories; no project dependency is added. [Skill setup](docs/public/skill-installation.guide.md) also works before repository adoption.

## Daily use

In your agent, invoke `/stavel` in Claude Code, or `$stavel` / a selected `@stavel` skill mention in Codex. See [skill invocation](docs/public/skill-installation.guide.md#invoke-the-installed-skill).

~~~sh
stavel status --target /path/to/project
stavel doctor --target /path/to/project
stavel help --json
~~~

[Daily workflows](docs/public/workflows.guide.md) covers idea capture, source-backed status and delivery; the [CLI contract](docs/public/framework-cli.contract.md) defines exact options and preservation/refusal behavior. Updating the CLI requires an explicit skill update; see [skill setup](docs/public/skill-installation.guide.md).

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

Version [0.2.0](VERSION). Licensed under [MIT](LICENSE). Instructions and structural checks support review; they do not prove application correctness or agent compliance.
