# Install and start using Stavel

<!-- mdcomposer:meta
title: "Install and start using Stavel"
kind: guide
state: active
audience: public
owner: repository-maintainer
updated: 2026-12-04
-->

The selected next package is stavel, version 0.2.0. Its [package declaration](../../package.json) requires Node >=20.19.0. Publication is blocked because npm rejected `stavel` as too similar to `save`; 0.2.0 is not available from the registry. Use a built checkout or local package artifact for testing. The existing registry release remains `@worklogiq/stavel@0.1.0`, unchanged and not deprecated. See the [0.2.0 release notes](release-0-2-0.overview.md) for changes and upgrade boundaries.

## Install the exact published version globally

The following registry command is for use after publication succeeds; it currently returns not found:

~~~sh
npm install --global stavel@0.2.0
stavel --help
~~~

This makes Stavel available across repositories without adding a project dependency. Keep npm's global executable directory on PATH. To deliberately pin that published version in a project instead, use `npm install --save-dev stavel@0.2.0` and invoke that project's installed runtime. Neither route installs skills through an npm hook; choose standalone skill setup or combined init below.

## Move from the earlier scoped package

Stavel 0.2.0 selects the npm name `stavel`, currently blocked by npm's name validation. The earlier `@worklogiq/stavel` package remains unchanged. Its deprecation and the migration steps below will apply only after a replacement is successfully published and verified; do not remove a working installation to install a currently unavailable package. npm deprecation does not automatically redirect downloads. The CLI command and installed skill name remain `stavel`.

For an existing global installation, remove the old package before installing the new one so their shared executable name does not conflict:

~~~sh
npm uninstall --global @worklogiq/stavel
npm install --global stavel@0.2.0
stavel --version
~~~

For a deliberately project-pinned installation, remove the old dependency with `npm uninstall --save-dev @worklogiq/stavel`, then install `stavel@0.2.0` with `--save-dev`. Your adopted repository configuration and pinned framework baseline remain unchanged. Inspect the installed skill and explicitly preview its update using the new CLI.

## Build the checkout

In the Stavel checkout:

~~~sh
npm ci
npm run build
node dist/stavel.cli.cjs --help
~~~

The lockfile includes the build dependency snapshot used by this checkout; no sibling repository is needed. Contributor tests and checks belong in [CONTRIBUTING](../../CONTRIBUTING.md).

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
npm install --global /path/to/stavel-0.2.0.tgz
stavel --help
~~~

Use the filename actually returned by npm pack. The npm global executable directory must be on PATH. A global installation makes the command usable from multiple repositories and does not add a dependency to those projects.

Teams that deliberately want a project-pinned tool can install the artifact as a devDependency instead:

~~~sh
npm install --save-dev /path/to/stavel-0.2.0.tgz
node node_modules/stavel/dist/stavel.cli.cjs --help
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
npm install --global stavel@0.2.0
stavel skills inspect
stavel skills update --preview --json > /path/to/skill-update.json
stavel skills update --plan /path/to/skill-update.json
~~~

Select the exact intended version or local artifact for later updates. These commands reuse saved user choices; pass `--agent` when you have not saved them, or the explicit project-scope options for a project installation. `init` and `skills ensure` install missing skills and preserve ready bundles; they refuse stale ones and direct you to explicit update. Updated CLI/skill bytes do not upgrade an adopted baseline, reset configuration, templates or work records, or accept agent behavior.

The [skill guide](skill-installation.guide.md) covers standalone setup before adoption, preserving removal, manual export and host verification. Selected Git guards can be installed through aligned init. Their scope and recovery are separate from skill ownership.

After adoption, use [daily workflows](workflows.guide.md), inspect [configuration](configuration.guide.md), or follow [troubleshooting](troubleshooting.guide.md). Global CLI/skill updates must preserve a repository's selected configuration and pinned baseline; baseline upgrades use the explicit supported migration route.
