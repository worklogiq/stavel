# PowerShell UTF-8 onboarding verification

<!-- mdcomposer:meta
title: "PowerShell UTF-8 onboarding verification"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-02
-->

Added a short Windows PowerShell 5.1 note and concrete `Set-Content -Encoding utf8 -LiteralPath FILE` example to public installation and portable skill-installation guides. PowerShell 5.1's ordinary `>` writes UTF-16LE; retained JSON plans require supported UTF-8, including UTF-8 BOM. The earlier reviewer reproduction is retained in `.stavel/runtime/release-readiness-audit/powershell-redirection.json` with leading bytes `FF-FE-7B-00`. No parser, runtime, package, catalog or configuration change was made for this fix. Prior completed documentation and package records remain unchanged.

After the parent confirmed its public CLI contract paragraph final, the actual current CLI was exercised through Windows PowerShell `5.1.26100.9818`. The ignored script `.stavel/runtime/verify-powershell-utf8.ps1` used an isolated user anchor and unrelated unadopted repository, ran these exact routes, and retained the explicit plan/output files outside both selected roots:

~~~powershell
node CURRENT_CLI skills install --agent codex --user-home ISOLATED_HOME --preview --json | Set-Content -Encoding utf8 -LiteralPath PLAN_FILE
node CURRENT_CLI skills install --plan PLAN_FILE --dry-run --json | Set-Content -Encoding utf8 -LiteralPath DRY_RUN_OUTPUT
~~~

Preview exited 0 in 1.199 seconds, producing a 16,949,949-byte complete sealed wrapper with leading bytes `EF-BB-BF-7B` and SHA-256 `5b19a4529fcb77880d7b7931859ca9ef6db36ddb99e94ab45be3e9cfca5bf991`. Retained-plan dry-run then exited 0 in 1.808 seconds. This is a real current bundled runtime and full source-backed export, not a substituted fixture runtime. The selected user home and both isolated cache anchors remained absent. The unrelated repository retained exactly its original sentinel file, hash and modification time. Only the explicitly saved plan, output and receipt files were created under the owned trial directory.

The raw receipt `.stavel/runtime/powershell-utf8.verification.json` and full files at `C:/Users/steve/AppData/Local/Temp/stavel-ps51-utf8-e791ccb2c587459f9c762125f5e57d38` bind actual PowerShell version, arguments, timings and hashes. Five selected source inputs were checked before and after and remained identical during the two operations.

| Final input | SHA-256 |
| --- | --- |
| `docs/public/installation.guide.md` | `162f2d0b13056fa6a331bf3f92e647ad3734f67dbc231c957186585e97cc2ca2` |
| `docs/public/skill-installation.guide.md` (affected portable source/target) | `1682eea14bb14425ae7f41d7423b1c8998909a8dc8326de162eb06c93ead5133` |
| Parent-finalized `docs/public/framework-cli.contract.md` | `cfec93d511db99cb6b1f9811f61a95fb14b9640be154eadf0f47f99fead5a361` |
| Unchanged catalog | `1fb2940f6f46b2b460298c6573565327f5908c97f1a03051240bc05229705a12` |
| Current built `dist/stavel.cli.cjs` | `e1421718bcc125d3d3e0ec8af28f025302469f3870f5e9572b970c3993f80221` |

`node dist/mdcomposer.cli.cjs lint all --root .` with both explicit guide inputs and `--json` exited 0, returning no diagnostics. Actual `node dist/stavel.cli.cjs skills --help` and scoped `git diff --check` also exited 0. The guide hash changes supersede their earlier frozen inputs for future qualification; historical records are not rewritten. No selected-root installation, host invocation, registry operation, parser broadening or heavy test matrix was performed. Final package/export qualification must bind these later guide bytes.
