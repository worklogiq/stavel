# Git guard structure and test colocation

<!-- mdcomposer:meta
title: "Git guard structure and test colocation"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-03
-->

## Authority and preserved contract

Source: user:2026-12-03:lint-config-ratchet-prettier, through the integration owner's delegated guard refactor. The owner requested smaller cohesive files, local formatting and ratcheted lint adoption. This refactor is AI-assisted and nondeterministic; its selected module boundaries require review. Fixed serialization, AST comparisons and passing tests establish their stated preservation properties rather than semantic approval of the architecture.

The [commit-safety design](commit-safety-hooks.design.md) and [guard-controls decision](git-guard-controls.decision.md) remain authoritative. Branch/destination restrictions, explicit control scopes, pinned runtime ownership, stale-input checks, exclusive locks, activation order and preserving recovery are unchanged. No live repository guard was disabled, bypassed or reconfigured by this refactor. No commit or publication occurred.

## Cohesive module boundaries

After the selected Prettier formatting, the original production file had 1,511 physical lines and its focused suite had 878. The preserved [public compatibility entrypoint](../../../../../../src/git-guard/git-guard.service.ts) now has 19 lines. Its six public types and twelve public functions remain available with the same names.

Production collaborators live in src/git-guard:

| Responsibility | Owner |
| --- | --- |
| Public/domain record shapes | git-guard.types.ts |
| Policy and activation-descriptor schemas | git-guard.schema.ts |
| Committed policy/default-definition resolution | policy.service.ts |
| Argument-safe Git queries, path/mode/runtime facts | repository.service.ts |
| Owned launcher/runtime asset identity | assets.service.ts |
| Setup/integration findings | inspection.service.ts |
| Asset plans and compound-plan augmentation | installation.service.ts |
| Checked writer identity and locks | coordination.service.ts |
| Exact before/after activation receipt snapshots | receipts.service.ts |
| Fresh activation and installed-state preconditions | activation-preflight.service.ts |
| Activation effects | activation.service.ts |
| Checked receipt transitions and resume/rollback | recovery.service.ts |
| Explicit local/repository/invocation controls | controls.service.ts |
| Actual pre-commit/pre-push evaluation | hook.service.ts |

All 14 production files are below 500 lines; the largest is recovery.service.ts at 236. Shared records have one definition rather than copied interfaces. The local module import graph is acyclic. Planning's activation-descriptor validation imports the concrete schema, and the Git CLI adapter imports the concrete hook evaluator; these narrow imports avoid pulling installation through the compatibility facade into those lower-level paths.

## Preserved test responsibilities

The original 29 named cases, their bodies and all assertions were retained in four colocated suites:

| Colocated suite | Cases | Scope |
| --- | --- | --- |
| controls.service.test.ts | 6 | Explicit local/repository/command controls, persistence, integrity and foreign-lock refusal |
| installation.service.test.ts | 10 | Policy, inspection, setup preview/repeat, unsupported integration, clone activation, pins and explicit upgrades |
| activation.service.test.ts | 6 | Stale inputs, concurrent changes, activation interruption, exact receipt recovery and foreign lock preservation |
| hook.service.test.ts | 7 | Actual commits/pushes, detached HEAD, relocation, missing Node, branch-case/ref storage and malformed push input |

The largest test file is 325 lines. The shared git-guard.fixture.ts is 106 lines and owns the real temporary-Git setup and snapshots. Production declarations explicitly exclude *.fixture.ts; the existing package-content assertion also rejects fixture sources/declarations alongside tests. The fixture is test support, not a production service or artificial test case.

## Executed evidence

On Windows with Node 24.23.0, the four suites ran against a newly built isolated, self-contained Git-hook runtime: **29 passed, zero failed, zero skipped**, 88.47 seconds with file concurrency one. The cases execute actual Git against temporary repositories/remotes and exercise preservation, refusal, interruption and rollback. They do not perform Git actions in the contributor workspace.

An AST comparison independently confirmed that all 58 original top-level declarations retain their contents and all 29 original test calls retain their names and assertions after relocation. The facade exports match the original six types/twelve functions exactly. These checks support refactor preservation; the behavioral cases independently exercise the guard mechanisms.

TypeScript no-emit validation and isolated production declaration emission passed. No test or fixture declarations appeared in that output. Prettier 3.10.2 with the repository's width-100 configuration passed for the new/affected TypeScript files, and scoped git diff --check passed. No global build or installed runtime replacement was used for this focused increment.

Raw local receipts under .stavel/runtime/guard-refactor include the original source/test bytes, production-map.json, test-map.json, structure-verification.json, isolated declarations/runtime and focused.log. The integration owner retains full npm test, npm run check, selected repository lint/baseline adoption and final package verification; this focused result does not prefill those outcomes.
