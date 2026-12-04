# Managed skills CLI verification

<!-- mdcomposer:meta
title: "Managed skills CLI verification"
kind: verification
state: deprecated
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

Result: CLI implementation, focused verification and the frozen full-artifact trial are complete; actual host discovery/invocation and final integration evidence remain separate obligations. This does not close skill-03/skill-04 or qualify publication. The user authorized execution and selected Codex plus Claude Code, user scope by default with explicit optional project scope, explicit updates, standalone setup and no npm installation hook. No real user-home skill was replaced by this agent.

## Implementation and defining boundaries

[managed-skills.cli.ts](../../../../../../../../../src/managed-skills/managed-skills.cli.ts) owns prompt decisions, command validation, human/JSON rendering and exit mapping. The early [main CLI branch](../../../../../../../../../src/cli/stavel.cli.ts) routes skills before repository configuration/adoption resolution. It delegates ownership, source assembly, planning, application and recovery to the managed service; it never applies the wrapper's generic child through another route. [Help](../../../../../../../../../src/help/help.service.ts) and the [public CLI contract](../../../../../../../../public/framework-cli.contract.md#managed-local-skills) describe the actual new commands.

Commands are skills inspect/install/ensure/update/remove/resume/rollback. --agent is invocation-only; --save-selection explicitly persists hosts/destinations for install/ensure/update. Interactive unresolved mutation asks hosts and whether to remember; JSON/noninteractive never asks and exits 2. Inspect remains read-only. Project scope requires explicit --target, and user scope supports an explicit --user-home for isolation. No host is inferred from a detected directory and no background install hook is added.

Preview outputs the entire sealed managed wrapper. Dry-run invokes managed preflight with zero writes. Retained wrappers bind scope/root/source/hosts/operation; complete standalone assets/framework source aliases are canonicalized before comparing selected source identity. Resume/rollback use only the original sealed wrapper and matching journal. Managed application now persists the wrapper metadata alongside the checked child plan under the existing writer lock before file effects. With an explicit journal and user-home or project scope/target, recovery loads that original wrapper even when the process dies before stdout; it does not infer ownership from receipts. Older journals remain recoverable with the retained plan. The read-only recovery preview is explicitly an identity preview; actual snapshots and transitions are validated during recovery. This is persisted journal recovery, not a claim of power-loss/fsync durability.

Application failures preserve the entire wrapper in a structured stdout failure document in both human and JSON modes, while stderr explains retaining that JSON and exact recovery. --plan accepts either the original wrapper or this failure document, and always passes the sealed wrapper to the managed service. A planning/preflight refusal is distinct from an interrupted application and may have no journal or effects. No ad hoc durable file is written around the core transaction.

## Checks actually performed

Environment: Windows PowerShell, Node 20.19.6, task branch docs/workflow-ideas-research. Isolated fixture paths include spaces. All host/project mutation in these checks uses temporary roots, not the real home or plugin caches.

| Check | Actual result and boundary |
| --- | --- |
| npm run build | Passed after coordinated release of shared dist; parent is responsible for subsequent full-suite build/integration |
| node node_modules/typescript/bin/tsc --noEmit --emitDeclarationOnly false -p tsconfig.json | Passed |
| Focused bundled managed-skills.cli.test.ts | 10/10 passed, zero skips; actual main CLI subprocesses against controlled minimal complete source fixtures |
| Focused bundled help.service.test.ts | 8/8 passed, zero skips |
| node dist/stavel.cli.cjs check --target . | Passed with zero diagnostics before this evidence addition |
| git diff --check | Passed; CRLF notices are not whitespace failures |

Focused CLI cases prove: read-only human/JSON inspect and input-required/no prompts; no dependency on even malformed repository policy; explicit host and scope refusal; preview/dry-run preserving nonexistent homes; selected policy persistence and no implicit save; user/project isolation; matching ensure as a no-op; same-version stale detection and explicit update; retained custom content; conflicts for modified owned files; ownership-aware removal/residuals; exact saved wrapper/source/operation checks; preservation of complete failure wrappers and successful later use of the failure document; foreign and corrupt-receipt refusal; standalone-source alias handling; and interrupted two-host resume/rollback through the real CLI.

The interrupted focused fixture applies in a separate child process with the service's test-only failAfterOperations option, then exits. Recovery then runs as an actual CLI subprocess against that dead writer's matching journal. The original same-process fixture correctly refused concurrent recovery while its writer PID remained live; the corrected fixture models an interrupted process instead of weakening the guard. No production CLI fault-injection option was added. Minimal fixture runtimes prove adapter/ownership behavior, not actual application-host discovery or final full-artifact performance.

The additional actual SIGKILL case starts a normal immediate CLI install with no preview or saved wrapper, waits at most 15 seconds for its checked journal and a real owned-file effect, then kills the child. It requires no returned stdout and no saved plan file. The CLI successfully resumes using only the explicit isolated home and journal, and both hosts subsequently inspect ready. The final case, including read-only human/JSON recovery inspection and managedPlanAvailable evidence, passed in 4.385 seconds in the final coordinated 10/10 run. No production kill/fault option exists.

## Independent review

The core implementation owner reviewed the CLI read-only and reported no blocking safety issue. They identified that a saved preview created with --source-root EXPORTED/assets/framework was incorrectly compared with its canonical export-root identity. The adapter now resolves that identity through the shared assembly owner; a regression performs preview, retained-plan application and ready inspection using the same explicit alias. The coordinated 10/10 CLI run includes that regression and an actual killed-process recovery case. Shared source designs, baseline pins, packet manifests, execution blocks and capability state were not edited by this adapter slice.

## Full-artifact trial and retained contrary evidence

The first full-source two-host isolated trial successfully produced a sealed preview with zero target writes, then reached the development harness's 60-second cap during retained-plan application. This is not a successful completed installation and no product timeout was changed. The exact original sealed wrapper/journal were retained; actual skills rollback against them returned exit 0/state rolled-back in 28.722 seconds. The scratch receipt is .stavel/runtime/managed-cli-initial-timeout.json. This demonstrates real recovery of that interrupted large application, while leaving its throughput/complete-artifact acceptance unresolved.

Larger application trials were paused during the integration owner's full suite to avoid adding pressure to the repository's separately measured guard-init timing sensitivity. The later trial froze the complete source/package in a temporary directory and used a recorded 180-second development harness cap, based on the earlier full-size limit and with no production timeout change. All nine real subprocesses passed: both-host preview 2.397s with zero home writes; both-host retained-plan apply 125.897s; both-host inspect ready 0.775s; matching bundled CLI inspect from a separate unadopted repository with spaces 0.278s and no repository writes; bundled managed inspect 0.985s; explicit project-scope Claude Code installation 33.071s without adoption/config/dependency creation; npm pack with ignored scripts 3.758s; isolated offline global npm installation with ignored scripts 2.013s; installed package managed inspect ready 0.821s. A bundled reference was read and the bundled CLI hash independently matched its frozen package runtime. The actual generated Windows global shim also inspected ready and ensured unchanged. These are complete source/package bundles, separately from the lightweight controlled fixtures.

The provisional packed artifact SHA-256 is 750cbf0bd21862bafe84f24a0a04b3ec4bf97721052028352841cb0a5ef4c6c5 and its frozen CLI SHA-256 is 062bb9288da5d8dc628940dec080dcdf20d6eed3f62cbb7ef8a6d83f6a434fe2. The final human recovery-inspection wording received a subsequent coordinated build/focused check, so this snapshot is not a final release-archive qualification. Detailed command/timing receipts are local .stavel/runtime/managed-cli-proof-results.json.

Codex/Claude host loading is never inferred from installation paths or the service's ready state; the receipts report discovery and invocation unverified. The parent's actual Codex project discovery evidence and unavailable Claude host are separate evidence, not replaced by these checks.

## Review and next action

Integrate the parent final full npm test/npm run check results; incorporate the parent's independent real host evidence and honest unavailable-host limits; then reconcile the original skill-03/skill-04 checks through supported packet operations. Core preservation/downgrade/content-collision/receipt-transition obligations have their separate service verification owner. Final init integration and public onboarding refresh are separate work. No commit, push, package publication or host-binary download occurred.

## Parent integration result

Final npm test passed on the integrated source: 439 total, 438 passed, zero failed, one existing Windows permission-dependent skip, 175.282 seconds. npm run check passed with zero diagnostics. The integration owner independently rehashed the full-feature tarball to the SHA-256 above and reviewed the checked recovery/preservation boundaries. Actual CLI/filesystem/package verification passes; skill-03 remains incomplete because required selected-host invocation and resolution evidence is unavailable. Direct bundle resource/runtime use is not attributed to an AI host.
