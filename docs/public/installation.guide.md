# Install and start using Stavel

<!-- mdcomposer:meta
title: "Install and start using Stavel"
kind: guide
state: active
audience: public
owner: repository-maintainer
updated: "2026-12-24"
-->

Stavel requires Node.js 20.19 or newer. Install from npm for everyday use, or use a local package when testing checkout changes. Stavel is still pre-release and breaking changes may occur. If an installation has trouble after an upgrade, use `stavel doctor` to diagnose it and preview any supported repair. [Troubleshooting guide](troubleshooting.guide.md)

## Windows launchers

Use Node.js 20.19.0 or newer. Check `node --version` and `Get-Command stavel -All` in PowerShell. If policy blocks the npm-generated unsigned PowerShell shim, use `stavel.cmd --help` and `npm.cmd` where permitted. For a local install use `node ./node_modules/@worklogiq/stavel/dist/stavel.cli.cjs --help`. Keep execution policy intact. Node 16 is unsupported and can fail before diagnostics. See [Windows troubleshooting](troubleshooting.guide.md) for sandbox-specific startup failures.

## Linked Git worktrees

Guard inspection of linked worktrees needs `git worktree list --porcelain -z`. Git 2.34.1 lacks this option and refuses the check. Git 2.39.5 passed the linked-worktree tests. Use a compatible Git before initializing or upgrading a linked worktree. Leave hooks and their ownership records intact.

## Install from npm

With npm's global executable directory on your PATH, run:

~~~sh
npm install --global @worklogiq/stavel
stavel --help
~~~

This makes Stavel available across repositories. Teams that want to pin a version can install it as a project dev dependency and invoke that project's installed runtime. Use [repository setup](#initialize-the-actual-repository) or [standalone skill setup](skill-installation.guide.md) to install the skill for your agent.

For PowerShell command resolution, denied shims or a project pinned to older Node, [choose a separate tool runtime](skill-installation.guide.md#choose-a-tool-runtime-on-windows).

## Build the checkout

In the Stavel checkout:

~~~sh
npm ci
npm run build
node dist/stavel.cli.cjs --help
~~~

Stavel bundles Markdown processing. Building this checkout uses npm ci with the exact public development dependency `@worklogiq/mdcomposer@0.2.0`. No sibling checkout, vendor archive or separate runtime installation is needed. On an integrity failure, check the trusted lockfile and registry artifact before rebuilding. See [CONTRIBUTING](../../CONTRIBUTING.md) for source checks.

Run the built command from another repository by using its full path:

~~~sh
node /path/to/stavel/dist/stavel.cli.cjs init --target /path/to/project
node /path/to/stavel/dist/stavel.cli.cjs status --target /path/to/project
~~~

Replace the example paths. Quote paths containing spaces, especially when invoking the CLI from PowerShell. An exported skill instead supplies node scripts/stavel.cli.cjs within its own installation.

## Use a locally packed package globally

After building the checkout, create an artifact and install that file:

~~~sh
npm pack
npm install --global /path/to/worklogiq-stavel-VERSION.tgz
stavel --help
~~~

Use the filename actually returned by npm pack. The npm global executable directory must be on PATH. A global installation makes the command usable from multiple repositories and does not add a dependency to those projects.

Teams that deliberately want a project-pinned tool can install the artifact as a devDependency instead:

~~~sh
npm install --save-dev /path/to/worklogiq-stavel-VERSION.tgz
node node_modules/@worklogiq/stavel/dist/stavel.cli.cjs --help
~~~

This is a separate project choice. Invoking a global command does not automatically switch it to that local runtime. Do not use an implicit download as a substitute for a missing selected project version.

## Initialize the actual repository

Run init in the target repository or pass --target. Select the agents you use and explicitly save that choice if you want to reuse it across repositories:

~~~sh
stavel init --target /path/to/project --agent codex,claude-code --save-selection
stavel init --target /path/to/another-project
~~~

Choose codex, claude-code or both; neither host is selected implicitly. Init asks unresolved project questions, offers a concrete preview, and ensures the selected complete skills. User skill scope is the default, so the saved personal selection can serve multiple repositories. It neither installs an agent nor adds a project npm dependency. CLI installation alone does not set up skills: no npm lifecycle hook changes them, including when npm scripts are disabled.

For repository-local skills, explicitly use `init --skill-scope project --agent codex --target /path/to/project`. Standalone skills commands use `--scope project` instead. An alternate user anchor uses `--user-home /path/to/isolated-home` and cannot be combined with project skill scope. These anchors control placement; they do not configure the agent application's own home or prove it discovers that location.

Healthy repeat initialization recognizes installed or validated manual adoption and preserves matching skills. Missing selected skills are planned for installation; stale/modified/foreign skills receive specific findings rather than an automatic update or reset. Both repository and skill children preflight before application, then run in that order. Separate journals preserve truthful partial outcomes if a later child fails.

For headless automation, first resolve the applicable questions and supply an aligned answers file. Its starting shape is below; replace example facts, add any other applicable answers, and set useDefaults/confirmed only after the user actually selects those choices:

~~~json
{
  "useDefaults": true,
  "answers": {
    "project.name": "Example project",
    "project.intent": "Preserve our decisions through reviewable delivery.",
    "source.languages": ["typescript"],
    "verification.commands": "npm test",
    "product.audience": "Project contributors",
    "product.scope": "This repository's application",
    "product.outcomes": "Traceable changes and verified results"
  },
  "alignment": {
    "confirmed": true,
    "instruction": "user:actual-approved-setup-instruction"
  }
}
~~~

Do not invent alignment or treat the example's toolchain as required. The questions command below identifies the current repository's additional choices. Then retain and preflight the compound preview:

~~~sh
stavel init --target /path/to/project --answers /path/to/reviewed-answers.json --agent codex --save-selection --preview --json > /path/to/init-plan.json
stavel init --plan /path/to/init-plan.json --dry-run --json
stavel init --plan /path/to/init-plan.json --json
~~~

In Windows PowerShell 5.1, `>` writes UTF-16LE; retained JSON plans must be UTF-8 (a UTF-8 BOM is supported). Use `Set-Content -Encoding utf8 -LiteralPath` instead of the shell redirection examples in this guide, with an existing output directory:

~~~powershell
stavel init --target C:\projects\example --answers C:\temp\answers.json --agent codex --preview --json | Set-Content -Encoding utf8 -LiteralPath C:\temp\init-plan.json
stavel init --plan C:\temp\init-plan.json --dry-run --json
~~~

Keep answer/plan files outside the target while preparing it. The complete preview binds both roots and choices; retain it intact. `--json` never waits for answers: unresolved choices exit 2. A fresh headless answers-file operation requires `--apply` to mutate; explicit `--name` plus `--answers` compatibility automation and a retained `--plan` apply by default. Preview/dry-run always remain read-only. See the [combined init contract](framework-cli.contract.md#combined-repository-and-selected-skill-initialization) for the answers and result boundaries.

For read-only preparation from the checkout:

~~~sh
node /path/to/stavel/dist/stavel.cli.cjs inspect --target /path/to/project --track existing
node /path/to/stavel/dist/stavel.cli.cjs questions --target /path/to/project --track existing
~~~

The agent resolves naming, owners, tooling and other applicable decisions with the user. Actual prior choices count; silence and a preselected option do not establish alignment. [Adoption](../internal/dev/framework-adoption.guide.md), [bootstrap](../internal/dev/bootstrap.guide.md) and [migration](../internal/dev/repository-migration.guide.md) explain their different routes.

## Update the CLI and selected skills

Install the selected CLI into the same deliberate global or local location, then inspect and explicitly update the selected skills using that runtime:

~~~sh
npm install --global @worklogiq/stavel@latest
stavel skills inspect
stavel skills update --preview --json > /path/to/skill-update.json
stavel skills update --plan /path/to/skill-update.json
~~~

Select the exact intended version or local artifact for later updates. These commands reuse saved user choices; pass `--agent` when you have not saved them, or the explicit project-scope options for a project installation. `init` and `skills ensure` install missing skills and preserve ready bundles; they refuse stale ones and direct you to explicit update. Updated CLI/skill bytes do not upgrade an adopted baseline, reset configuration, templates or work records, or accept agent behavior.

The [skill guide](skill-installation.guide.md) covers standalone setup before adoption, preserving removal, manual export and host verification. Selected Git guards can be installed through aligned init. Their scope and recovery are separate from skill ownership.

After adoption, use [daily workflows](workflows.guide.md), inspect [configuration](configuration.guide.md), or follow [troubleshooting](troubleshooting.guide.md). Global CLI/skill updates must preserve a repository's selected configuration and pinned baseline; baseline upgrades use the explicit supported migration route.
