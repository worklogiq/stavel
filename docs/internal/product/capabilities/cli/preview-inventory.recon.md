# Preview and dry-run command inventory

<!-- mdcomposer:meta
title: "Preview and dry-run command inventory"
kind: recon
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-31
-->

This is a source audit of 0.5.0 at `8829d54` for the [preview safety task](../../../tasks/task-prevent-mutations-under-expl-68fe5cc14fd76f1c9a15557f4462bdfb.recon.md). It describes reachable behavior with valid inputs and sufficient authority. The findings below trace calls and do not count as behavioral reproductions. Extra spellings accepted by the dispatcher are included for safety coverage without promising support.

## How to read the inventory

- P means `--preview`, D means `--dry-run`, A means `--apply`. A positional `apply` selects an operation independently of A. Approval means `--approve DIGEST`.
- A plan shows proposed changes. A preflight also exercises service validation with writes disabled. A refusal stops the operation. An ignored flag provides no protection.
- Adapter names below resolve under `src/cli/` with suffix `.cli.ts` unless another directory is shown. Service paths are relative to `src/`.

## Parsing and dispatch

1. `stavel.runCli` handles version forms (`--version`, `-v`, `--v`), `rules list` and delegated `docs` separately. Version and rule listing require exact arguments. Documentation uses a different parser.
2. `arguments.parse` consumes the command first, then an immediate non-option subcommand for the families below. `task promote` takes precedence over positional idea or task text. Options before a required subcommand do not move it into place. A leading P or D is no global mode. Bare flags enter a set, so repeats collapse. Assigned boolean forms such as `--preview=true` fail. Both `--name=--preview` and `--name --preview` fail with a missing value. Embedded text like `--name=example--preview` remains data.
3. Approval is restricted to `config edit|activate`, `review close`, `tracking import|reserve|apply|recover` and `migrate resume|rollback`. Duplicate approval fails. A saved plan, receipt, instruction or digest can satisfy a writer's prerequisites independently of P and D.
4. Philosophies, initialization help, managed skills (including `update`), general help, changes, capabilities and context dispatch before the common A + P refusal. Each needs its own checks. After that refusal, A + D is still possible. P + D sets both flags. A + P + D fails wherever A + P fails.
5. `--json` and `--non-interactive` suppress the normal terminal question path. Neither disables writes. Scope selection may ask before a command checks options, or return input-required with exit 2. Ordinary refusals use stderr and exit 1 even in JSON mode. Context selection errors use 2. Successful previews generally exit 0, while reports may return findings or incomplete status.

The **shared plan path** is `stavel.applyOrPreview`. It binds configuration inputs and provenance. Without A the result is the reviewed plan, including with P, D or both. A calls `applyPlan` with `dryRun` equal to D. In `migration/migration.service.ts`, dry execution returns after preflight before repository changes, journal creation or Git guard activation. The following tables identify callers and exceptions.

## Positional writers with lost intent

| Route and adapter | Flag handling | Reachable effects and boundary |
| --- | --- | --- |
| `apply`, `migrate apply` in repository | A unnecessary. P ignored. D alone, P + D and A + D preflight. | Reads `--plan`, checks any target binding and passes D alone to `applyPlan`. P alone can apply files, journal changes and planned Git activation. |
| `migrate resume`, `migrate rollback` and bare `resume`, `rollback` in repository | P, D and P + D ignored. A + D also reaches recovery. Only prefixed forms accept approval. | `--journal` selects `resumeMigration` or `rollbackMigration`. Approval is routed to change review or issue import. Neither call receives a dry mode. Recovery can acquire locks, change files and advance the journal. |
| `hooks resume`, `hooks rollback` in hooks | P ignored. D protects with or without P or A where accepted. | Optional plan identity and activation checks precede `recoverGitGuardInstallation` in `git-guard/recovery.service.ts`. Only D reaches its early return before installation, restoration or recovery updates. |
| `export-skill` and `migrate export-skill` in repository | P ignored. D protects alone, with P or with A. | `exportSkill` in `export/export.service.ts` receives D alone. With P alone the output tree can be populated. |

The extra routes arise because repository dispatch substitutes the subcommand for `migrate` and otherwise uses the top-level verb. A guard keyed only by advertised two-word forms would miss bare recovery. A guard keyed only by A would miss all four rows.

## Setup, configuration and maintenance

| Route and adapter | Validation and normal effect | Explicit preview boundary |
| --- | --- | --- |
| `init` in initialization/init and initialization/init-rendering | Guided scope, answers and skills may require input. Setup may apply after alignment. Includes preset, reset and retained plan paths. | P or D returns before application consent. Session persistence is off during alignment. `applyInitOrchestration` preflights both repository and skill children with dry mode before any reset or application. D exposes preflight detail. |
| `plan`, `bootstrap`, `adopt`, `migrate`, `migrate plan`, `migrate bootstrap`, `migrate adopt` in repository | Complete answers feed `createPlan` and `augmentGitGuardPlan`. The prefix forces migration mode. | All output a plan, even with A alone. P and D add no application pass. |
| `navigation`, `migrate navigation` in repository | A refused. Save and review separately. | P yields the normal plan. D preflights a returned plan via `applyPlan`. |
| `hooks enable`, `hooks disable` in hooks | Exactly one of `--local` and `--repo`. Direct local Git configuration or repository policy changes. | P or D reaches `setLocalGitGuards` in `git-guard/controls.service.ts` as dry mode or returns repository plan with dry `applyPlan`. |
| `skills install`, `ensure`, `update`, `remove` and top-level `update` in managed-skills/managed-skills | Resolved choices can apply directly. A conflicts with P or D. | P shows plan. D preflights `applyManagedSkills`. Retained plans preflight for either flag. No selection persistence on preview. |
| `skills resume`, `skills rollback` in managed-skills/managed-skills | Recovery can change managed files and journal. | P or D takes the identity check path in `managed-skills/recovery.service.ts` before generic recovery. |
| `philosophies adopt`, `philosophies update` in philosophies | Default plan. A + P refused. D requires A. | P returns plan. A + D forwards dry mode to `applyPlan`. Acquisition has a separate effect below. |
| `philosophies inspect`, `status`, `resume`, `rollback` in philosophies | Inspection can acquire explicitly. Status compares supplied data. Recovery checks journal then calls generic recovery. | Adapter allowlists reject P and D before recovery or acquisition. |
| `config edit` in config-edit | Interactive alignment can preview. Application requires answers, A and approval together. | P returns proposal before the edit writer. D refused. |
| `config activate` in workspace | Without approval reports status. A or D requires approval. | With approval the service receives dry mode when A is absent or D is present. P cannot accompany A. |
| `doctor`, including `--repair`, in doctor | Diagnoses first. May ask to preview and then apply. Headless A needs an instruction for repair. | P requests plan and skips application question. D alone may only diagnose or ask to show a plan. On repair D returns dry `applyPlan` before consent or writes. |
| `lint baseline`, including `--tighten`, in lint | Plans a baseline change. | Shared plan path. |

**Separate acquisition effect.** In philosophies, explicit `--acquire` with planning P can warn, fetch and populate an external cache via `acquirePhilosophySource` before returning the target plan. D conflicts with acquisition. This is a documented source selection effect in [the CLI contract](../../../../public/framework-cli.contract.md), distinct from applying a target plan. The approved patch refuses P plus acquisition before Git access. Retain explicit acquisition without P and test cache and target independently. Use an isolated fake source and cache.

## Work and documentation

| Route and adapter | Validation and normal effect | Explicit preview boundary |
| --- | --- | --- |
| `idea`, `task`, `defect` in capture | Resolved local capture can apply directly. Missing setup or decisions can require input. | P shows a plan. D preflights and returns before automatic application. |
| `task promote` in capture and `work archive` in workspace | Build repository changes from selected inputs. | Shared plan path. Saved migration plans use positional repository apply. |
| `work associate` in workspace | A applies the association plan. | P shows proposal. D preflights via `applyWorkPlan` even without A. |
| `work create`, `update`, `migrate` in work-mutation | Default plan. A applies. | P or D without A shows plan. A + D forwards dry mode to `applyWorkPlan`. |
| `work complete`, `work apply`, `work recover` in work-mutation | Direct completion rejects A. Positional apply and recovery select writers directly. | P or D reaches the dry branch in `work/application.service.ts` before work locks, application or recovery writes. |
| `work legacy-interpret` in workspace | Interpretation only. | P supported. D and A refused. |
| `artifacts plan` in workspace | Discovery-only input cannot apply. | Plan returned without A. Applicable plans with A use shared plan path. |
| `packet plan`, `update`, `archive`, `vibe`, `migrate`, `supersede` in workspace | Build packet plans, including transition checks on update. | Shared plan path. `packet close` checks closure only. |
| `docs compose`, `index`, `include`, `embed`, `metadata init`, `plan`, `apply` in docs-transport | Allowlisted delegation to bundled MDComposer. Authoring can write output. Plan normally prints JSON and can save `--output-plan`. Positional apply reads `--plan`. | Delegate rejects P and A. D or delegate-only `-n` bypasses `applyChanges`, including plan output. Check named outputs as well as in-place files. |

Documentation JSON and planning transport can create private temporary spools outside the project. Verify cleanup separately from target writer attempts. The transport excludes acquisition, private commands and refresh. `docs lint links|metadata|all` reads only and rejects D.

## Provider, release and review operations

| Route and adapter | Validation and normal effect | Explicit preview boundary |
| --- | --- | --- |
| `tracking`, `tracking prepare` in tracking | Local draft preparation unless explicit prepare selects an operation or A. | Draft output only. Test the second dispatch below separately. |
| `tracking references`, `tracking reconcile` in tracking | Prepare local repository changes. | Shared plan path. |
| `tracking discover` including `--local`, `compare`, `import` in tracking | Discovery and comparison are reads. Import requires A and approval for `applyIssueImport`. | P accepted for `planIssueImport` only. D rejected. |
| `tracking export` in issue-export | A refused. Preview can consult provider. | Calls `previewIssueExport`. D refused throughout issue-export. |
| `tracking reserve`, `tracking apply` in issue-export | A and approval required for `reserveIssueExport` or `applyIssueExport`. Local operation state and provider submission are separate effects. | P alone lacks A. A + P refused. D refused. |
| `tracking prepare --operation` or `tracking prepare --apply` in issue-export | `prepareIssueExport` requires A without approval. Operation and input conflict. | P cannot satisfy A. D refused. |
| `tracking recover --operation` in issue-export | A requires approval. | Without A, including P, `recoverIssueExport` receives no approval control. D refused. |
| `changes review`, `changes adopt` in changes | Review requires input and exactly one of P or A. A invokes `applyChangeReview`. Adoption requires P and exactly one of ID or all. | P returns review or adoption proposal. D refused by local validation. |
| `review close` in review | A and approval together select `applyCheckedClose`. | Default or P returns a preview. D refused. |

Read-only provider calls can still occur during planning. Test with a qualified fake host and count provider writes separately from local ledger writes. No digest, interactive answer or JSON switch should convert a preview into consent.

## Remaining dispatch coverage

The following have no application branch. Their own query validators can reject unsupported options. Acceptance of an unused flag on a read path is insufficient evidence about its sibling writers.

- General help, `status`, `context`, `capabilities list|inspect`, `inspect`, `questions`, `verify`, `check` and the four repository queries under `migrate`.
- `hooks` or `hooks inspect`, `skills` or `skills inspect`, `philosophies list|resolve`, `config explain|status` and `lint` including staged inspection.
- `work` or `work list`, `work review|associations|legacy-inventory|legacy-preview`, `artifacts` or `artifacts list`, `packet read` including diagnosis, and `packet close`.
- `changes`, `changes explain`, `changes history`, `review status` and `review pr` including requested review. Their local read allowlists exclude P and D.

The separate `git-hook.cli.ts` executable selects pre-commit or pre-push enforcement. Guard installation and recovery are reached through the application and hooks routes above.
