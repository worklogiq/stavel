# Source types and directory ownership follow-up

<!-- mdcomposer:meta
title: "Source types and directory ownership follow-up"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-03
-->

Source: user:2026-12-03:types-and-directory-followup. The owner identified that the preceding lint/format increment left domain contracts embedded in service implementations and much of src flat. Reopen the structure portion rather than treating the earlier bounded decompositions as repository-wide conformance.

Warning: this AI-assisted refactor is nondeterministic. The agent selects module boundaries; fixed source moves, AST/export comparisons, compile checks and behavioral tests verify their bounded preservation properties, not all semantics or architecture quality.

The selected scope is this repository's TypeScript implementation: module-owned types in canonical *.types.ts files; related behavior/tests grouped in meaningful directories; large implementations separated along actual responsibilities. Preserve public package exports, existing diagnostics/serialization, effect/refusal/recovery mechanisms and every existing test scenario. Keep framework.types.ts as the established cross-domain contract boundary. Retain only actual root public entrypoints instead of adding a flat forest of forwarding services. Update current source/navigation/build references while preserving historical hashes as historical.

No source rule may be disabled, ceiling raised or unrelated debt recaptured to make the refactor pass. Any necessary existing-debt path migration must bind old/new source ownership, preserve or reduce metrics, and be distinguished from reviewed --tighten reductions. Final verification and remaining limitations will be recorded after execution. This follow-up does not authorize commits, pushes or publication.
## Implemented structure and contracts

The before inventory contained 93 production TypeScript files, ten canonical type files and 88 top-level interface/type declarations embedded in implementations. The current source contains 204 production files, 34 canonical *.types.ts owners and **zero** top-level interface/type declarations outside those owners. All production files, including shared/domain contracts, fit the selected 500-line and 120-column ceilings. These are measured mechanical properties; human review still evaluates conceptual cohesion.

src now has 27 responsibility directories. Its only root files are [index.ts](../../../../../../src/index.ts), [index.test.ts](../../../../../../src/index.test.ts) and [framework.types.ts](../../../../../../src/framework.types.ts). All temporary root forwarding services were removed after consumer migration. Tests moved beside actual directory owners. Explicit CLI and migration fixtures retain test setup/cleanup responsibilities and are excluded from production declarations.

| Example group | Actual responsibility boundaries |
| --- | --- |
| [planning](../../../../../../src/planning/planning.service.ts) | A 22-line entrypoint invokes eight ordered preparation/assets/documents/configuration/instructions/references/manifest/finalization stages, sharing planning.types.ts. |
| [effects](../../../../../../src/effects/effects.service.ts) | Checked mutation/input binding, provenance behavior, literal warning defaults and effects.types.ts. |
| [configuration](../../../../../../src/configuration/configuration.service.ts) | Domain types, schema validation, merges/taxonomy, amendments, resolution and serialization. |
| [artifact](../../../../../../src/artifact/artifact.service.ts) | Domain types, catalog/query, ownership, template source/rendering and preview. |
| [work](../../../../../../src/work/work.service.ts) | Canonical records/options, schema/references, readers/summary, creation/update/composition, migration and checked application. |
| [initialization](../../../../../../src/initialization/init-orchestration.service.ts) | Readiness, compound preparation/inspection/validation/application/recovery and session cleanup; CLI options/rendering stay separate from orchestration. |

Other owner groups include cli, checking, distribution, doctor, export, filesystem, git-guard, guided, help, idea, inspection, issue-tracking, lifecycle, lint, managed-skills, markdown, naming, rules, task and testing. Stable operation option/input/result contracts moved alongside domain interfaces into their canonical types owners; repeated init presentation child shapes and CLI values/flags/ask/progress reuse shared definitions. Small local maps/callbacks need no artificial domain alias.

The main CLI is an adapter with named command-group handlers and one typed invocation context, preserving early help/status/skills/init routing, validation order, provenance binding and outer error mapping. Both executable build entrypoints now live under src/cli. Declaration generation clears its owned dist/types output before emission so moved owners cannot linger in the package; the package check compares the emitted declaration tree with current production sources and excludes tests/fixtures.

## Preservation and independent checks

The complete public type export sets are unchanged: 269 for the package index and 28 for the rules entrypoint. Runtime exports match both original ESM and current CJS artifacts: 145 package values and 15 rules values. A bidirectional compiler comparison assigns all 145 value signatures and checks all 124 exported type contracts against the before source; zero diagnostics. This additionally caught and repaired literal-type widening in the reformatted AI warning constant, whose fixed value/type is preserved with const literal chunks. Runtime graph analysis after type erasure found zero static import cycles.

All **538 source test calls, complete scenario bodies and assertions** match the before AST inventory. The three package cases remain, with the declaration-tree assertion added to the existing package case. No assertion, timeout, failure/refusal contract or guard was weakened.

Focused evidence: configuration/artifact 56/56; work/idea/task 62/62; setup/readiness/orchestration/guided 88/88; planning/API 59/59. Configuration/artifact preserve 63 declaration outputs. Work/idea/task preserve 76 declarations under bounded alias/string normalization. Independent root review found 49 canonical declaration outputs equal and no concrete dispatch preservation issue. Planning retains its 88 original statements once in their original order across eight stages; twelve fixed-clock differential plan/refusal cases compare full IDs, operations, content/input hashes and errors exactly. Typing-only follow-ups compare emitted JavaScript exactly before/after. These are bounded evidence, not universal semantic proof.

## Debt migration and actual tightening

The original 94 reviewed entries were migrated through an agent-assisted, hash-bound mutation preview/application: only their source paths changed to follow canonical owners. Tool choices, naming roles, thresholds, rule versions and numeric ceilings remained identical. Every retained file metric was non-growing; shared fixtures reduced moved-test scaffolding instead of widening allowances.

Normal lint then reported 40 accepted entries, 54 resolved entries and zero active findings. An explicit lint baseline --tighten preview, checked --apply --dry-run and application removed those resolved entries and retained/reduced the remaining ceilings. The dry-run preserved config bytes. Final ordinary lint reports **40 accepted findings: eleven file-length and 29 line-width**, zero active diagnostics and no resolved entries. Remaining debt is in legacy test suites/tooling, not production source. No rule was disabled, ceiling raised or exclusion added.

## Historical context (archived)

Updated 227 source links in 64 documents to their canonical directory owners. For 27 sealed/historical records affected by source navigation, [the archival snapshot](../../../../_archive/verification/source-structure-navigation.snapshot.json) retains exact pre-migration bytes and original SHA-256 values (base64-decode, gunzip, then verify). Their historical source/design/proof hashes were not regenerated or claimed as current-candidate acceptance. Current source links now resolve; removed flat files do not remain as navigation-only shims.

## Integrated verification

The first integrated run completed 541 cases with 535 passes, five failures and one existing Windows permission skip. Its first failure explicitly refused an export source change in code-quality.philosophy.md while tests were running; the remaining init cases shared the prior skill snapshot. This was an integration sequencing mistake: the agent edited a portable philosophy during install tests. Preserve that failure as evidence, finish/freeze all inputs, and rerun without relaxing checks. The source-binding refusal is expected protection, not a waived passing result.

The frozen-input rerun on Windows with Node 24.23.0 passed **541 cases: 540 passed, zero failed, one existing Windows permission skip**, including all three package cases. The packed package installs offline, relocates/exports its complete portable catalog, excludes tests/fixtures and has exactly the current production declaration tree. No failing assertion was removed and no timeout was raised.

Twenty actual before/after CLI comparisons passed with exact exit/stdout/stderr equality on Node 24.23.0 and again on Node 20.19.6. They cover readable/JSON help, version, init help/headless preview, inspection/progress/questions, doctor, status/work, lint/staged refusal, isolated Claude skill inspection, malformed apply preview and validation/refusal paths. Those read/preview probes preserve target files and do not replace a personal skill. Final compiler bidirectional compatibility, both ESM/CJS runtime export comparisons and the 204-file runtime-cycle analysis passed. Ordinary lint passes with the 40 retained legacy findings. Raw local receipts live under .stavel/runtime/structure-followup, including inventory-verification.json, api-compatibility.json, runtime-api-and-graph.json, debt-relocation.plan.json/debt-relocation.json, tighten-dry-run.json, tighten-application.json, focused agent receipts and npm-test-inflight-source.log. No commit, push, merge, publication or personal host skill replacement is authorized or performed.

Final npm run check passed: formatting, source lint, framework/routing/document checks and source links returned zero diagnostics. git diff --check passed. A fresh export-skill dry-run/application produced 121 complete files; the exported CLI version/help ran successfully. Local Prettier configuration and filled debt settings were absent from that export. The forty CLI comparisons left both isolated target and user-home directories empty. All 27 archived original-byte snapshots verified against their stored SHA-256 values.

The corrected directory/type scope is complete. Remaining test/tooling debt is explicitly retained for later reductions; this completion does not claim whole-repository human readability, current Claude-host acceptance, or release readiness. Current package publication/version/host review gates retain their existing owners. All changes remain uncommitted on the task branch.
