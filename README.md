# Stavel

<!-- mdcomposer:meta
title: "Stavel"
kind: overview
state: active
audience: public
owner: repository-maintainer
updated: 2026-12-02
-->

Stavel gives developers and coding agents a repository-owned workflow for preserving decisions, delivering reviewable slices and checking actual evidence.

## Start here

Use a supported Node LTS satisfying package.json (currently >=20.19.0). Install the exact released version globally:

~~~sh
npm install --global @worklogiq/stavel@0.1.0
stavel init --target /path/to/project --agent codex,claude-code --save-selection
~~~

The registry command works after publication. For current candidate testing, replace its install line with `npm install --global /path/to/worklogiq-stavel-0.1.0.tgz`; see [installation](docs/public/installation.guide.md) for building artifacts and optional project dependencies.

Choose codex, claude-code or both. Init asks project questions, offers a preview and ensures selected complete skills in your user home. Saved choices work across repositories; no project dependency is added. [Skill setup](docs/public/skill-installation.guide.md) also works before repository adoption.

## Daily use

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
    Task["TASK (proposed)"] -.-> Design
    Explore[EXPLORE] --> Design
    Design --> Plan[PLAN]
    Plan --> Execute[EXECUTE]
    Execute --> Review["REVIEW / CLOSE"]
```

TASK is proposed. REVIEW verifies results and closes work; CLOSE labels that outcome. Small changes can take a shorter [proportional path](docs/internal/process/development-lifecycle.policy.md).

## Guides and contributions

- [Public documentation](docs/public/index.md)
- [Configuration](docs/public/configuration.guide.md)
- [Troubleshooting](docs/public/troubleshooting.guide.md)
- [Contributing](CONTRIBUTING.md)

Version [0.1.0](VERSION). Licensed under [MIT](LICENSE). Instructions and structural checks support review; they do not prove application correctness or agent compliance.
