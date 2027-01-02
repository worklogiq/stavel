# Troubleshoot Stavel

<!-- mdcomposer:meta
title: "Troubleshoot Stavel"
kind: guide
state: active
audience: public
owner: repository-maintainer
updated: "2026-12-09"
-->

Start with read-only evidence. From a checkout, replace stavel below with node /path/to/stavel/dist/stavel.cli.cjs. The [CLI contract](framework-cli.contract.md) owns exact options and exit behavior.

| Symptom | Diagnosis and preserving next step |
| --- | --- |
| Running 0.5.0 or unsure whether preview is safe | Check the actual launcher's version. On published 0.5.0 use only `--dry-run` for plan application, guard recovery and skill export. Neither flag protects migration resume or rollback. Keep the journal and inspect the target without invoking recovery. Acquire philosophy sources separately from offline previews. |
| Migration recovery refuses read-only flags | There is no recovery preflight. Preserve the journal and review the target before deciding whether to authorize actual recovery. See [read-only requests](framework-cli.contract.md#read-only-requests). |
| stavel or Node is unavailable | Check the executable/runtime path and package Node requirement. A source checkout needs npm ci and npm run build; a global local-artifact install needs npm's executable directory on PATH. Quote paths containing spaces. See [installation](installation.guide.md). |
| The CLI selects an ambiguous project | Pass --target /path/to/project explicitly. Human status never prompts; an ambiguous automatic scope exits 2 and identifies candidates. |
| Work looks empty or status fails | Read stavel status --json and stavel work list for findings and sources. A valid empty registry differs from missing/invalid records. Resolve the configured registry/owner path or unsupported schema; do not create a replacement summary or silently initialize the project. |
| The skill is absent | Run stavel skills inspect --agent codex,claude-code for the selected user scope, or add --scope project --target PATH for project placement. Use explicit skills install/ensure or init to ensure a missing complete skill. Installing the npm CLI alone does not install skills. See [skill installation](skill-installation.guide.md). |
| The skill is stale after a CLI update | Use the chosen CLI runtime to prepare stavel skills update --preview --json, retain the complete plan and explicitly apply it with skills update --plan FILE. Init/ensure refuse stale skills instead of updating them. Same-version content changes also count; existing repository pins and work are preserved. |
| Skill bytes are ready but the agent cannot use them | Installed-byte readiness is separate from discovery and invocation. Check the host's supported reload/selection and personal/project/plugin duplicates. An alternate --user-home controls installation placement, not where the agent looks. Host precedence and enterprise/plugin copies remain unverified. |
| A same-name skill has no valid managed receipt | Preserve its complete folder and ownership evidence. Manual/legacy copies and foreign or corrupt receipts refuse managed takeover. A deliberately moved-aside manual folder can be replaced by a fresh managed install; do not delete unknown receipts or active journals merely to suppress a refusal. |
| Init or skills asks which hosts, or JSON exits 2 | Select --agent codex,claude-code for this invocation, optionally --save-selection for later use. Neither host is implicitly selected. JSON/headless init also needs all applicable project answers/alignment; it never waits for terminal input. |
| Root and directory configuration both exist | Inspect stavel config explain. Two active homes refuse; use an aligned configuration-home migration rather than deleting policy or guessing precedence. See [configuration](configuration.guide.md). |
| Init reports incomplete setup | Read the reported domain and children. Doctor diagnoses repository gaps; skills inspect diagnoses selected-skill ownership/readiness. Healthy manual repository adoption does not require inventing an installer receipt. Only apply a concrete supported completion/repair preview; broader semantic reconstruction is not automatic. |
| A destination differs from proposed bytes | Preserve the edit and review the mismatch. Manual export refuses differing content; managed update refreshes unchanged owned content and refuses edited owned files/collisions. Adopted pins, templates and owner records are not reset by a package or skill update. |
| A plan is stale | Inspect current bytes and regenerate the intended preview. Do not edit a sealed plan or discard changed user files to make it apply. Keep saved init previews intact: they contain both repository and managed-skill children, not interchangeable generic plans. |
| Combined init was interrupted | Read each child's state and actual journal. Repository work can already be complete when skills fail; separate roots are separate transactions. Use the named repository migration/guard recovery or managed skills recovery path, preserving completed work and the original journals. Preview/dry-run does not roll back an earlier failed application. |
| Managed skill application was interrupted | Keep the wrapper and journal. New journals support skills resume or rollback --journal RELATIVE with explicit --user-home PATH, or --scope project --target PATH. Older journals require --plan FILE. Recovery preview checks identity only; intervening bytes are checked during recovery. If removal deleted its runtime, use another compatible CLI. See [skill recovery](skill-installation.guide.md#recovery-and-verification). |
| Selected Git guards are pending or inconsistent | Run stavel hooks inspect and doctor. Foreign hooks/managers and unsupported layouts are reported rather than replaced. Guard activation recovery uses hooks resume or hooks rollback with the actual selected journal/plan. See [Git guards](../internal/dev/git-guards.guide.md). |
| A commit/push is refused | Inspect the configured protected branch/destination and actual authorization. Use a task branch. A guard refusal or general permission to finish work does not authorize bypassing or disabling protection. Explicit controls and scope rules are in the [guard guide](../internal/dev/git-guards.guide.md). |

## Windows Codex: Node startup before Stavel

On one native Windows setup with Node 20.19.6 and Codex CLI 0.171.0-alpha.13.2, Node startup failed with `EPERM: operation not permitted, lstat 'C:\Users\<user>'` before Stavel ran. A trivial script and the npm-installed profile CLI/shim failed; one real outside-profile prefix worked. That machine's default `C:\nvm4w\nodejs` was itself a link into the profile, so an outside-looking path or registry publication alone was not a demonstrated fix.

For this measured setup, prefer explicitly selecting the tested Node 24.23.0 executable. The same trivial script and managed profile-path bundle succeeded without the symlink flag; the bundle returned 15 rule IDs with exit 0:

~~~powershell
& '<selected Node 24.23.0>/node.exe' '<selected complete skill>/scripts/stavel.cli.cjs' rules list
~~~

With the tested Node 20.19.6 runtime, this per-command fallback also succeeded. Replace placeholders with the exact selected runtime/complete skill paths:

~~~powershell
node --preserve-symlinks-main '<selected complete skill>/scripts/stavel.cli.cjs' rules list
~~~

The [Node flag](https://nodejs.org/download/release/v20.19.6/docs/api/cli.html#--preserve-symlinks-main) changes main-module path resolution, not permissions. Keep the [Codex Windows sandbox](https://learn.chatgpt.com/docs/windows/windows-sandbox) intact. Neither measured route required ACL changes, global NODE_OPTIONS or an automatic runtime switch. These results qualify the exact versions and paths, not every Node 20/24 release or the NVM default.

Actual managed project-skill discovery, exact SKILL/EXECUTE reads and bundled execution passed. Managed-user discovery remains unverified: child HOME/USERPROFILE overrides returned the real legacy user copy instead of the staged managed one. Do not infer user-scope acceptance or automatic same-name precedence from the project proof.

## Preview before changing anything

--preview shows a concrete operation without applying it where supported. --dry-run also preflights without target writes. Some explicit mutation commands apply by default; consult help and the contract for the command you are using. Human status, status --json, config explain, inspection and questions are read-only and do not repair on your behalf.

Headless --json/--non-interactive flows do not wait for answers. For guided commands, unresolved input exits 2, failures/refusals exit 1 and successful requested scope exits 0. Doctor findings and checks have their own result fields; a nonzero exit is not always an application defect. Source hashes and structural success do not establish semantic acceptance.

For exact command options, use `stavel init --help` and `stavel skills --help`. Init uses `--skill-scope user|project`; standalone skills use `--scope user|project`. `--reset-session` affects only the bound questionnaire cache after successful combined application; ordinary CLI preparation keeps new answers in memory, and preview/decline/partial failure preserves existing progress. Missing or unsupported baseline pins require the supported configuration/migration diagnosis; updating the CLI or skills is not a pin repair.

## Reporting a problem

Include the Stavel/Node version, operating system, exact command and exit, selected scope/configuration home, relevant findings and a small reproducible case. Retain the original refusal/failure evidence and redact credentials or private paths before sharing it. Do not post internal work documents or personal receipts just to demonstrate that a check failed.

## Retired lint authority or incomplete documentation assessment

A 0.4.0 `stavel.lint.json is retired` refusal means source/rules/ignore settings and reviewed debt need deliberate reconciliation into the canonical tooling topic plus referenced baseline. Preserve options, exceptions and debt before removing the old file. Inspect `config explain` and compare actual check/lint behavior afterward. Do not widen ratchet allowances to hide a cutover regression.

An enabled documentation-impact rule with no mappings reports incomplete assessment configuration. Add repository-specific mappings and configured native execution/verification attestation sources; a reasoned no-change or tracked deferral can satisfy assessment. Changesets are optional. Matching paths alone cannot prove semantic documentation conformance.

If guard recommendations cannot discover a default branch, select explicit protectedBranches or disable protection. Checking out a task branch does not establish that it is the repository default.
