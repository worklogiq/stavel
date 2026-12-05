# Public onboarding implementation verification

<!-- mdcomposer:meta
title: "Public onboarding implementation verification"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-02
-->

Completed the authorized public documentation implementation against the delivered CLI, without treating pending host invocation or publication as completed. This record qualifies the documentation work and focused checks below; it does not close canonical execution packets or replace final integrated package qualification.

## Result

README now starts with an actual local-artifact global installation and combined init example, selecting either or both supported hosts and explaining saved user choices without adding a project dependency. Its recommended workflow Mermaid block is byte-identical to the previous actual provisional package (SHA-256 `2da58dd50b6fbcd33345feb43a364429678a3fd933bc618d2e22cc298a354989`). CONTRIBUTING stays concise and identifies portable-content changes as inputs requiring package/export verification.

The public installation, skill-installation, configuration, workflow, troubleshooting and index owners now explain delivered behavior: pre-adoption managed setup; combined init; explicit persisted selection; user/project scope and distinct init/skills flags; alternate-home limits; aligned headless answers and retained compound preview; explicit updates after CLI installation; same-version changes; preserving removal; manual/foreign ownership refusal; per-child journals/recovery; baseline preservation; and installed-byte readiness versus host discovery/invocation. Registry publication is described as preparation, with current local artifact routes. Manual export remains supported separately from managed ownership. No force takeover, npm hook, implicit download, automatic baseline upgrade or host acceptance is claimed.

CLI init/skills help was checked and already describes these supported flags and boundaries; no help-code, service, test, package declaration, configuration or catalog change was needed. Existing CLI contract and portable navigation source were retained. The only edited catalogued source is the skill-installation guide; its links remain within the portable CLI contract, avoiding publisher-only links in an exported skill.

## Checks actually run

The ignored helper `.stavel/runtime/public-onboarding.verify.mjs` retained commands, outputs and all eight edited-file hashes in `.stavel/runtime/public-onboarding.verification.json`.

| Check | Result |
| --- | --- |
| `node dist/stavel.cli.cjs init --help` | Exit 0; reviewed supported scope, selection, preview/apply, headless, journal and partial-outcome behavior. |
| `node dist/stavel.cli.cjs skills --help` and `skills update --help` | Exit 0; reviewed supported operations, explicit update, alternate anchors, retained plans, ownership and recovery limits. |
| `node dist/mdcomposer.cli.cjs lint all --root .` with eight explicit edited README/contribution/public-guide inputs and `--json` | Exit 0, `ok: true`, no link/heading/metadata/audience diagnostics. |
| README Mermaid comparison against the actual previously installed provisional package | Exact block bytes match. |
| `git diff --check -- README.md CONTRIBUTING.md docs/public` | Exit 0; no whitespace errors. Existing CRLF-to-LF notices are not evidence normalization or source changes. |

Command examples were reconciled with actual adapter/service behavior and the already executed [current packed init trial](current-packed-init.verification.md). The new prose does not relabel that historical artifact as containing these later edits. No application commands, host commands, npm installation or real-user-home mutation was performed for this documentation pass. Heavy/integrated tests remain the parent's serialized integration responsibility, rather than being claimed from this focused lint/help review.

## Frozen documentation inputs

| File | SHA-256 |
| --- | --- |
| `README.md` | `3bd9a534388c04c7f75827d2ce10736b0e40601fb2be20bfc8f7cf9b343bfd9e` |
| `CONTRIBUTING.md` | `3245e56f5d8896ed2b22d3f80e54f83fd1ccf8b851fbb4ff274776b8909a9e55` |
| `docs/public/index.md` | `829dd7688e39d7076ab3ad90a59861bfaf20f3832bc52fa92b0f3637b861ba59` |
| `docs/public/installation.guide.md` | `df0615405fe0893ad21c0da3244ac78a43d192a68553ea6fcdde7fcb76aa7487` |
| `docs/public/configuration.guide.md` | `c2ff1cafd1ebc64e8d179b134e924be1e3d42a8bb7b8bb73a90086e2bfa05202` |
| `docs/public/workflows.guide.md` | `520e72e9caa1d7eda1d3000935e02b35384a562fa98b37ffed647b8f4e4e9cd1` |
| `docs/public/troubleshooting.guide.md` | `f448e980ce1d9ea1cc51bbc99e860b8fcd8338000852bf59993bc30460afd36c` |
| `docs/public/skill-installation.guide.md` | `f5a23fc76c37cf7720bf7854c0b8ab3dff3fcb8f3bf420abed0560a83b5973a2` |

The last file is the affected portable catalog source and target, replacing previous artifact bytes `b654870e3a72c2d0d925ba1a07ab3d38cf1595367bbac72122572c9706a4da96`. This changes complete managed skill output even without a package version change. The catalog itself remains `1fb2940f6f46b2b460298c6573565327f5908c97f1a03051240bc05229705a12`; the checked built CLI remains `03a1a8b2b267cbb142f1a3054217e4d901fc2d236d36842b44eff2db0372f9f8`. Final package/export qualification must bind these later source bytes rather than the previous provisional tarball. No closed evidence, pinned design source, canonical packet state or host acceptance record was edited.
