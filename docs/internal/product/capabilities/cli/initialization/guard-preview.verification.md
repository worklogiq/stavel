# Guard recovery preview investigation

<!-- mdcomposer:meta
title: "Guard recovery preview investigation"
kind: verification
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-31
-->

The independent report of false dry-run forwarding is confirmed by actual recovery in
disposable Git repositories on 0.5.0. Both preview invocations below **change local Git
configuration**. Until corrected, use only the documented `--dry-run` preflight for guard
recovery. Keep the [explicit controls decision](git-guard-controls.decision.md) intact.

## Subject and observation

Windows with Git 2.51.0.windows.1 exercised the checkout bundle at `8829d54`, the installed
published npm package and a separate complete skill exported from that package. Ubuntu 22.04
under WSL with Git 2.34.1 exercised the installed package using the Linux Node executable
and native temporary storage. Node was 20.19.6. The three Windows launchers and the Linux
invocation used CLI SHA-256 `dbafa3aeba63919c06f6c3c890fdadf6104ddf60767ab6bcd0b08da9d848dc95`.
Matching runtime SHA-256 `1956e7356c8731d5872cf73745f85539473d4f48187621067633cb0e21070b82`.

| Real fixture operation | Exit and reported state | Observed effect |
| --- | --- | --- |
| Pending resume, preview | 0, active, changed true | Replaced Git config with hooksPath selection, consumed pending locks |
| Active rollback, preview | 0, rolled-back, changed true | Restored preactivation Git config and removed both hooks, bundle and ownership record |
| Pending resume, dry run | 0, not-activated, changed false, dryRun true | No observed writer call or snapshot delta |
| Active rollback, dry run | 0, rolled-back, changed false, dryRun true | No observed writer call or snapshot delta. State describes projected outcome |
| Unflagged resume then rollback | 0 each, active then rolled-back | Same changes as the unsafe preview pair |

With the Windows npm launcher, repeat each operation in JSON mode on a fresh installation
fixture. Each of these observations held for both subcommands.

| Options | Outcome |
| --- | --- |
| --preview --json | Mutation still occurred with exit 0 |
| --dry-run --preview --json | Safe preflight, exit 0 |
| --apply --dry-run --json | Safe preflight, exit 0 |
| --apply --preview --json | Conflict before writes, exit 1 with plain stderr and empty stdout |

The initial WSL control using the package on the mounted Windows filesystem returned no
unique receipt. Exclude that incomplete setup from the observations. With a fresh fixture,
a native copy of the same package and an explicit setup-success assertion, all six Linux
operations above reproduced. Windows recorded eight mutation-related API calls on resume
and 17 on rollback for both previews and normal execution. Linux recorded nine and 18
respectively, including chmod on the config lock. The counts include nested opens.

## Reproduction protocol

1. Never point these probes at a working checkout. For every launcher create two new Git
   repositories without commits, each with isolated user home, temporary storage, no system
   Git config and empty global configuration. Seed an unrelated file. Set fixture-only
   `stavel.config.json` schemaVersion 1 with workflow.gitProtection enabled, protectedBranches
   containing main and hooksPath set to `.stavel-hooks`.
2. Follow the interruption test in `src/git-guard/activation.service.test.ts`. In a child
   process use the published package's `planGitGuardInstallation` with its physical hook
   bundle path and fixture-only alignment. Call `applyPlan` on the assets. Interrupt the
   rename to the fixture's `.git/config` immediately before it occurs. Require an activation
   incomplete error and real receipt, owned assets, config lock and writer lock. Exit the
   setup process before recovery. Never synthesize a receipt or edit a lock.
3. Launch the actual CLI under Node with closed input. In fixture one run hooks resume
   with preview, then hooks rollback with preview. In fixture two run each command with
   dry-run immediately before running it unflagged. Use explicit --target for every call.
   Check stdout, stderr, exit, actual Git bytes, assets, permissions and lock transitions.
4. Preload an observer in the command process. Log mutating Node filesystem calls before
   delegating unchanged, including create, write-open, rename, chmod and unlink. Record
   child commands. Keep logs outside the three measured trees. Compare sorted entry names,
   mode bits and SHA-256 of all files including Git metadata, home, fixture temporary files
   and journals before and after every probe. Require identical user data and policy.
   The observer is bounded to the selected APIs. Subprocess internals and OS-level writes
   require separate tracing for complete syscall coverage.

## Correction boundary

The argument parser retains separate flags. `src/cli/hooks.cli.ts` computes a combined
read-only selection for enable and disable, but forwards only dry-run for resume and rollback.
`src/git-guard/recovery.service.ts` correctly returns before acquiring the recovery lock when
dryRun is true. Keep receipt validation, stale-writer checks, preimage checks and permission
handling there. The adapter must either honor preview before writer selection or reject it
with an actionable preflight alternative. Test valid pending and active states, tampered
receipts and intervening edits. A refusal in a repository without a receipt proves nothing
about the successful recovery branch.

## Corrected candidate

The [guard regression tests](../../../../../../src/cli/hooks-preview.cli.test.ts)
exercise an interrupted activation for resume and rollback, plus rollback of an active
installation. All three cases passed for the source build, extracted package, isolated
installation and relocated skill on Windows and Linux. See the
[matching launcher identity](../migration/preview-safety.verification.md#corrected-candidate).

For each case the five preflights and two refusal controls preserved the fixture with no
observed mutation attempts. The unflagged control changed Git state. Two concurrent
Windows trials encountered live-writer refusals after the setup process exited. The
same fixtures passed serially without changing deadlines or lock checks. PID reuse is
a possible explanation. A live-writer refusal does not count as a successful preflight.

After another Windows conflict during setup, the regression fixture installs active
guards directly. For interrupted cases it runs the real installer and launcher in
separate sequential Node workers. Each worker exits before the next begins, while
the process identity remains stable. No lock, receipt, PID or production check is
overridden. All three scenarios passed again on Windows and Linux. The separate
process trials above remain evidence for recovery across process boundaries.
