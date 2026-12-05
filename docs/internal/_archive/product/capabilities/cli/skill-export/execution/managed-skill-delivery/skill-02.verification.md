# Managed skill core verification

<!-- mdcomposer:meta
title: "Managed skill core verification"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-01
-->

## Scope and authority

The user's EXECUTE instruction and the accepted [baseline decision](../../../../../../../product/capabilities/cli/skill-export/managed-skill-baseline.decision.md) authorize the reusable endpoint in [skill-02](./skill-02-managed-core.execution-slice.md). This record describes observed service verification. It does not close the execution slice, accept a release, prove host discovery or claim a final integration-suite result. The integration owner controls packet and capability state.

Owned implementation surfaces are [managed-skills.service.ts](../../../../../../../../../src/managed-skills/managed-skills.service.ts), its [colocated tests](../../../../../../../../../src/managed-skills/managed-skills.service.test.ts), shared assembly in [export.service.ts](../../../../../../../../../src/export/export.service.ts), the required-notice regression in its existing tests, and the public export in [index.ts](../../../../../../../../../src/index.ts). Existing differing-output/identical-reuse behavior is preserved. Integration separately extended the shared migration journal/types to retain managed recovery context. No CLI, init, host configuration, source design, packet manifest or work-state file was edited by this service slice.

## Mechanism review

Read-only inspection resolves explicit hosts or a valid saved selection. With neither, it reports input-required; planning refuses without creating a home. User scope defaults to the selected user's home, while project scope requires an explicit root. Codex uses .agents/skills/stavel and Claude Code uses .claude/skills/stavel; custom destinations must stay inside the selected root. Links/junctions, case aliases, collisions and escapes are refused. Tests always supply isolated temporary homes and sources.

The shared pure assembly retains the complete catalog-selected export, skill metadata/references, matching bundled CLI/Markdown/selected Git runtime, license, notices and hashed manifest. The known bundled THIRD-PARTY-NOTICES.txt must be present and nonempty; neither source nor standalone assembly may silently omit it. This verifies presence/integrity, not legal completeness. Managed assembly additionally accepts a complete standalone bundle or its assets/framework root, verifies every manifest byte and required catalog/runtime/configuration file, and preserves output-byte identity across the original package and its export. Raw export-skill retains its source-package requirement, identical-byte reuse and differing-destination refusal.

Receipts use a strict schema and record host, scope, destination, source/version/profile identity, output content fingerprint, export-manifest hash, bundled runtime and all owned hashes. A receipt's file inventory must match its fingerprint and its unchanged export manifest. Choices use a strict, separate schema and are written only by an explicitly selected saved-choice operation. Project receipts use root "." and content-hash source identity, avoiding personal source/home paths in the receipt.

Plans seal the request, source hashes/inventory, original ownership inspection and checked child migration plan. Application validates external package hashes and complete assembly before the child apply, rechecks destination/receipt/choice inputs, and regenerates semantic effects from actual ownership. Wrapper validation confines effects to the selected destinations/receipts/explicit choices and binds writes/deletions to next/prior ownership. Stale owned content requires explicit update; modified or missing owned files block update. User additions and legacy/foreign copies are preserved. Downgrade requires an explicit choice.

Application reuses the migration writer lock and recoverable journal. The journal durably stages all before/after file bytes and managed recovery context before file-wise activation. The integration-owned extension includes that context in the journal snapshot checksum; legacy journals without context retain their existing checksum behavior. Context stores the original sealed wrapper except its child plan, which is already journaled. readManagedSkillsRecovery validates the journal, reconstructs the exact wrapper and validates its seal/child identity, without inferring anything from partial receipts. Inspection reports whether a validated durable managed plan is available. This covers process death before a CLI exception handler can preserve stdout.

Application does **not** atomically swap an entire skill directory or coordinate separate roots. Transitions follow the shared applicator's sorted file order, so a receipt can become visible before every file; retained writer/journal evidence and missing-byte findings expose that interrupted state. Recovery accepts the original sealed wrapper or its validated durable reconstruction and exact child journal. Install/update resume revalidates the external source; rollback restores the retained snapshot after that package has changed. Explicit removal validates its source before initial effects, but removal resume uses the exact owned snapshots without requiring source files that it may already have deleted. Intervening edits refuse recovery rather than being overwritten.

Removal deletes only unchanged proven owned files. It preserves additions and modified/missing owned residuals, retaining the original receipt as conflicting historical ownership when residual owned work remains. A dedicated safe destination walker observes all custom content, including .cache, node_modules, dist and .stavel directories excluded by the framework source walker; every retained file is reported. It checks containment, links/junctions and case collisions and does not broaden the framework source walker. Removal can remove its own complete retained bundle after the original npm package is gone; install/update retain source-overwrite protection. It never recursively deletes the skill home or silently adopts edited bytes.

## Observed verification

Node 20.19.6 executed the isolated focused bundles. The earlier service/export run passed 27/27 with zero skipped in 15.39 seconds. Following independent integration review, corrective coverage and source changes passed 32/32 with zero skipped in 20.68 seconds. A final added child-process case passed separately, with 25 unrelated cases filtered: it exits directly after a real SKILL.md activation with no catch/finally or stdout wrapper, deletes its temporary input plan, then reconstructs and resumes using only root/journal. This is actual abrupt process.exit termination, not an OS SIGKILL trial. The CLI owner separately owns SIGKILL acceptance. There are now 26 managed cases and seven existing export cases for integration to run together.

The focused bundles were built with the existing esbuild dependency into .stavel/runtime/managed-skills-focus, using format cjs, target node20.19, outExtension .cjs and import.meta.url defined as undefined. Actual test commands were:

~~~sh
node --test .stavel/runtime/managed-skills-focus/managed-skills.service.test.cjs .stavel/runtime/managed-skills-focus/export.service.test.cjs
node --test --test-name-pattern="project scope|around the receipt" .stavel/runtime/managed-skills-focus/managed-skills.service.test.cjs
node --test --test-name-pattern="abrupt process death" .stavel/runtime/managed-skills-focus/managed-skills.service.test.cjs
node node_modules/typescript/bin/tsc --noEmit --emitDeclarationOnly false --incremental false
git diff --check -- src/export.service.ts src/index.ts
~~~

The final source TypeScript check passed. The tracked-file whitespace check passed, with Git's existing index.ts CRLF normalization notice. No shared dist build or full npm test/npm run check was performed by this service slice.

| Selected slice check | Actual evidence and result |
| --- | --- |
| 1. Complete export/provenance and stable repeat | Shared assembly equals the raw export byte for byte; catalog assets, skill metadata, bundled runtimes, license/notices and every receipt file hash are checked. Identical install preserves the receipt timestamp and complete destination snapshot. Package and verified standalone sources both report the same installed bytes ready. Passed. |
| 2. No-write inspection/planning/preview | Snapshot tests cover source and initially absent user roots. Inspect, unresolved selection, planning and apply dry-run create no destination, choices, receipt, lock or journal. Recovery identity preview preserves the interrupted snapshot. Passed. |
| 3. Stale inputs | Source bytes, new source inventory, destination bytes, prior receipt and saved choices are independently changed after preview. Apply refuses before further destination writes and preserves unrelated bytes. Same-version changed output is stale and requires explicit update. Passed. |
| 4. Interruption/concurrency/recovery | Real temporary filesystem cases cover pre-activation/receipt boundaries, earlier file writes, simulated rename EPERM, full self-removal and interrupted removal resume/rollback after the original package is deleted. A separate abrupt child process termination resumes without a saved plan/stdout wrapper, using the durable checked context. Intervening edits, unrelated writers, changed install/update sources, context/journal tampering and generic journals refuse safely. Actual Windows open-file locking was not exercised; EPERM is injected. Passed within those limits. |
| 5. Malformed ownership/unsafe paths | Unknown receipt/config/wrapper fields/schema, forged ownership additions, foreign/legacy exports, path escape, junction, case collision, missing runtime/notices, downgrade and resealed unrelated/arbitrary effects refuse without destructive takeover. Hidden/source-ignored additions remain visible and are preserved/reported by removal. Passed. |
| 6. Preservation/shared API | Temporary project instructions, local template, baseline-pin fixture, work registry fixture and Git config retain their exact bytes. The separate supplied user home remains absent for project scope; source snapshots remain unchanged. All seven existing export tests pass, including early/late differing destination refusal and honest partial failure. Final repository/package checks remain integration work. |

## Exact evidence identities

| Evidence | SHA-256 |
| --- | --- |
| src/managed-skills.service.ts, corrected handoff | 141dc612188697c4c496a83ce8d70a7890242f722a51b751e94a35d7d8c6b6e3 |
| src/managed-skills.service.test.ts, final abrupt-process case | 54d111aeaa33ea517c10a52b11b1366ef92941d93449b2a3b7558c00b483a527 |
| src/export.service.ts, required notices | b0b4c62d959f00d80efd8306832371716cc09d36573ee684fe6e4fb59a62e34a |
| src/export.service.test.ts, missing-notice case | 7530077fd365c07e32ecdbc57414195d9b550508043e121ec4e71253bb7e2148 |
| integration-owned src/migration.service.ts, checked context | 906f9beee1e022a375f354ac387aaf5b807f1c80ddde344ddd389cfcafd90b7c |
| integration-owned src/framework.types.ts | dafc11582749765ff1411023a2522a4dc701f5effd6874a5a866def2e219ff63 |
| src/index.ts at service handoff | d5bcc8283c5c634c3ac0ecbff03460e03d07ef72573aa0dd40249ab2ec41d8db |
| .stavel/runtime/managed-skills-focus/final-tests.log, 27-case run | 13d7811d38bf69c81675a5a09f436951dbd21318ef2d20511dc7be4d41cf9534 |
| .stavel/runtime/managed-skills-focus/receipt-transition-tests.log, final two-case run | f6a865206871b4c2cfcfedc9809f4e2d7a22211d0c43b4fde75e79293052256b |
| .stavel/runtime/managed-skills-focus/core-corrections-tests.log, 32-case run | 930618caf4853060a46cc5cf49100d0cbc99064e38a612cdc5b7364ed3f8ce26 |
| .stavel/runtime/managed-skills-focus/process-death-tests.log, final one-case run | c63085a355ab020d9adddf27b315c22216b7713112b4ec19b08ad410732ebc2a |

The ignored runtime logs are local receipts; durable source tests and this record preserve the reviewable mechanism and observed outcomes. Other agents may subsequently change the shared public API export, so its identity is a handoff snapshot.

## Limits and handoff

Recovery dry-run validates wrapper/source/journal identity only. Actual recovery performs the shared applicator's additional snapshot/current-transition checks; the preview does not claim that every recovery precondition has passed. Integrity hashes establish byte relationships rather than publisher identity or agent correctness.

If self-removal deletes the only executable bundle and the npm/global runtime is already absent, its deleted command cannot perform later recovery. Use another compatible existing/restored Stavel runtime with the retained root/journal or original wrapper. The journal retains the owned snapshots; this is not a promise that a removed executable remains invokable, and no automatic runtime download is introduced.

Host discovery and invocation remain unverified. The service does not query plugin/enterprise copies or an authoritative host precedence winner; inspection reports that limit. No real user skill, host installation, package dependency or host download was changed by these tests. No commit, push or publication was performed. Independent CLI/init integration, the final npm test/npm run check and actual host acceptance remain separate evidence.

## Independent integrated core acceptance

The integration owner reviewed the service/export boundaries, all four independent findings and their corrections, the shared checked journal context, byte preservation and actual package/bundled command evidence. Final npm test passed: 439 total, 438 passed, zero failed, one existing Windows permission-dependent skip, 175.282 seconds. All 15 migration cases and the actual no-preview CLI SIGKILL recovery case passed within that complete run. npm run check passed with zero diagnostics. The intermediate missing-notice configuration fixture failure was corrected by completing its fixture, preserving its original assertions and the production refusal. All six core checks pass; this accepts the coherent service/API endpoint, not host invocation or dependent init/release qualification.
