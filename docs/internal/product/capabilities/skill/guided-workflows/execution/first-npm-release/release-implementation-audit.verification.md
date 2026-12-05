# Remaining release implementation audit

<!-- mdcomposer:meta
title: "Remaining release implementation audit"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-02
-->

PASS for this bounded implementation audit and focused correction, following the owner's instruction to continue preparation for publication. One concrete source-resolution defect was reproduced and corrected with the integration owner's prior approval. The scoped endpoint is complete; final integrated suites/candidate acceptance remain separately owned. This audit does not alter canonical packet state, pinned designs or closed evidence.

## Actual remaining scope

Canonical blocks currently identify two in-progress slices, `skill-03-host-entrypoints` and original `INIT-01`, and seven planned slices: `skill-05-release-evidence`, `INIT-04`, `onb-04`, `onb-05`, `rel-02`, `rel-03` and `rel-04`. These are nine execution slices, distinct from capability work items. The [coordination plan](first-npm-release.execution-plan.md) links their source owners.

| Slices | Remaining responsibility observed in the actual checks |
| --- | --- |
| skill-03 / skill-05 | Selected-host discovery/loading, same-name resolution, explicit invocation and matching bundled runtime attribution; final feature-artifact lifecycle qualification and source/evidence handoff. CLI setup, ownership, complete bundles and explicit refresh/removal already exist. |
| INIT-01 / INIT-04 | Original upstream host-acceptance gate, then exact init artifact/host/public-route qualification. Both init routes and compound preflight/preservation/recovery already exist and have reviewed integrated evidence. |
| onb-04 / onb-05 | Qualify actual completed feature evidence, walk public guidance against its final provisional artifact and supported host behavior, and hand off public-document/artifact identities. |
| rel-02 / rel-03 | Select real support/version/channel/dependency/publishing inputs; qualify upstream closure; freeze one source/artifact; execute the declared matrix and exact-candidate command/host/public-guide checks. |
| rel-04 | Separately authorized publication of the reviewed identity, followed by clean registry inspection/install verification. Readiness preparation does not grant publication authority. |

No additional TASK workflow, issue provider, website, automatic update, npm hook or broad reconstruction feature is required by these selected slices. Their planned states alone are not evidence that product implementation is absent. Conversely, prior successful CLI/package suites do not satisfy actual host invocation or the final selected-candidate gates.

## Reproduced local-runtime source defect

The accepted [managed baseline](../../../../cli/skill-export/managed-skill-baseline.decision.md) requires the deliberately invoked local runtime and the standalone/global runtime to use their own matching assets. Skill-03 check 4 explicitly refuses silent fallback or mismatched asset combinations for a missing/incompatible local selection.

[Distribution resolution](../../../../../../../../src/distribution/distribution.service.ts) currently tries module-relative roots, an argv-relative standalone root and finally `process.cwd()`. An explicitly supplied missing `--source-root` already refuses correctly. However, an incomplete installed local package with no catalog is not treated as an authoritative failed selection: execution can continue into the caller's valid Stavel checkout and borrow its complete assets.

The bounded actual subprocess reproduction copied the accepted built CLI into a fresh owned `intentional local consumer/node_modules/@worklogiq/stavel/dist` fixture, with a package identity/version `@worklogiq/stavel@9.9.9` and `VERSION` 9.9.9 but no framework assets. Running that exact local CLI from the valid source checkout with `skills inspect --agent codex --user-home <absent-owned-fixture> --json` returned exit 0, `state: inspected`, `sourceRoot` equal to the unrelated caller checkout and framework version 0.1.0. This is a deliberately broken installation challenge, not an actual published 9.9.9 package or evidence about npm resolution.

The original and copied CLI both hash to `03a1a8b2b267cbb142f1a3054217e4d901fc2d236d36842b44eff2db0372f9f8`. The selected user root remained absent. This establishes an implementation gap in default source ownership, without suggesting that intact prior packed installations failed.

The same five-command harness confirms explicit missing-source inspection and dry-run exit 1, headless unresolved selection exits 2 without waiting, and standalone skill help exits 0 even with unavailable assets. All selected user roots remain absent. The helper is `.stavel/runtime/release-readiness-audit.mjs`; raw command arrays, exits, elapsed times and stdout/stderr hashes are in `.stavel/runtime/release-readiness-audit/summary.json` and its sibling transcripts. The fresh fixture is `C:/Users/steve/AppData/Local/Temp/stavel-release-audit-uG0uyY`; it changes no real installation or agent home.

## Delivered correction and focused evidence

With the integration owner's approval, default resolution now binds the shipped `dist` runtime or source `src` module to its own parent, and a standalone `scripts` runtime to its own embedded `assets/framework`. Other bundled development consumers use their nearest matching Stavel package ancestor. It no longer searches the caller's cwd, argv or an unrelated enclosing distribution. An earlier embedded candidate cannot bypass a selected npm runtime's incomplete own assets. Explicit `sourceRoot` remains an intentional override. The supported fixed layouts are already defined by the build/export owners; copying a naked runtime into an arbitrary unrelated layout now requires an explicit complete source instead of guessing. This preserves relocatable packages/standalone exports and test bundles without maintaining cwd-dependent behavior.

Three new [colocated behavioral tests](../../../../../../../../src/distribution/distribution.service.test.ts) run the actual built CLI and both CJS/ESM API formats. Fifteen damaged-package cases cover missing catalog, absent/malformed/foreign metadata and misleading valid embedded assets while the caller has a valid unrelated checkout. They refuse and preserve complete source file hashes/mtimes and the absent selected user root. Intact relocated package selection, explicit overrides from an incomplete runtime, and complete/broken standalone ownership also pass. Controlled minimal export fixtures qualify source ownership; they do not claim a model executed their deliberately small auxiliary runtime payload.

The coordinated `npm run build` passed. The combined resolver/package run passed 11/11 cases, zero failures/skips, in 19150.1155 ms. It includes the existing offline packed install/export and both API rule tests, plus the independently authored legal-input build regression's twelve real missing/empty notice subprocess checks. The reviewer inspected that separate build change: all three required legal inputs resolve/read/nonempty-check before output creation, and failures preserve absent/prior output bytes plus file/directory mtimes. No actionable review finding remains there.

Focused logs and summary are `.stavel/runtime/release-readiness-audit/focused-tests.stdout.log`, `focused-tests.stderr.log` and `focused-tests.summary.json`; the executing harness is `.stavel/runtime/run-release-audit-focus.mjs`. A separate post-fix counterpart retains four raw CLI inspect/dry-run and CJS/ESM API calls at `release-readiness-audit/after/summary.json`, its exact executed helper and sibling transcripts. All four exit 1 with unchanged owned fixture file/hash/mtime snapshots and absent selected home. The original successful-but-wrong pre-fix receipt remains untouched.

| Qualified source/output | SHA-256 |
| --- | --- |
| `src/distribution.service.ts` | `a6392b85cc9e2fd70f53a2a7bb91a5ec1cae35f379d92d5f8bcfc3cd972e827c` |
| `src/distribution.service.test.ts` | `29a3198e8fb45220968140ec11fef10a6da775d4cc346c23454a4b688cac0b39` |
| Rebuilt CLI | `e1421718bcc125d3d3e0ec8af28f025302469f3870f5e9572b970c3993f80221` |
| Rebuilt CJS API | `cf05bd4ad715a0d20cfb793670e82f20980ed38591ce76dcc51de7c7dab106b8` |
| Rebuilt ESM API | `a1f0ec1c3421ed0886a8e64a402ad2118218d834f3c57b34223800efcfd11d04` |

Required host checks are unchanged. Source hashes establish these bytes, not publisher authenticity or acceptance of future artifacts.

## Other inspected boundaries

Source inspection covered managed CLI/service, export assembly and complete standalone fallback, distribution resolution, top-level CLI routing, build/package scripts, the CI workflow and their defining tests. Explicit `--source-root` limits automatic candidates; complete export verification binds catalog/runtime/notices and refuses missing/tampered bytes. Managed install/ensure does not refresh stale content; user/project roots, ownership receipts, residual preservation and journal-bound recovery retain their reviewed owners. The package defines no install/postinstall host mutation and no production npm dependencies; optional local installation remains deliberate. The CI file defines eight OS/Node cells but contains no publishing step. Configuration is not an observed matrix pass.

The [continued platform result](continued-platforms.verification.md) and [current provisional packed trial](current-packed-init.verification.md) remain valid evidence for their exact historical identities. A new source correction requires a new build/candidate identity and proportionate integration verification; their closed records must not be rewritten to imply they tested future code.

Actual successful selected-host runtime execution, managed user-scope loading and each host's same-name selection still require their own real acceptance observations. The earlier native Codex resource load followed by sandbox `EPERM` is partial evidence, not a framework-runtime pass. Final CI, release inputs, authenticated access, registry availability and concrete publication authority are external or qualification gates; they are not product defects that can be fixed by adding an unrelated feature.

## Public example review and handoff

The reviewer inspected final README, contribution, installation, skill, configuration, workflows, troubleshooting and CLI examples against the actual adapter. No unsupported option or route was found. One Windows documentation portability issue was reported to the integration owner without editing frozen public files: native `> plan.json` on the actual Windows PowerShell 5.1.26100.9818 writes UTF-16LE, while the supported JSON reader expects UTF-8 with optional BOM. An actual `skills --help --json` redirection produced `FF-FE-7B-00`; the actual API reader refused it. Saving the same native JSON through `Set-Content -Encoding utf8 -LiteralPath FILE` parsed successfully. POSIX-shell examples remain valid; the recommendation is an explicit PowerShell saving note, not an unrelated parser expansion. The owned receipt is `.stavel/runtime/release-readiness-audit/powershell-redirection.json`; no real plan or installation was modified.

The shared build lane is released. The integration owner owns final serialized full tests, structural checks, public-note reconciliation and source/artifact freezing. No further product gap was identified within this bounded audit. Continue the original host/public/candidate gates with actual observations; this scoped complete record is not a blanket release-ready verdict.
