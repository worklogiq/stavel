# Install the Stavel skill

<!-- mdcomposer:meta
title: "Install the Stavel skill"
kind: "guide"
state: "accepted"
audience: "public"
owner: "repository-maintainer"
updated: "2026-12-02"
acceptance: "user:2026-11-25:framework-v02-implementation"
-->

The agent skill routes bootstrap, adoption, migration, scoped implementation and evidence review. It reads the adopted project's instructions and canonical owners first. It neither grants authorization nor replaces accepted repository policy.

## Managed setup before adoption

Use the installed CLI, or replace stavel below with `node /path/to/stavel/dist/stavel.cli.cjs` from a built checkout:

~~~sh
stavel skills inspect --agent codex,claude-code
stavel skills install --agent codex,claude-code --save-selection --preview --json > /path/to/skills-plan.json
stavel skills install --plan /path/to/skills-plan.json
stavel skills inspect
~~~

Windows PowerShell 5.1 writes UTF-16LE with `>`, while retained JSON plans require UTF-8 (a UTF-8 BOM is supported). For these preview/update examples, use an existing output directory and save with:

~~~powershell
stavel skills install --agent codex --preview --json | Set-Content -Encoding utf8 -LiteralPath C:\temp\skills-plan.json
stavel skills install --plan C:\temp\skills-plan.json --dry-run --json
~~~

Select codex, claude-code or both. User scope is the default and does not require repository adoption. `--agent` selects only this invocation; `--save-selection` explicitly remembers the choice for later operations. Without explicit or saved hosts, inspect returns input-required (exit 2); interactive mutation asks, while JSON/noninteractive mutation also exits 2. Preview and dry-run never save choices or install files. Other mutation commands apply by default.

The managed destinations relative to the selected user home are `.agents/skills/stavel` and `.claude/skills/stavel`. Saved policy is `.stavel/skills.config.json`; ownership receipts are `.stavel/skills/HOST.receipt.json`. `--user-home PATH` selects an alternate user anchor for an isolated installation. It does not change where a running host looks for skills.

For deliberate project-local placement:

~~~sh
stavel skills install --scope project --target /path/to/project --agent claude-code --save-selection
stavel skills inspect --scope project --target /path/to/project
~~~

Project scope cannot be combined with `--user-home`. It stores relative project identity and does not adopt the repository, install npm dependencies or download an agent. Combined repository setup instead uses `stavel init --target PATH --agent codex --save-selection`, with `--skill-scope project` when desired. Init ensures missing selected skills and preserves ready ones; it reports stale/modified/foreign installations rather than overwriting them.

## Explicit updates and preserving removal

After upgrading the CLI package, refresh the previously selected managed skills from that executing distribution:

~~~sh
npm install --global @worklogiq/stavel@latest
stavel update
~~~

`stavel update` is the top-level form of `stavel skills update`; both call the same managed operation. It works outside an adopted repository and reuses saved user-scoped hosts and destinations. With no saved selection, choose hosts explicitly with `--agent` or answer the supported selection prompt; `--json` and `--non-interactive` never prompt and return exit 2 when selection is missing. It does not install another npm package, upgrade a project dependency or migrate a repository's pinned baseline, documents, templates, work state or Git policy.

For an explicit checkout source, first build it, then run `node dist/stavel.cli.cjs update`. Add `--source-root PATH` only to deliberately select another complete distribution. The result identifies the selected source path, package version and content fingerprint; successful mutation results also identify installed versions. Updating disk files does not establish that an already running host has reloaded or invoked the new skill.

Use preview or dry-run before applying when desired; both are read-only. Existing managed command forms remain supported:

~~~sh
stavel skills ensure
stavel update --preview --json > /path/to/skills-update.json
stavel update --plan /path/to/skills-update.json
stavel skills remove --agent codex --preview
~~~

Ensure installs missing bundles and refuses stale bytes. Explicit update detects changed export content even at the same package version; it preserves unrelated additions and refuses edited owned files or new-asset collisions. An older selected package requires the update-only `--allow-downgrade` choice. For project scope, use `stavel update --scope project --target PATH`; this reads the saved selections in that project anchor and leaves user-scoped skills untouched. Update does not scan other homes or select previously unselected hosts automatically.

Remove applies only when explicitly invoked without preview/dry-run. It removes unchanged owned files and reports retained edits/additions. A manual export, unknown receipt or unrelated same-name skill is not silently adopted as managed ownership. Preserve the installation and ownership evidence. For a manual folder without a managed receipt, deliberately move the complete folder aside before a fresh managed install if that is your chosen migration. Diagnose unknown receipts and active journals instead of deleting them to suppress a refusal. No force-overwrite or automatic legacy takeover is provided.

No npm install/update/uninstall hook installs or removes skills. Uninstalling the npm CLI leaves separately managed complete skills and their matching bundled runtimes available while Node remains installed. Removing a skill can remove that bundled runtime; use another compatible CLI if recovery is needed.

## Recovery and verification

Retain the original sealed plan and reported journal after a partial failure. Managed recovery can also load the exact wrapper retained in a newer journal, using an explicit anchor:

~~~sh
stavel skills resume --user-home /path/to/selected-home --journal .stavel/journals/CHILD_PLAN_ID.json
stavel skills rollback --scope project --target /path/to/project --journal .stavel/journals/CHILD_PLAN_ID.json
~~~

Choose the recovery direction appropriate to that recorded operation and replace the journal placeholder with the actual reported path. Older journals need the retained `--plan FILE`. Recovery preview checks identity only; actual transition and intervening-edit checks occur during recovery. Use the [CLI contract](framework-cli.contract.md#managed-local-skills) for exact failure output and recovery limits. Repository initialization can have a completed repository child and an interrupted skill child; recover the named owner rather than blindly rerunning a generic migration.

Managed inspect establishes byte/receipt readiness, not host discovery or successful model invocation. Use the host's supported reload and skill-selection mechanism, check for duplicate personal/project/plugin copies, and verify a representative request in that host. Other plugin/enterprise copies and their precedence are unverified. A complete reference and runnable bundled tool are necessary evidence, but do not certify the host follows the workflow.

## Choose a tool runtime on Windows

Use `Get-Command stavel, stavel.cmd, npm.cmd, node.exe -All`,
`Get-ExecutionPolicy -List` and
`Get-AuthenticodeSignature -LiteralPath (Get-Command stavel.ps1).Source`
before running a shim. Check the actual path, publisher and runtime.
An unsigned PowerShell shim can fail before Stavel starts. Keep policy intact.
Where permitted, use the verified absolute path to the native command wrapper.
Check for an adjacent node.exe that the wrapper may select.

For projects pinned to older Node, keep a supported tool runtime and package
prefix outside the project. With trusted absolute paths, run
`& $toolNode --version`, then `& $toolNode $entry --version` and
`& $toolNode $entry help`. Select the package's dist/stavel.cli.cjs or a
complete exported skill's scripts/stavel.cli.cjs. Keep the matching runtime
sibling alongside it. This leaves project dependencies, lockfiles and PATH
alone. A missing executable requires a separately provisioned runtime.
Stop if no permitted route exists. See [skill startup](#windows-codex-runtime-startup).

## Windows Codex runtime startup

A native Windows trial with Node 20.19.6 and Codex CLI 0.171.0-alpha.13.2 hit `EPERM` while Node inspected a profile ancestor, before Stavel ran. A trivial script and the npm-installed profile CLI/shim failed; one real outside-profile prefix worked. The tested default `C:\nvm4w\nodejs` linked into the profile, so publication or an outside-looking path alone was not a demonstrated fix.

The preferred measured alternative for that setup is an explicit Node 24.23.0 invocation. It ran the same trivial script and complete managed profile-path bundle without the symlink flag; bundled rules returned exit 0 and 15 IDs:

~~~powershell
& '<selected Node 24.23.0>/node.exe' '<selected complete skill>/scripts/stavel.cli.cjs' rules list
~~~

The tested Node 20.19.6 runtime also succeeded with this per-command fallback, using the exact selected complete skill:

~~~powershell
node --preserve-symlinks-main '<selected complete skill>/scripts/stavel.cli.cjs' rules list
~~~

The [Node 20 flag](https://nodejs.org/download/release/v20.19.6/docs/api/cli.html#--preserve-symlinks-main) changes main-module path resolution, not permissions. Preserve the [Codex Windows sandbox](https://learn.chatgpt.com/docs/windows/windows-sandbox). Both results are version/path-specific, not a universal Node 20/24 or NVM fix. Neither route required global NODE_OPTIONS, an automatic runtime switch or ACL changes.

Actual project-skill discovery, SKILL/EXECUTE reads and bundled execution passed. The staged managed user copy was not discovered through child HOME/USERPROFILE overrides; the real legacy user copy remained separate. Project evidence does not qualify managed-user loading, other hosts or general same-name precedence.

## Manual complete export

For an unmanaged installation or another host with compatible skill support, export the complete folder and choose that host's supported location yourself:

~~~sh
node dist/stavel.cli.cjs export-skill --output /path/to/skills/stavel --dry-run
node dist/stavel.cli.cjs export-skill --output /path/to/skills/stavel
~~~

The source SKILL.md is an export input; copying it alone does not supply the runnable tools or references. The export includes canonical portable documents, questions/defaults, profile examples and tools, without another checkout or an implicit network installation. Manual export has no managed ownership receipt or automatic refresh, and refuses differing destination content. Only Codex and Claude Code currently have managed adapters; this route does not claim integration with every agent.

Use the packaged script through node scripts/stavel.cli.cjs. Installing a skill and adopting its framework into a project are separate choices. The framework asks applicable naming, taxonomy, tooling and project questions through native Q&A when available or grouped conversation otherwise. It gathers all answers and obtains alignment before generating target files.

## Invoke the installed skill

In Claude Code, type `/stavel` followed by the request, for example `/stavel EXPLORE this repository's adoption choices`. The installed `stavel/SKILL.md` provides the native skill command; a separate `.claude/commands/stavel.md` is unnecessary. See [Claude Code's skill invocation documentation](https://code.claude.com/docs/en/skills).

In Codex, use `$stavel`, or select `@stavel` in clients that expose skill mentions. The exported Codex default prompt uses `$stavel`. These are agent-input forms; run `stavel <command>` in a terminal for the deterministic CLI. Invocation syntax does not establish which same-name copy a host selected; inspect the chosen skill path when qualifying an installation.

Example Codex requests:

- Use $stavel to adopt this workflow while preserving our existing instruction files and document owners.
- Use $stavel to migrate this repository to the presented default taxonomy after resolving the project decisions.
- Use $stavel to review this implementation against its required mechanism and actual evidence.

The skill loads references progressively. Ordinary coding does not require installation, and adopting documents does not reconfigure internal application workers. See the [CLI contract](framework-cli.contract.md). Validate actual exported behavior after relocation; frontmatter or structural validation alone does not establish behavioral effectiveness.


A verified empty directory tree at the selected skill destination is installable, including empty directories retained after clean managed removal. Installation does not delete those directories first. Any remaining file, including hidden or ignored content, keeps a receiptless tree foreign; symbolic links and junctions refuse. Use explicit managed removal/update/recovery rather than deleting ownership evidence by hand.
