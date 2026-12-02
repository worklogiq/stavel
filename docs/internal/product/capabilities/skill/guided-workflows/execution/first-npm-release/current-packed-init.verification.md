# Current packed initialization prequalification

<!-- mdcomposer:meta
title: "Current packed initialization prequalification"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

PASS for this bounded provisional artifact trial. The current package installed globally and as an intentional local development dependency, initialized two unrelated repositories, reused the same explicitly saved Codex and Claude Code user policy, and preserved both repository and skill state during repeats and missing/stale diagnosis. This is independent prequalification, not canonical INIT-04, final release-candidate acceptance, registry publication or actual agent invocation.

## Frozen artifact and environment

The parent packed existing passing-suite build output with `npm pack --ignore-scripts --json --pack-destination <fresh-owned-temporary-directory>`; no rebuild or additional pack was performed by this trial. Packing exited 0 in 3.33 seconds. The artifact contains 412 files, is 9,872,132 bytes, and reports 57,824,630 unpacked bytes. Later execution metadata is outside this historical package identity.

| Input | SHA-256 |
| --- | --- |
| `worklogiq-stavel-0.1.0.tgz` | `900aabb8a9fc85875894f8253e249ad4793cb1262bf5c4b2ea4670970ebfe7b8` |
| Actual globally installed, locally installed and managed bundled `stavel.cli.cjs` | `03a1a8b2b267cbb142f1a3054217e4d901fc2d236d36842b44eff2db0372f9f8` |
| Installed and source `config/assets.catalog.json` | `1fb2940f6f46b2b460298c6573565327f5908c97f1a03051240bc05229705a12` |
| Source `package.json` | `d228b372ff6074496db5478df44274b57f74757ac2cb32cd0bd6c2037b8ed40a` |
| Source `skills/stavel/SKILL.md` | `27d243f0cf51096f029f093e401b949bdf8a5ea816ef4e35513babf97b9fdc37` |

All four source hashes were checked again after completion and matched. The actual installed inventory has 412 files and 93 directories, including LICENSE, nonempty third-party notices, CONTRIBUTING, the portable catalog, skill and public guides; it excludes test files and `.stavel` runtime files. The parent independently retained the npm file inventory and exclusions in `.stavel/runtime/current-packed-artifact.json`.

This ran on native Windows with Node 20.19.6 and npm 10.8.2. Every selected repository, prefix, npm cache, session-cache anchor and user skill home is under the owned temporary trial directory. npm used `--offline --ignore-scripts --no-audit --no-fund`; no registry download, npm hook, real user-home installation or project application command was used. The 240-second per-process developer-harness bound changes no product timeout. The broader completed Windows/Linux suites are recorded separately in [continued platform verification](continued-platforms.verification.md).

## Actual routes and results

The package was installed once with `npm install --global --prefix <prefix> ... <tarball>` and once with `npm install --save-dev --prefix <intentional-local-consumer> ... <tarball>`. The local consumer explicitly declares the exact tarball as its development dependency. Both target repositories remain independent of that consumer.

| Actual command route | Exit | Elapsed |
| --- | --- | --- |
| Offline scripts-disabled global install | 0 | 2.118 s |
| Offline scripts-disabled intentional local install | 0 | 2.021 s |
| Generated global `stavel.cmd --help` entrypoint | 0 | 0.451 s |
| A: `init --target A --answers answers-a.json --agent codex,claude-code --user-home HOME --save-selection --apply --json` | 0 | 152.283 s |
| A repeat: `init --target A --user-home HOME --json` | 0 | 20.990 s |
| B: `init --target B --name "Packed smoke B" --answers answers-b.json --framework-path engineering --user-home HOME --json` | 0 | 23.618 s |
| B repeat: `init --target B --user-home HOME --json` | 0 | 20.835 s |
| `skills inspect --user-home HOME --json` using saved selection | 0 | 0.834 s |
| Managed bundled runtime `status --target B --json`, run from A | 0 | 0.284 s |
| Intentional local installed runtime `status --target B --json` | 0 | 0.268 s |
| Selected missing-skill `init --target A --user-home HOME --preview --json` | 0 | 11.002 s |
| Same-version stale-source `init --target A --source-root CHANGED_SOURCE --user-home HOME --json` | 1, expected refusal | 1.990 s |

A uses the guided answers-file application route; B uses the explicit-name compatibility route. Both return successful combined outcomes. Repeats return `already-initialized`. The non-Git fixtures explicitly select guards disabled through their supplied configuration; no Git assertion or guard mechanism was bypassed. Alignment references the existing user authorization. No requested repository application command is executed.

B's actual receipt declares `framework_path: engineering` and points its index, constitution and profile into that mapped root. Its generated `engineering/index.md` exists. No additional host selection was supplied to B: it read HOME's saved `user` policy selecting `codex` and `claude-code`, with destinations `.agents/skills/stavel` and `.claude/skills/stavel`.

After A's first application, the entire selected home comprised 232 files and 50 directories, including both complete skills, managed receipts, saved selection and transaction records. File size, SHA-256 and modification time plus directory inventory remained identical across A repeat, B first application and B repeat. The final snapshot after all controlled diagnosis checks also matches the original snapshot byte for byte: both snapshot files hash to `254834b75573b54a9e79af6462392d941f66fe19a515f1b444ee4697ae3ce4b5`.

A's 114-file and B's 115-file repository snapshots also remain identical across their repeats and subsequent read-only runtime calls. Neither target contains `package.json` or `node_modules`. Scanning repository files outside local `.stavel` transaction storage and `.git` found no literal or JSON-escaped selected personal home, global prefix or local-consumer path. Committed configuration and instructions retain repository-relative placement; the shared personal selection stays outside both repositories.

Both managed receipts own 114 files and bind source fingerprint `fbdaf57504791cdb584ada26c7f5816055da89a309fd7059f94d32acbb831351` and export-manifest hash `fa9353b94219299ee04c30326c70d149e5bdc9a1529d47a0ac3929d158a8772b`. The Codex receipt hashes to `6ba44ecb17abec2e52d3b858f081b3a81ff3ee57a44290f3bbe7b366194151d5`; the Claude receipt hashes to `9efbf603e35a1eb15fa966466a1376cf6a30a8723ea1aea0dc664ace2b6946fb`. Inspection reports both ready and explicitly retains discovery/invocation as unverified. The EXECUTE reference was read from the actual managed export and the bundled CLI matches the packed installed runtime.

## Preservation probes

For missing diagnosis, the helper explicitly moved the selected Claude destination and its receipt into checked sibling holding paths inside the owned trial directory. It then snapshotted the remaining home and repository. Preview planned zero repository operations and positive missing-skill operations while preserving both snapshots; the fixture was restored in `finally`. This controlled fixture mutation is separate from the zero-write command assertion.

For stale diagnosis, the helper copied the actual complete installed package into a separate owned source directory and appended a marker only to its source `skills/stavel/SKILL.md`, retaining the same version and real bundled runtime. Init returned the expected selected-skills stale finding and exit 1. Both installed skills and the repository—including baseline, instructions, templates and work records—remained unchanged. No update, repair or baseline migration was applied.

## Retained evidence and limits

The ignored helper is `.stavel/runtime/verify-packed-init-prequalification.mjs`; the result is `.stavel/runtime/packed-init-prequalification-results.json` (SHA-256 `334ddc63dbed7c99ac13bca162f9069659ee7ac84a71b1b3e81c94e455e8bcbc`). Supplemental receipt hashes, post-run source comparisons and shim observations are in `.stavel/runtime/packed-init-prequalification-summary.json`. The actual global-shim transcript is `.stavel/runtime/packed-global-shim-help.txt` (SHA-256 `577d4f823a15ba472425f66c847b7b0baf6cf47b499e7a2e8a3a4b091f04ac5b`).

Full stdout/stderr, exact argument arrays, installed inventory, repository snapshots, home snapshots and results are retained at `C:/Users/steve/AppData/Local/Temp/stavel-packed-init-prequal-tfCmWQ`. The tarball is retained at `C:/Users/steve/AppData/Local/Temp/stavel-current-init-proof-ed5834c8b02e47cc8a29f9046933db08/worklogiq-stavel-0.1.0.tgz`.

The preliminary helper attempt at `C:/Users/steve/AppData/Local/Temp/stavel-packed-init-prequal-Zbjt3K` retained two successful npm installs, then stopped because its assertion expected an absolute `file:` dependency string. npm correctly stored an equivalent relative path. The helper was corrected to resolve and verify the exact tarball, and the entire trial reran in a fresh workspace. That failed harness attempt is preserved; no product code, original assertion goal or accepted check was weakened.

This record proves the bounded current-artifact CLI and preservation behavior above. It does not prove agent model invocation, automatic host discovery, registry installation, real user-home replacement, remote CI, final published documentation acceptance or the remaining final candidate matrix. Existing Codex host runtime limitations and absent Claude invocation remain open in their owning records. Later package/source changes require their own artifact identity and proportionate requalification.
