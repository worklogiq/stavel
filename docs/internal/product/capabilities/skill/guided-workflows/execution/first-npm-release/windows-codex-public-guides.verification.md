# Windows Codex public guidance verification

<!-- mdcomposer:meta
title: "Windows Codex public guidance verification"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-02
-->

After the eight core/source matrix cells and the separate Git LF repair completed, applied the authorized Windows/Codex guidance to the public troubleshooting and portable skill-installation guides. Earlier completed records and their artifact identities remain unchanged. These later source bytes require their own final export/documentation qualification and Linux integration; they are not claimed as part of the earlier eight-cell snapshot.

The concise notes distinguish an observed Node 20.19.6/Codex 0.171.0-alpha.13.2 main-startup `EPERM lstat` from Stavel application failure, retain the physical default-prefix symlink caveat, and show the tested explicit Node 24.23.0 invocation as the preferred measured alternative. The per-command Node 20 `--preserve-symlinks-main` form remains a measured fallback. Both examples select the exact complete bundled skill runtime without changing a default runtime, global NODE_OPTIONS, filesystem ACLs, trust or sandbox policy. Official Node 20 flag and OpenAI Windows sandbox references are included. Version/path specificity, managed project versus unverified managed-user loading, other-host limits and lack of automatic-precedence acceptance remain explicit.

## Actual evidence reviewed

No host/model calls were repeated in this documentation pass. The ignored `.stavel/runtime/verify-windows-codex-docs.mjs` reads the retained actual receipts and checks:

- Managed profile project discovery returned the exact selected SKILL path. Its actual Node 20 model commands read that SKILL, read the matching EXECUTE reference and ran the exact profile bundled runtime with `--preserve-symlinks-main`; command exits were 0/0/0.
- The same profile bundle under the exact verified Node 24.23.0 executable ran without the symlink flag, with normal-shell and actual workspace-write tool exit 0 and the identical 15 rule IDs. The separate trivial-script control also passed under that exact runtime.
- Both measured bundle invocations bind runtime `e1421718bcc125d3d3e0ec8af28f025302469f3870f5e9572b970c3993f80221` and actual artifact `c4ff554699c260096865e296ec246723aae4f5115cc7716055e67715d48b77c5`. This is historical command evidence; neither its package nor its previous manifest is relabeled as containing the new notes.
- The staged managed user copy was not returned through child HOME/USERPROFILE overrides. Real legacy user discovery remained distinct, and no general automatic same-name precedence was inferred. Existing real-user skill bytes/file timestamps and staged project/home snapshots were preserved in those host trials.

Exact retained source receipts are referenced by `.stavel/runtime/codex-profile-managed-host.latest.json`, `.stavel/runtime/codex-node24-startup.latest.json` and `.stavel/runtime/codex-node24-managed-runtime.latest.json`. The original startup/prefix controls remain referenced by the permission-probe/followup receipts. Raw outputs are retained; model process exit alone was not used as command acceptance.

## Focused checks and final documentation inputs

`node dist/mdcomposer.cli.cjs lint all --root . --input docs/public/troubleshooting.guide.md --input docs/public/skill-installation.guide.md --json` exited 0 with no diagnostics. Actual `node dist/stavel.cli.cjs skills --help` and scoped `git diff --check` exited 0. Both guide files were checked as UTF-8 without CR bytes after the LF repair. Exact commands, outputs, receipt-review results and hashes are retained in `.stavel/runtime/windows-codex-public-guides.verification.json`.

| Final source | SHA-256 |
| --- | --- |
| `docs/public/troubleshooting.guide.md` | `069ed9e0fcf3b010ea6a528edd6f3db12cea67f69d622bb9116272f76f6f0d87` |
| `docs/public/skill-installation.guide.md` (affected portable source/target) | `2c5ac219e634110975e4ac623ff37bec841d53a197498eb36d2fc2deae7443f7` |
| Current catalog, unchanged by this pass | `686a5c096332aac04711ce7f311c10f8361430c21be8fe30430ae5ee99b4b289` |

The catalog's current byte hash reflects the separately verified LF repair, not an asset-selection edit here. No other source, code, tests, package declaration, configuration, README/Mermaid, canonical lifecycle state or closed evidence was edited by this pass. The parent's final Linux run and exact-artifact quick-start/refresh qualification remain separate upcoming checks, with managed-user and Claude authentication limits retained.
