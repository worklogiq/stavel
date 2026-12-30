# Stavel

<!-- mdcomposer:meta
title: "Stavel"
kind: overview
state: active
audience: public
owner: repository-maintainer
updated: 2026-12-28
-->

Stavel helps you and your coding agents work from the same engineering principles. Keep your team's guidance in the repository, use it to plan changes, and check that the results match what you agreed to build.

## Start here

With Node.js 20.19 or newer, install Stavel from npm and run setup in the repository you want to use:

~~~sh
npm install --global @worklogiq/stavel
cd /path/to/your/project
stavel init --target . --agent codex
~~~

Setup asks about your repository and shows a preview before applying changes. Use `--agent claude-code` for Claude Code, or `--agent codex,claude-code` for both.

Open your agent in the project and try `$stavel EXPLORE Help me understand how this repository is organized` in Codex, or use `/stavel` in Claude Code.

Stavel is still pre-release and breaking changes may occur. If setup stops working after an upgrade, run `stavel doctor --target .` or ask your agent to run it. Doctor reports findings and can preview a repair for supported installation issues. [Troubleshooting guide](docs/public/troubleshooting.guide.md)

For changes on main, [build the checkout](docs/public/installation.guide.md#build-the-checkout). The registry package, a checkout build and an independently installed skill can differ even when their version labels match. Check the help from the runtime you use.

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

TASK captures actionable outcomes and acceptance, or promotes an existing idea while preserving identity. A passing requested REVIEW finishes the TASK unless read-only. To mark it done directly, run `stavel work complete --id TASK_ID`. [Outstanding checks stay visible](docs/public/workflows.guide.md#finish-a-native-task). Small changes can take a shorter [proportional path](docs/internal/process/development-lifecycle.policy.md).

## Guides and contributions

- [Installation and updates](docs/public/installation.guide.md)
- [Daily workflows](docs/public/workflows.guide.md)
- [Configuration](docs/public/configuration.guide.md)
- [Adopt a team's philosophy pack](docs/internal/dev/philosophy-packs.guide.md)
- [Contributing](CONTRIBUTING.md)

## Navigate the source checkout

Start with [the documentation map](docs/README.md) for the owner map, `src/README.md` for an implementation change and `scripts/README.md` for build or test failures. The [examples](examples/README.md) illustrate consumer workflows. Use `tools/README.md` for the pinned build input. These source paths describe this checkout. Installed users can start with the [public index](docs/public/index.md).

Licensed under [MIT](LICENSE).
