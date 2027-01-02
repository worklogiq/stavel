# Migration and skill export preview investigation

<!-- mdcomposer:meta
title: "Migration and skill export preview investigation"
kind: verification
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-31
-->

## Boundary

This is a pre-correction characterization for the [preview safety TASK](../../../../tasks/task-prevent-mutations-under-expl-68fe5cc14fd76f1c9a15557f4462bdfb.recon.md).
The external reviewer supplied adapter observations. The independent trials below invoked
real 0.5.0 processes and actual filesystem services. They changed only disposable data.
Keep the [migration contract](migration.design.md) and the [CLI contract](../../../../../public/framework-cli.contract.md)
as separate requirements. A zero exit code alone is insufficient to establish preflight.

## Reproduction

Use Node 20.19.6 on Windows and Ubuntu 22.04 under WSL. Compare the built checkout launcher,
the installed npm distribution, the extracted 0.5.0 npm tarball and a fresh export of the
installed distribution relocated to another directory before invocation. Verify the archive
against the registry SHA-512 before extracting. The source and npm CLI SHA-256 was
`dbafa3aeba63919c06f6c3c890fdadf6104ddf60767ab6bcd0b08da9d848dc95`.
Both matching runtime siblings had SHA-256
`1956e7356c8731d5872cf73745f85539473d4f48187621067633cb0e21070b82`.
The npm archive SHA-256 was `911992c70360b72c9493984afae3306ccb7edd17feccdb0d10df67893c350a91`.
Keep inputs and execution roots independent of a real adopter. For Linux, copy the published
tree and the built source distribution into the native temporary filesystem before running
the same harness with the Linux Node binary.

1. Use a new temporary target per case with one unrelated `keep.txt`. Set home, temporary
   paths and Git global configuration to isolated locations. Disable system Git configuration,
   close stdin and capture stdout, stderr, exit and timeout. Never point a candidate plan at
   a working checkout. Do not rewrite a plan, receipt or journal.
2. Build an actual plan with `plan --track existing --mode adopt --name Local --target ROOT --answers FILE`.
   Follow the existing adoption preservation fixture with defaults, fixture-only alignment,
   owner Maintainer, project name Local, intent to preserve user preferences, TypeScript,
   verification command npm test and repository-only data ownership. Select no hook
   installation in this fixture. Require planning to succeed without any observed write.
   Save its JSON outside the target. Use `--plan FILE` for both application forms.
3. For resume, exit the **setup** process with code 87 immediately after the first successful
   rename of the durable journal, then start a fresh process with the real applying journal.
   For rollback, allow a normal application to finish first. Attach the original target
   and `--journal .stavel/journals/ID.json` using the returned plan ID. For export use `--output` with
   an absent child of the isolated case folder. Check for the resulting SKILL.md.
4. Preload an observer before loading the CLI. Wrap filesystem writes, open for writing,
   mkdir, rename, unlink, removals, copies, links, mode and timestamp changes, including
   synchronous and promise variants. Log **before** forwarding to the real operation via
   a separate observer file descriptor. Count even a failed or idempotent request.
   Reject writes outside the scratch area. Record child-process requests and deny network
   calls. Compare sorted relative paths, directory entries, modes and file SHA-256 before
   and after each tested invocation. Check the unrelated file separately. Reset observations
   between setup and the tested call. An observer intercepts Node APIs, not every system call.

## Why the routes differ

`src/cli/arguments.cli.ts` stores the two options as independent flags.
`src/cli/stavel.cli.ts` rejects simultaneous apply and preview before repository dispatch.
`src/cli/repository.cli.ts` normalizes migrate to its positional subcommand. The final
repository adapter passes only dry-run to applyPlan and exportSkill. The recovery branch
calls resumeMigration or rollbackMigration with target, journal and possible approval,
without either read-only flag. In `src/migration/migration.service.ts`, the dry-run return
precedes the migration lock and journal. In `src/export/export.service.ts`, the export
writer receives the dry-run setting. Valid inputs distinguish these defects from refusals
caused by absent targets, missing activation or invalid receipts.

## Observations on the published CLI

The 84 matched calls per system comprised five routes in three modes on four surfaces,
three explicit-source exports, six alternate-spelling cases and fifteen flag combinations.
Windows and Linux agreed on exits, changed versus unchanged snapshots and journal states.
Per system, 37 invocations requesting read-only behavior mutated their fixtures and 20
ordinary positive controls wrote successfully. Another 19 exited 0 without writes and
eight refused without writes. The eleven additional Linux controls below bring the total
to 179 measured invocations, excluding setup. Every canary retained its bytes and mode.
In these samples every nonzero write observation coincided with a changed snapshot.

Every row used a valid mutation opportunity. Each of these single-flag and normal calls
exited 0 for the source build, extracted npm archive and installed package on both systems.
A write means both an observed attempt and a changed case snapshot.

| Command | Preview | Dry run | Normal positive control |
| --- | --- | --- | --- |
| apply | Writes | No attempts or drift | Writes |
| migrate apply | Writes | No attempts or drift | Writes |
| migrate resume | Applying to complete | Applying to complete | Applying to complete |
| migrate rollback | Complete to rolled-back | Complete to rolled-back | Complete to rolled-back |
| export-skill | Creates export | No attempts or drift | Creates export |

The four plan and journal routes also matched after relocation. The relocated skill
alone refused self-export for provenance in all three modes, exit 1
with no attempted writes. Supply `--source-root` pointing to the extracted package and
repeat from the relocated launcher. Preview then wrote the complete bundle, dry-run
left the destination absent and normal execution created the bundle. This distinction
matters because an unavailable writer would otherwise hide the defect.

### Other accepted spellings and flag combinations

Exercise these additional forms using the installed package. The repository adapter also
accepts **bare resume and rollback**. Both flags tested separately advanced their journals,
exit 0. **migrate export-skill** wrote the bundle with preview and performed a read-only dry run.
Treat these as observed routes, not an endorsement of undocumented aliases.

| Added flags on the five canonical rows | Observed result |
| --- | --- |
| `--preview --dry-run --json` | Both recovery commands wrote. The two application forms and export stayed read-only. All exited 0 |
| `--dry-run --apply --json` | Same split. Explicit application did not disable an existing dry run but also did not prevent recovery writes |
| `--preview --apply` | All five refused the conflict on stderr with exit 1 and no observed attempt or drift |

Additional Linux controls used the same valid plans and ordinary recovery journals.
With `--json`, an extra `--approve fixture` failed early on both application forms and
export with preview. Recovery with either flag refused an unexpected issue approval.
Recovery also refused preview plus apply with JSON. A flag between migrate and its
subcommand, as in `migrate --preview resume` or `migrate --dry-run rollback`, made
the positional name unexpected. These eleven cases exited 1 without observed attempts
or changed files and emitted text refusals. They establish no protection for genuinely
approved import or change-review recovery. Verify those paths independently before release.

## Required regression boundary

Preserve the documented real dry runs. Reject unsupported read-only recovery requests
before invoking the recovery service. For both application forms and export, either reject
unsupported preview explicitly or deliberately document and test an alias for existing
preflight. Repeat with accepted positional spellings. A conflict must not reach any writer
or prompt. For every read-only case require zero attempted writes, intact recovery state,
unchanged modes, contents and unrelated data. Verify the no-flag case still performs the
requested effect. Keep the observer and service-level spies complementary. Retain a
separate integration test for CLI text, machine-readable responses and exit codes.
## Corrected candidate

The [repository CLI regression tests](../../../../../../src/cli/repository-preview.cli.test.ts)
repeat the eight route controls on Windows and Linux. For each OS the source build, extracted
npm package, isolated installation and relocated skill passed all eight. For the relocated
export tests, supply the extracted package as the explicit source. The negative self-export
control still refuses. The candidate launcher SHA-256 was
`c034a12548563af89e40a8862b258af797393218a40ea385b95bfbf4d50c9929`.

Application and export preflighted without attempts or drift. All four recovery spellings
refused both flags singly and together before the writer. Unflagged controls completed
the corresponding writes. The [dispatcher tests](../../../../../../src/cli/arguments.cli.test.ts)
also exercise change-review approval and the [tracking tests](../../../../../../src/cli/tracking.cli.test.ts)
use an approved import. Test interrupted change review in the process that observed the
failure so PID reuse cannot invalidate the positive control. These results concern the
candidate only. The published 0.5.0 evidence above still applies to older installations.
