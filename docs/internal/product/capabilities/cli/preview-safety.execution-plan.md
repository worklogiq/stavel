# CLI preview safety implementation plan

<!-- mdcomposer:meta
title: "CLI preview safety implementation plan"
kind: execution-plan
state: draft
audience: internal
owner: repository-maintainer
updated: "2026-12-31"
-->

## Accepted inputs and outcome

The [TASK](../../../tasks/task-prevent-mutations-under-expl-68fe5cc14fd76f1c9a15557f4462bdfb.recon.md)
records the initial investigation. On 2027-01-02 the maintainer approved the
[design](preview-safety.design.md), including refusal of explicit preview with acquisition,
and authorized implementation, independent review and PR preparation. Reconciled the
investigation baseline `8829d54` with integrated main `1f2c10b`. Use the [inventory](preview-inventory.recon.md),
[guard evidence](initialization/guard-preview.verification.md) and
[plan and export evidence](migration/preview-safety.verification.md) as the failing baseline.
Apply [CLI principles](../../../philosophies/cli-tools.philosophy.md),
[security](../../../philosophies/security-and-privacy.philosophy.md),
[verification](../../../philosophies/verification.philosophy.md) and
[service obligations](service-verification.test-plan.md). The invariant applies to explicit
read-only requests even with valid approval and every other precondition satisfied.

## Slices

The CLI integration owner controls
the shared parser, help and command dispatch. Parallelize guard, migration and export fixture
work. Combine tests and their fixes in the same reviewable correction. Do not land a broken
intermediate revision.

1. **Freeze behavior with real controls.** Reconcile the inventory against the actual release
   branch. Add colocated parser and adapter tests and focused process fixtures. Prove the
   fourteen unsafe cases fail the no-effect assertion on 0.5.0. Demonstrate mutation without
   a read-only request in a separate fresh copy of every fixture. Include the unchanged safe
   dry runs and representative existing preview and preflight pairs.
2. **Protect dispatch.** Apply the decision table in `src/cli/arguments.cli.ts` and
   `stavel.cli.ts` before prompts or effectful adapters. Preserve local allowlists and the
   documented `--apply --dry-run` paths. Reject unsupported read-only recovery before
   selecting any writer. Keep the docs delegate separate. Check the coverage list against
   help, dispatch and subcommand maps. Require an unclassified synthetic route to refuse.
3. **Correct forwarding.** In `hooks.cli.ts` and `repository.cli.ts`, forward existing preflight
   for both spellings on the six applicable routes. Keep original flag identity for conflicts.
   No blanket alias on all adapters. Verify the explicitly reviewed acquisition decision.
   Update built-in help, [CLI contract](../../../../public/framework-cli.contract.md),
   [troubleshooting](../../../../public/troubleshooting.guide.md) and
   [guard guidance](../../../dev/git-guards.guide.md) to describe the same flags, exits and
   safe 0.5.0 fallback. Update change guidance under the existing distribution owner without
   activating release offers.
4. **Qualify the assembled patch.** Run the matrix and verify source, built and packed
   boundaries on Windows and Linux. Recheck the full committed diff independently if delivery
   is authorized. Preserve all existing guards, approval and receipt checks. Stop on any
   regression. No new command family, service interface, migration or release automation.

## Acceptance matrix

Use a new repository, user home, Git config and caches for every potentially mutating case.
Forbid network and use recording providers. Prepare inputs with supported operations. Retain
a known-good journal and exact plan for each run. Avoid invalid plans or missing receipts as
positive controls. Every row inherits the common assertions below.

| Fixture and owner | Explicit read-only request | Control or negative case |
| --- | --- | --- |
| Apply and migrate apply with a valid file plan including a guard child | P, D and P+D preflight. No file or Git child writer | No flags apply once. Stale plan refuses without any partial output |
| Interrupted migrate resume and completed migrate rollback, also bare forms | P, D, P+D and A+D refuse 1 with actionable command and flag before recovery or locks | Unflagged resume completes and rollback restores. Repeat with actual approval-dependent journal in an isolated host |
| Interrupted hook activation, both resume and rollback | P, D and P+D preflight with unmodified receipt, hooks, locks, permissions and Git configuration | Without flags complete or restore. Refuse intervening config, foreign hooks or conflicting target |
| Export and migrate export-skill to an absent path | P, D and P+D show preflight without creating a directory | No flags export all assets. Supply valid package source for relocated launcher. Also test refusal without it |
| Init, guided adoption, migration planning and guard enable/disable | Exercise aligned and incomplete input, remembered hosts, reset, explicit scopes and local/repo flags. Preserve plan/preflight output | No real user home. Guard installation, removal and configuration limited to disposable controls |
| Managed install, ensure, update, remove, resume and rollback including update alias | Verify preview against preflight, saved plan and recovery identity checks. No saved selection or journal writes | Explicit fixture action succeeds. Conflict, stale wrapper and unknown additions retain prior behavior |
| Config edit/activation and philosophy operations | Preserve approval checks, P-only proposals and supported A+D. Refuse unsupported recovery/acquisition combinations early | No promotion, pack lock, external cache or Git fetch under a pure preview. Use local fake source for explicit acquisition |
| Work, IDEA, TASK, DEFECT, packet and template operations | Test direct capture and completion separately from plan-returning paths. Check positional apply/recover and approved A+D | No registry, packet, approval, evidence, journal, lease or protected history advancement |
| Markdown, navigation, doctor and lint baseline | Check delegated short and long options, named outputs, generated regions, repair preview and tighten | No authored file, repair, baseline or output plan writes. Verify temporary spools cleaned and delegated errors preserved |
| Tracking, release review and closure | Include prepared provider operation, import, reservation, submission, recovery, local links, changes review/adopt and review close | Valid approvals with P or D never submit, claim, persist or close. Use fake provider and check method calls, payload and receipts |

P denotes preview, D dry-run and A the apply flag. For each applicable row require the
documented read-only result or early unsupported refusal, never silent execution.
Test both flag orders, duplicate flags, subcommand position, `--name=example--preview` as data,
refusal of `--name=--preview` and `--name --preview`,
missing option values, aliases, saved plans, stale approvals, positional apply versus A,
A+P, A+D and all three flags. Repeat with real text, redirected stdin, JSON, noninteractive
and a prompt spy that fails on unexpected interaction. Match exact stdout, stderr, structured
diagnostics and exit status. No prompt grants implicit consent. Test approved and denied
inputs separately so an unrelated failure cannot mask a reachable writer.

Use an ambiguous multi-scope fixture with a recording question port. Require early
refusal without a scope question for `tracking prepare --operation ID` with P or D
and `config edit --dry-run`. Contrast with a valid local tracking draft in a selected scope.
Test approval-bound import and change-review recovery with their real journal identities.

Compare path inventories, byte hashes, permissions and relevant metadata before and after.
Include unrelated canaries, Git config and refs, hook contents, locks, sessions, temporary
outputs, recovery journals, skill homes and provider state. Snapshot comparisons cannot
detect a write followed by restoration. Count attempted effects before they occur with
adapter spies, process-level filesystem and child Git observation and provider call records.
Allow legitimate preflight validation calls. Fail on any attempted protected effect even when denied.
For delegated Markdown JSON and plan output, account separately for the existing private
transport spool. Require confinement outside the target, restricted access and cleanup on
success and failure. Do not exempt writes to named outputs, source caches or repository files.
Include a deliberately writing observer control. Preserve diagnostic evidence without secrets.

## Cross-cutting changes

Keep the [testing convention](../../../philosophies/stavel-testing.philosophy.md). Use focused
`*.test.ts` beside the adapters, API checks beside the entrypoint and distribution checks in
`package.test.ts`. Prefer existing fixtures, parser and real command tests over a new harness.
Compare help to behavior. Do not change native work acceptance, authentication, external
authority, package pins, repository settings or default policy.

## Closure and handoff

Run focused red and green cases, `npm test`, `npm run check`, `git diff --check` and
`npm run pack:check`. Build an offline tarball, verify its inventory and runtime pair, install
to a clean prefix, relocate an exported skill and repeat critical cases outside the checkout.
Compare supported Node versions in existing hosted checks when separately authorized. Require
independent review of exact dispatch coverage, normal operations and falsifiers. A skipped
environment is a gap. A regression or incomplete effect trace blocks a safety release claim.

If integration fails, isolate the failing change and restore reviewed source preimages on
the task branch. Never roll back user repositories or advance existing recovery journals as
part of CI. Withhold the package and document unsafe old behavior. The proposed patch is
eligible for release assessment only after these checks. Versioning, merge, release and publication remain separate decisions.
