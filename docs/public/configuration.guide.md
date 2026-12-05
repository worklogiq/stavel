# Configure Stavel for a repository

<!-- mdcomposer:meta
title: "Configure Stavel for a repository"
kind: guide
state: active
audience: public
owner: repository-maintainer
updated: 2026-12-02
-->

Repository policy describes this project's choices. Package defaults, installed skill bytes, repository configuration and work state are separate. The [configuration contract](../internal/dev/configuration.contract.md) owns exact schemas, composition and provenance.

## Find effective choices

Use the current CLI:

~~~sh
stavel config explain --target /path/to/project
stavel help --json --target /path/to/project
~~~

From a built checkout, replace stavel with node /path/to/stavel/dist/stavel.cli.cjs. These are read-only queries. They expose selected configuration and provenance; they do not repair or migrate it.

The committed directory representation starts at .stavel-config/stavel.config.json. It references the pinned baseline and actual topic files, such as taxonomy, tooling and workflow. Root stavel.config.json remains supported. Two active homes conflict; use the supported aligned migration route rather than deleting one and guessing which values mattered.

## Keep skill selection separate

Personal skill choices live beneath the selected user home in `.stavel/skills.config.json`, with ownership receipts under `.stavel/skills/`. They are not the repository's committed configuration or baseline pin. Explicit project skill scope stores those records beneath the selected project instead. Configure them through supported commands:

~~~sh
stavel skills inspect --agent codex,claude-code
stavel skills install --agent codex --save-selection
stavel skills inspect
stavel skills inspect --scope project --target /path/to/project --agent claude-code
~~~

An explicit `--agent` does not persist policy unless `--save-selection` is selected. User scope is the default; standalone skills use `--scope project --target PATH`, while init uses `--skill-scope project`. `--user-home PATH` selects an alternate user anchor, not a project scope or agent runtime setting. See [skill setup](skill-installation.guide.md).

Keep source ownership distinct from installed-byte readiness and host discovery. A newer CLI or explicit skill update may refresh packaged references/runtime; it does not replace a committed baseline, project templates, instructions or active work. General help and work status do not silently inspect or repair personal skill receipts; use `skills inspect` or init for selected-skill diagnosis.

## Common choices and their owners

| Choice | Meaning and guidance |
| --- | --- |
| Documentation homes, owners and naming | Map current owners and choose documentation naming independently from source naming. [Taxonomy](../internal/process/documentation-taxonomy.policy.md), [naming](../internal/process/naming-conventions.policy.md) |
| Source and test layout | Preserve actual language/repository conventions. A selected policy does not move files or install a toolchain. [Test placement](../internal/dev/test-placement.guide.md) |
| Story output and editable templates | ask, always or never controls PLAN's local story outputs; existing input stories remain valid independently. [Story workflow](../internal/dev/story-workflow.guide.md) |
| Work discovery | workflow.work.registryFile points to the work registry; capability-owned records hold status, mode, blockers and next action. [Status and workflow](workflows.guide.md) |
| Commit convention and guards | Commit-message preferences and selected branch/push protection are distinct. [Commit conventions](../internal/dev/commit-conventions.guide.md), [Git guards](../internal/dev/git-guards.guide.md) |

Objects have defined merge rules and arrays replace their earlier values. Explicit scopes and task amendments have defined provenance; do not guess precedence from the last file edited. The contract specifies stable add/omit/replace amendments and refusal conditions.

## Change policy deliberately

Use the agent-led questions/alignment route when adopting or changing conventions. A passing structural check does not approve a policy or prove agent compliance. Existing accepted local choices stay authoritative within the task's actual authorization.

Package upgrades do not replace the committed baseline pin. A directory-baseline upgrade uses an aligned migrate plan with --upgrade-baseline; inspect the exact preview and dry-run before applying. Legacy root policy requires a supported directory migration before that separable baseline-upgrade path. See the [migration guide](../internal/dev/repository-migration.guide.md) and [CLI contract](framework-cli.contract.md).

Do not reset accepted owners, templates or active work to make a new package version appear initialized. Use [troubleshooting](troubleshooting.guide.md) for conflicting homes, unavailable pinned content and preserved edits.
