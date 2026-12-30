# CLI service verification plan

<!-- mdcomposer:meta
title: "CLI service verification plan"
kind: test-plan
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-28
-->

## Contract and evidence boundary

The owner requires tests for every service. This matrix inventories all twelve current .service.ts modules and their identifiable existing evidence. It is an audit of obligations, not a measured coverage percentage or a claim that every planned case passed. Existing suites are src/index.test.ts, package.test.ts and src/rules/policy.service.test.ts.

## Native TASK completion

The [approved amendment](work-management/task-completion.design.md) replaces the
[original foundation trials](../../contracts/framework/foundation-qualification.test-plan.md)
for local TASK completion. Preserve earlier protected fixtures as historical observations.
Keep non-TASK protection, PR, defect retest and activation checks independent.

- Exercise the shared transition via CLI, public API, both stores and packet-backed work.
  Compare no-write inspection with one-step completion. Require actual current evidence
  for a reviewed pass and actual direction for a user-requested finish. Refuse ambiguous
  ownership, bare status edits, contradictory review data and stale writes.
- With A verified, exercise B with required failure rows, contradictory result/state,
  mixed strings and aggregate passes hiding failures. Keep C blocked across review,
  explicit completion and historical rereads. Reopen and retest B. Check required,
  optional and excluded results, unsupported forms, packet coordination and VIBE.
- With A unfinished and B depending on A, finish B by request. Verify unchanged A,
  unresolved dependency and check results on B, and no false readiness for C depending
  on B. Repeat from a new process. Compare list, summary, review and stored history.
- Check old records with unknown basis, duplicate requests, interruption, rollback,
  reopening and stale retries. Require no grants, network or manual proof documents for
  either local route. Ensure recovery never converts obsolete approvals into direction.
- Compare help, structured output and actual use from source, offline installed package
  and relocated skill. Observe passing, failed and read-only REVIEW, direct user direction
  and implementation autonomy under ordinary, WorkLogiq and resumed VIBE workflows.
  No step may imply external permissions or manufacture a passing check.

## Service inventory

| Service | Observed evidence and remaining gap | Expected contract |
| --- | --- | --- |
| checking.service.ts | 6 direct cases: structure/routing/links/tokens, amendment notes, config/manifest/template refusal; plus existing API/policy cases. | [contract owner](checking/checking.design.md) |
| decisions.service.ts | 5 direct cases: malformed/missing/valid-empty package evidence, actual inspect/questions read-only behavior and filesystem refusal; 4 pass, 1 POSIX permission case skipped on Windows. | [contract owner](inspection/inspection.design.md) |
| distribution.service.ts | 5 direct cases: explicit source/version precedence, catalog/question schemas and identity, contained asset paths and missing sources. | [contract owner](services/distribution/distribution.design.md) |
| export.service.ts | 7 direct cases: exact catalog/provenance/hash bytes, dry-run/repeat, differing output, missing/empty SKILL/dependencies and injected partial-write reporting. | [contract owner](skill-export/skill-export.design.md) |
| filesystem.service.ts | 8 direct cases: path/root normalization, escapes/junctions, hashes/serialization, guarded reads/walks, collision checks and exclusive-write preservation. | [contract owner](services/filesystem/filesystem.design.md) |
| markdown.service.ts | 8 direct cases: headings/fragments, located malformed/missing/unsafe links, unique targets, exact rebasing/composition/fenced preservation and BOM bytes. | [contract owner](markdown/markdown.design.md) |
| migration.service.ts | 6 direct cases plus API integration: no-op/dry-run, binary/mixed operations, whole-state refusal, tampered journals, stale inputs and protected rollback/resume. | [contract owner](migration/migration.design.md) |
| naming.service.ts | 4 direct cases: independent casing/type roles, invalid IDs/kinds and required-host/explicit-role rename preservation. | [contract owner](services/naming/naming.design.md) |
| planning.service.ts | 10 direct cases: 7 story/bootstrap/override/preservation and 3 pure configuration/cross-scope/tooling validation cases; public API plan integrity is also covered. | [contract owner](planning/planning.design.md) |
| rules/policy.service.ts | 17 direct cases: every declared default kind, metadata/state/audience/archive, selected source rules and mechanism-specific review helpers. | [contract owner](checking/checking.design.md) |
| rules/shared.service.ts | 8 direct cases: glob/path semantics, real collection/exclusions, containment/junction refusal, diagnostic locations/severity and option normalization. | [contract owner](services/policy-support/policy-support.design.md) |
| testing.service.ts | 9 direct/process cases: policy/default/scope validation, heuristic layout evidence, custom input and actual init preservation. | [contract owner](services/testing/testing.design.md) |

## Delivery acceptance

Managed skill delivery adds focused [service cases](../../../../../src/managed-skills/managed-skills.service.test.ts) and [CLI adapter cases](../../../../../src/managed-skills/managed-skills.cli.test.ts). Required evidence covers complete runtime/resource/license bytes, unchanged retry, no-write planning/dry-run, stale source/destination/choice refusal, owned-file preservation, interruption/recovery/concurrency and actual CLI prompts/exits. The managed execution packet (archived; see historical context) owns current results and host/package qualification. A recovery identity preview does not establish journal snapshot preflight, and service filesystem fixtures do not establish host loading. Historical counts below remain historical.

The owner-local foundation packet (archived; see historical context) assigns FND-02/FND-03 to focused coverage gaps and FND-01 to the remaining malformed-package finding. The default-kind divergence is already fixed and verified. Add meaningful tests for each service with independent expected values, relevant invalid/refusal cases and explicit effect/preservation assertions. Use a colocated <responsibility>.service.test.ts file beside its implementation, retaining existing public API/package consumer suites beside their owners. The local [testing philosophy](../../../philosophies/stavel-testing.philosophy.md) owns placement; that filename choice does not replace behavioral evidence.

Use real temporary filesystems for containment/mutation/recovery and actual built processes for adapter argument/output/exit behavior. Mock only an actual external boundary when useful; do not mock away the contract being evaluated. Include deterministic pure-function examples and supported platform differences. Record deliberate not-applicable cases with reasons rather than manufacturing meaningless negative tests.

Run npm test and npm run check with focused evidence. Maintain compile/API checks for types and barrels, actual process cases for the CLI adapter, and packed/relocated checks at distribution boundaries. Those files are not extra service modules. New or changed service behavior supplies tests in its delivery increment; existing missing evidence remains visible until exercised.

## Limitations

The retained 67-test baseline is integration-heavy. Nine additional colocated testing-service cases now establish placement policy/evidence and init preservation boundaries; they do not close every older service contract or prove agent compliance. Documentation checks cannot establish per-service behavior. Close GW-35 only with an explicit service-to-case-to-result map and actual outcomes; no test-file-presence gate is claimed as semantic enforcement.

Current source mode help has a colocated CLI process case; current story/template groundwork adds seven planning cases and one public-kind regression. These are bounded evidence, not proof of full workflow orchestration or all older service contracts.


## Executed foundation scope

Foundation verification (archived; see historical context) records delivered FND-01/02/03 evidence. All twelve current service modules have colocated direct suites (93 declared cases), with API/CLI/package integration retained. Final local suite: 145 total, 144 passed, zero failed, one explicit Windows permission skip. This is contract assurance for current behavior, not exhaustive coverage or a pass for the unrun platform matrix/new workflow features.

## Guided workflow service coverage

The foundation table above records its original twelve-module scope. New source services also have direct colocated behavioral suites: configuration (pin/topic/override/amendment/migration parity), artifact (families/owners/template preservation/links), guided (scope/session/terminal/headless/alignment), initialization (product facts/routing/registry), effects (provenance/input binding/binary recovery), doctor (findings/allowlisted repairs/stale and marker refusal), work (pointer readers/writers/schema/recovery), lifecycle (readiness/closure/stories/archive/VIBE) and help (availability/provenance/relocation). Actual integrated counts and limitations belong in the current execution verification, rather than replacing the historical foundation measurements.

## Final direct-service evidence inventory

| Source owner | Colocated test owner | Declared cases |
| --- | --- | --- |
| [src/artifact.service.ts](../../../../../src/artifact/artifact.service.ts) | [src/artifact.service.test.ts](../../../../../src/artifact/artifact.service.test.ts) | 26 |
| [src/checking.service.ts](../../../../../src/checking/checking.service.ts) | [src/checking.service.test.ts](../../../../../src/checking/checking.service.test.ts) | 7 |
| [src/configuration.service.ts](../../../../../src/configuration/configuration.service.ts) | [src/configuration.service.test.ts](../../../../../src/configuration/configuration.service.test.ts) | 27 |
| [src/decisions.service.ts](../../../../../src/inspection/decisions.service.ts) | [src/decisions.service.test.ts](../../../../../src/inspection/decisions.service.test.ts) | 5 |
| [src/distribution.service.ts](../../../../../src/distribution/distribution.service.ts) | [src/distribution.service.test.ts](../../../../../src/distribution/distribution.service.test.ts) | 5 |
| [src/doctor.service.ts](../../../../../src/doctor/doctor.service.ts) | [src/doctor.service.test.ts](../../../../../src/doctor/doctor.service.test.ts) | 10 |
| [src/effects.service.ts](../../../../../src/effects/effects.service.ts) | [src/effects/effects.service.test.ts](../../../../../src/effects/effects.service.test.ts) | 4 |
| [src/export.service.ts](../../../../../src/export/export.service.ts) | [src/export.service.test.ts](../../../../../src/export/export.service.test.ts) | 7 |
| [src/filesystem.service.ts](../../../../../src/filesystem/filesystem.service.ts) | [src/filesystem.service.test.ts](../../../../../src/filesystem/filesystem.service.test.ts) | 8 |
| [src/guided.service.ts](../../../../../src/guided/guided.service.ts) | [src/guided.service.test.ts](../../../../../src/guided/guided.service.test.ts) | 17 |
| [src/help.service.ts](../../../../../src/help/help.service.ts) | [src/help.service.test.ts](../../../../../src/help/help.service.test.ts) | 8 |
| [src/initialization.service.ts](../../../../../src/initialization/initialization.service.ts) | [src/initialization.service.test.ts](../../../../../src/initialization/initialization.service.test.ts) | 5 |
| [src/lifecycle.service.ts](../../../../../src/lifecycle/lifecycle.service.ts) | [src/lifecycle.service.test.ts](../../../../../src/lifecycle/lifecycle.service.test.ts) | 42 |
| [src/markdown.service.ts](../../../../../src/markdown/markdown.service.ts) | [src/markdown.service.test.ts](../../../../../src/markdown/markdown.service.test.ts) | 8 |
| [src/migration.service.ts](../../../../../src/migration/migration.service.ts) | [src/migration.service.test.ts](../../../../../src/migration/migration.service.test.ts) | 13 |
| [src/naming.service.ts](../../../../../src/naming/naming.service.ts) | [src/naming.service.test.ts](../../../../../src/naming/naming.service.test.ts) | 4 |
| [src/planning.service.ts](../../../../../src/planning/planning.service.ts) | [src/planning/planning.service.test.ts](../../../../../src/planning/planning.service.test.ts) | 10 |
| [src/rules/policy.service.ts](../../../../../src/rules/policy.service.ts) | [src/rules/policy.service.test.ts](../../../../../src/rules/policy.service.test.ts) | 17 |
| [src/rules/shared.service.ts](../../../../../src/rules/shared.service.ts) | [src/rules/shared.service.test.ts](../../../../../src/rules/shared.service.test.ts) | 8 |
| [src/testing.service.ts](../../../../../src/testing/testing.service.ts) | [src/testing.service.test.ts](../../../../../src/testing/testing.service.test.ts) | 15 |
| [src/work.service.ts](../../../../../src/work/work.service.ts) | [src/work.service.test.ts](../../../../../src/work/work.service.test.ts) | 20 |

The 21 modules have 266 declared direct cases. Integrated API/CLI/package cases and the explicit Windows skip are recorded in the coordination verification. Case count alone does not establish semantic correctness.

## IDEA and guard delivery increment

The inventories above retain their historical counts. The current increment adds idea.service with 26 colocated cases and git-guard.service with 21, extends work to 24 cases, and adds readiness/doctor, CLI, help and artifact regression coverage beside their owners. [Current slice-to-evidence verification](../skill/guided-workflows/ideas-delivery.verification.md) records the actual final 387-test result (386 passed, one existing Windows permission skip) and 22 real commands on each Windows/Linux exported artifact. Every new service has behavioral preservation/refusal tests; no file-presence-only enforcement claim is made.

## Init orchestration increment

[init-orchestration.service.ts](../../../../../src/initialization/init-orchestration.service.ts) owns the reusable compound init endpoint and has [colocated real-filesystem cases](../../../../../src/initialization/init-orchestration.service.test.ts). Its selected contract comes from INIT-00 qualification (archived; see historical context), while repository readiness and managed installation retain their existing owners. Existing inventory counts above are historical, not a current total.

Required coverage includes missing selection/preparation without writes; first repository-plus-skill setup; healthy manual adoption and timestamp-preserving two-domain repeats; missing/stale/edited skills; all-source/root/receipt/choice hash binding; mixed package and resealed verification-root refusals; complete standalone source aliases; same-root project children; cross-child write/write, write/read, directory-inventory and guard-private receipt/lock collisions; uncertain writers; repository/between-child/skill interruption; child-specific durable recovery and untouched-child retry; and post-application repository findings that do not trigger host writes. Run these cases against real temporary roots without modifying actual user homes. The adapter/guided suites separately own questions, in-memory session preservation, flags, output/exits and both init routes. Final integrated tests, packed-artifact trials and actual host acceptance remain separate evidence.

Explicit session reset also requires sealed namespace/hash/lock validation before effects, preview/decline/partial preservation, cleanup only after both domains verify, a ready-setup reset as the sole selected effect, absent-file no-write behavior, and separate cleanup failure without reclassifying completed children as failed. Cross-resource checks must prevent cache cleanup from deleting a managed/source read dependency. The coordinator has six focused reset cases in addition to its initial 18 cases; guided/CLI owners cover actual reset flag and default low-level persistence compatibility separately.

## Local readability decomposition

The lifecycle facade retains its42-case cross-module suite after extraction into focused lifecycle modules; [evidence](checking/lifecycle-structure.verification.md) records declaration preservation. Guard API assurance now uses29 unchanged scenarios across colocated [controls](../../../../../src/git-guard/controls.service.test.ts), [activation](../../../../../src/git-guard/activation.service.test.ts), [installation](../../../../../src/git-guard/installation.service.test.ts) and [hook](../../../../../src/git-guard/hook.service.test.ts) suites. Their shared fixture is explicitly excluded from production declarations. [Guard decomposition evidence](initialization/git-guard-structure.verification.md) maps the original tests and declaration/public-export preservation. Numeric legacy tables above describe their original delivery snapshots.

## Complete directory/type follow-up

The [source structure follow-up](checking/structure-followup.verification.md) supersedes the remaining flat-source organization. Existing focused suites now live beside their directory-owned implementations; all 538 source test calls and complete assertions are preserved by AST comparison. The three package cases remain beside package.json, with a declaration-tree assertion added to reject stale moved owners. API integration remains beside src/index.ts. Type-only files are verified through compiler/API compatibility rather than artificial tests. The local migration and CLI test helpers now have explicit fixture owners excluded from production declarations.

Every production module, including the shared contract owner and domain types, is within the selected 500-line/120-column limits. Remaining reviewed debt is in legacy test suites and tooling; the original 40-entry inventory is historical, and preserved allowances now live in the referenced .stavel-config/lint-baseline.json operational record. The source-link migration keeps exact original sealed/historical document bytes in the navigation snapshot linked under Historical context (archived); original proof hashes are retained as historical rather than regenerated for this changed source.

## Historical context (archived)

- [Exact pre-navigation source record bytes](../../../_archive/verification/source-structure-navigation.snapshot.json)

- [owner-local foundation packet](../../../_archive/product/capabilities/cli/services/execution/foundations/foundations.execution-plan.md)
- [Foundation verification](../../../_archive/product/capabilities/cli/services/execution/foundations/foundations.verification.md)

- [managed execution packet](../../../_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/managed-skill-delivery.execution-plan.md)

- [INIT-00 qualification](../../../_archive/product/capabilities/cli/initialization/execution/release-init-integration/init-00.verification.md)

## Linked checkout qualification plan

Support verified linked checkouts inheriting one relative, repository-owned hooks path. Resolve the real checkout, Git administrative directory, backlink, common directory, worktree registration and config origin. Reject ambiguous or foreign steering. Only the primary installation manages shared activation and its recovery. A linked checkout uses its own selected policy and assets. Its existing file journal can upgrade an intact runtime without a config write. Refuse local-setting writes there. Do not inherit a primary checkout disable into a linked task.

Exercise independent simultaneous branches and local files, protected branches, stale pointers, conflicting hooks, rollback and real standalone package installation on Windows and Linux. Preserve existing activation controls and ordinary repository regressions. No implicit guard changes in existing adopters.

### Distribution checks, 17 December 2026

A local npm pack and independent offline install produced runtime SHA-256 a9f77ef8c8e7a26cd1272800999bea29b86ac09f900c05b328b12283175f7b4c. Windows passed all three linked repository cases. Linux passed 24 guard checks including actual linked commits with two platform-dependent skips. Windows covered case aliases and reftable. Independent adopter review verified the installed digest, normal pre-commit and protected destination refusal in three linked projects. Primary adoption also retained the exact existing Git configuration. Rebuild and check passed with the existing 40 debt findings unchanged. No publication.

Windows npm test on the exported corrected source passed 861 cases plus 16 isolated CLI cases. One permissions-dependent unreadable-file case skipped. An earlier redirected-directory assertion exposed an invalid pointer read and now passes after rejecting a directory marker first. Earlier overlapping runs also hit subprocess deadlines. The final run used the ordinary npm test environment and unchanged deadlines.
