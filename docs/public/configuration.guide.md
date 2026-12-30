# Configure Stavel for a repository

<!-- mdcomposer:meta
title: "Configure Stavel for a repository"
kind: guide
state: active
audience: public
owner: repository-maintainer
updated: "2026-12-09"
-->

Repository policy describes this project's choices. Package defaults, installed skill bytes, repository configuration and work state are separate. The [configuration contract](../internal/dev/configuration.contract.md) owns exact schemas, composition and provenance.

## Find effective choices

Use the current CLI:

~~~sh
stavel config explain --target /path/to/project
stavel help --json --target /path/to/project
~~~

From a built checkout, replace stavel with node /path/to/stavel/dist/stavel.cli.cjs. These are read-only queries. They expose selected configuration and provenance; they do not repair or migrate it.

The committed directory representation starts at .stavel-config/stavel.config.json. Full framework adoption references an explicit checksum-pinned baseline and actual topic files. Taxonomy owns documentation; tooling owns source conventions, rules, testing, exclusions and ratchet policy; workflow owns development preferences and work references; philosophies owns pack/document/profile selections; decisions owns accepted repository choices. The work registry remains separate operational state. Root stavel.config.json remains supported. Two active homes conflict; use the supported aligned migration route rather than deleting one and guessing which values mattered.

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
| Historical stories | PLAN accepts supplied stories and preserves historical records. Native story generation is retired. Legacy ask and never settings do not prompt. An always requirement blocks planning until a reviewed amendment. [Story workflow](../internal/dev/story-workflow.guide.md) |
| Work discovery | Markdown records live under their selected owners. For capability-backed work, workflow.work.registryFile points to the registry and capability records hold status, mode, blockers and next action. [Status and workflow](workflows.guide.md) |
| Commit convention and guards | Commit-message preferences and selected branch/push protection are distinct. [Commit conventions](../internal/dev/commit-conventions.guide.md), [Git guards](../internal/dev/git-guards.guide.md) |

Objects have defined merge rules and arrays replace their earlier values. Explicit scopes and task amendments have defined provenance; do not guess precedence from the last file edited. The contract specifies stable add/omit/replace amendments and refusal conditions.

## Change policy deliberately

Use the agent-led questions/alignment route when adopting or changing conventions. A passing structural check does not approve a policy or prove agent compliance. Existing accepted local choices stay authoritative within the task's actual authorization.

Package upgrades do not replace the committed baseline pin. A directory-baseline upgrade uses an aligned migrate plan with --upgrade-baseline; inspect the exact preview and dry-run before applying. Legacy root policy requires a supported directory migration before that separable baseline-upgrade path. See the [migration guide](../internal/dev/repository-migration.guide.md) and [CLI contract](framework-cli.contract.md).

Do not reset accepted owners, templates or active work to make a new package version appear initialized. Use [troubleshooting](troubleshooting.guide.md) for conflicting homes, unavailable pinned content and preserved edits.

## Canonical enforcement and configuration-only usage

The resolution order is neutral technical settings, selected pinned baseline, accepted selected philosophy profiles, repository topics, applicable scope, and authorized task amendments. Objects merge and arrays replace. Conflicting profile leaves require an explicit repository override. Omitted newly introduced rules stay disabled for existing pins; explicit false or enabled:false remains disabled through incidental definition defaults. `config explain`, `lint` and `check` consume the same effective selection and provenance.

For lightweight tooling, create only `.stavel-config/stavel.config.json` and the referenced topic:

~~~json
{"schemaVersion":1,"topics":{"tooling":"tooling.config.json"}}
~~~

~~~json
{"schemaVersion":1,"source":{"roots":["src"],"extensions":[".py"]},"rules":{"file-length":{"enabled":true,"maxLines":500}}}
~~~

Omitting the baseline selects neutral configuration with no implicitly enabled rules, framework hierarchy, work registry or skill installation. Run `stavel lint`; configuration-only `check` does not require framework routing files. Full adoption uses init and an explicitly selected pinned baseline. Source language detection alone never enables semantic rules.

`stavel.lint.json` is retired in 0.4.0 and refuses with an actionable diagnostic. Reconcile its actual selections into the canonical tooling topic before removing it. Keep reviewed captured debt in the file referenced by `tooling.lint.baseline`, with `ratchet: "no-new-or-worse"`; setting ratchet:false disables that gate without deleting state. Normal lint never captures or widens debt. See [linting](linting.guide.md) for explicit capture and tightening.

Documentation metadata keeps the mdcomposer comment format. `documentation.metadata.requiredFields` selects required fields; `documentation.metadata.acceptedRequires` names the authority-reference field for accepted documents (default `acceptance`, with dotted field paths supported). Presence of a reference does not prove semantic acceptance. Source-language and source-naming choices may be deferred during adoption; explicitly supplied invalid choices still require correction.

Supported root `stavel.config.json` files apply accepted hosted profiles before explicit root fields. Explicit local disabling remains authoritative. Preview, retained-root serialization and directory migration preserve profile ownership, including when a later reviewed profile update enables a previously unselected rule.
