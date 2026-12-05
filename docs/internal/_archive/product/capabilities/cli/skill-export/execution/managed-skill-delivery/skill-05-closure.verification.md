# Managed skill final qualification and archive handoff

<!-- mdcomposer:meta
title: Managed skill final qualification and archive handoff
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-02
-->

## Scope and authority

The owner requested closure and archival where the first-adopter feedback confirms successful skill use, and added host-specific invocation guidance. Source: user:2026-12-02:claude-feedback-closure-and-invocation, including the subsequent explicit invocation/reference/runtime and sole-copy clarifications. This record qualifies managed-skill delivery; it does not close unrelated setup defects or downstream packet checks, authorize publication, or replace a real personal skill installation.

## Required check mapping

| skill-05 check | Actual evidence and scope |
| --- | --- |
| check-1: exact packed/global/two-repository identity | The [candidate handoff](../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/release-candidate-handoff.verification.md) identifies source bae59302 and tarball e28cffc94a6d0c334adc3bce2955d0bf370fa9d34b4072d2bf57b7f87e3357d9. The [publication verification](../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/npm-publication.verification.md) records matching anonymous registry bytes and twelve fresh global/local/API/export checks. These identities remain historical exact-artifact evidence; this documentation reconciliation is not a rebuilt or newly published candidate. |
| check-2: actual selected-host invocation/resources/runtime/identity | The [Claude field review](./skill-03-adopter-feedback.verification.md) records the owner's explicit published user-scope skill invocation, bundled references/runtime and absence of a competing Claude Stavel copy. The exact candidate handoff supplies successful native Codex project invocation/resource/runtime evidence, including explicit selection in the presence of the preserved same-name user skill. Host/profile limits and unmeasured automatic duplicate-name precedence remain explicit. |
| check-3: managed lifecycle and preservation | The candidate handoff's exact-artifact lifecycle trial records first/repeat/saved-user setup, same-version refresh, refusal and removal. The [refresh/removal qualification](./skill-04.verification.md) and [independent review](./skill-04-review.verification.md) additionally cover controlled cross-version update, interruption/resume, receipt integrity, additions/edits, unavailable sources and selective removal. No npm hook, implicit download or baseline upgrade is inferred. |
| check-4: defining-property and process receipts | The [CLI verification](./managed-skills-cli.verification.md), refresh records and candidate handoff retain actual commands, exits, source/destination hashes, real process-death recovery, no-write/refusal claims and independent artifact reviews. The new Claude evidence is explicitly user testimony rather than invented process logs. |
| check-5: integrated tests and structural checks | Current invocation/export/help checks and full-suite results are recorded below. The candidate handoff separately preserves its actual eight-cell hosted source matrix and original failures/corrections; a later local documentation run is not represented as new hosted CI. |
| check-6: downstream handoff | skill-01 through skill-04 are now canonically complete. After skill-05 completion and packet closure, INIT-01 may consume that real upstream endpoint. INIT-04, onb-04/05 and the distribution release gate retain their own checks. No future downstream completion or prerequisite hash is fabricated. |

## Current verification

The source skill, public skill/workflow guides, README and readable CLI help now distinguish Claude `/stavel`, Codex `$stavel` or a selected `@stavel` mention, and terminal `stavel <command>`. The existing native skill name already exposes Claude's slash command; no second command file was created.

An actual fresh standalone export to a temporary path passed preview and application. Its SKILL.md contains all three invocation forms, its manifest reports framework 0.1.0, and its own bundled runtime prints the matching help from outside the checkout. The export contains no duplicate `.claude/commands/stavel.md`. The Codex default prompt retains `$stavel`. This proves exported bytes/help behavior, not a new model invocation. The already installed and published 0.1.0 bytes are unchanged by the documentation task.

The initial and post-guidance `npm run check` invocations returned zero diagnostics. The original first-install capture's unchanged request-ID retry still returned its existing identity after adding the follow-up; no original source payload was replaced. `git diff --check` passed.

The current default Node 20.19.6 full run completed 494 cases: 490 passed, three failed at unchanged subprocess time limits and one was skipped. The failing cases are manual-init repeat (30 s), guarded init (45 s) and legacy preview (15 s), the same three recorded by the shared-ideas-home task. The current log is `%TEMP%/stavel-claude-feedback-invocation-tests-2026-12-02.log`. Retain this failed aggregate result; an isolated pass does not make that run green.

The focused unchanged Node 20 rerun selected those three cases: two passed, the guarded-init case failed, and eleven unrelated cases were filtered out. Initial guarded init passed at 39.536 s within its original 45 s limit; the following repeat exceeded its unchanged 30 s limit. Manual adoption/repeat and legacy preview passed in isolation. This differs from the earlier shared-home task's all-three-isolated-pass observation and does not establish the cause of timing variability. The current log is `%TEMP%/stavel-claude-feedback-node20-isolated-2026-12-02.log`.

The full serialized Node 24.23.0 run completed all 494 cases: 492 passed, one package case failed and one platform case was skipped. All init cases passed with their original limits. The sole failure was a harness error: direct test-runner invocation omitted npm_execpath, and the package case correctly required the npm environment before doing any package work. It is not recorded as a green aggregate run.

The package case was then rerun through the actual Node 24 npm CLI using offline npm exec. The verified npm environment pointed to that runtime's npm-cli.js; the unchanged offline install/export case passed (one test, zero failures/skips). Thus all 493 executable cases have actual passing Node 24 results across the full run and the corrected package invocation. This is a reconciled harness correction, not a claim that the initial failed run passed or that Node 20 timing was fixed.

Node 24.23.0 is the already measured working native-host route; its executable was rechecked against recorded SHA-256 1a86b01b32f129527aaf4226c334a8f75a0d318fd021c9f05112f3b8bac08c25. The serialized run used all thirty freshly built source-mapped test bundles, preserving all assertions and subprocess limits. Stale bundles from earlier inventories were not selected. No product code, machine default runtime or Git guard was changed to obtain this runtime/scheduling profile. Raw Node 20 full/isolated and Node 24 full/corrected-package logs are retained under `.stavel/runtime/claude-feedback-acceptance/`, with receipt hashes.

## Semantic review and remaining work

The review maps each required check to concrete existing evidence and the new owner observations, keeping implementation, byte integrity, host behavior and CLI command success distinct. Managed installation/update/removal/recovery and the observed host entrypoints meet this packet's bounded endpoint. Claude skill success does not prove scalable scans: the owner reports init and doctor still failing on the large repository, now linked to the existing scan idea. Other unmeasured host/scope/version/plugin/enterprise/remote combinations remain unqualified; no universal precedence or compatibility claim is made.

Qualification decision: the already published managed-skill endpoint is complete for the observed profiles, supported by its exact-artifact clean hosted matrix, installer/lifecycle/ownership tests, actual native Codex evidence and the owner's independent Claude confirmations. Current guidance/export checks and reconciled Node 24 cases support this reporting/invocation update. The current Node 20 timeout findings remain unresolved with the unfinished init/onboarding work; no clean default npm test run or future-release approval is claimed. This decision preserves every required check and its actual result rather than inferring unrelated command success from skill loading.

Close and archive the managed packet with the supported operations, preserving its proofs and updating dependent references. Complete the upstream qualification gate in INIT-01 using the actual closed packet. Keep final combined-init, onboarding and release verification open until their independent checks pass. Publication of 0.1.0 remains a separately completed historical action.
