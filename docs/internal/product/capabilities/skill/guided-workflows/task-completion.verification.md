# Local TASK completion qualification

<!-- mdcomposer:meta
title: "Local TASK completion qualification"
kind: verification
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-28
-->

The maintainer reported independent PLAN review and approved both slices
in instruction 3082304c-5dad-4219-bf55-fee859825c21 on 2026-12-28.
[Plan](task-completion.execution-plan.md) SHA-256
`dedc46daaf40c10adeac5aa7bbf6b3fafa8ceac070e30570181e8051258a9335`.
The [design](../../cli/work-management/task-completion.design.md) revision is
`e5a551028f2106795aff8e55aeac8ac6d1b87cf145239bc402c5f7b7760fd172`.
This supplements [eng-23](historical-reconciliation.verification.md).
The 26 completed slices and their 93 passed checks describe the earlier
implementation. The protected TASK fixtures in [eng-21](checked-closure.verification.md)
are historical. Separate defect retest and protected non-TASK controls still apply.

## Reproduction and observations

Use Windows, Node 20.19.6 and npm 10.8.2. Run the colocated work, CLI and
activation tests through npm test. Copy the package sources to a clean directory
without vendor inputs. Install the frozen dependencies, build, pack and install
offline, export the installed skill and move it. Inspect help, status, work review
and the [structured update contract](../../../../../public/framework-cli.contract.md#native-task-completion)
against both stores. Compare each write with a fresh read.

- Seed unfinished A, B depending on A with a failed check, and C depending on B.
  Preview and then run `work complete --id B` with the actual B identity.
  The direct request finished B once. A stayed unchanged. B kept its unresolved
  dependency, mixed results and literal acceptance. C still waited for B.
  Reviewed completion refused missing coverage, changed outputs and blocked work.
  Reopening invalidated the earlier direction. Successful reviewed completion
  bound the criterion revisions, observations, philosophy assessment and current
  output hashes without a proof file or additional approval.
- The focused combined run passed 71 tests across assessment, delivery review,
  completion, work, defect, packet and CLI callers. Interrupted old sealed TASK
  journals with intervening edits refused recovery. With original bytes restored,
  recovery retired the request without applying a status. Non-TASK receipt expiry
  and interrupted recovery remained covered. Follow-up packet testing confirmed
  that absent protected review infrastructure still prevents packet progression
  while explicit TASK coordination leaves incomplete slice bytes alone.
- The isolated WorkLogiq fixture exercised VIBE with an unresolved blocker.
  A bare completion failed, explicit direction preserved the failure, and execution
  context remained enforced. All ten activation cases passed. No real preset was
  activated. A local source field records direction without authenticating a person.
- Independent review ran 34 installed and relocated CLI calls. It found that human
  status hid B's failed result and C's dependency. After correction all four
  combinations of runtime and store showed both facts. The focused dependency and
  review cases passed again in both stores. The independent reviewer confirmed
  the original three criteria for local scope, including the preserved five
  non-primary links, historical inputs, retired story production and ownership.

## Integrated identity

The final local CLI SHA-256 was
`94caf1390f6f66901e28f89dcf23207110f088afe1f46b39e8b86b08d48f679f`.
The runtime SHA-256 was
`3fa58c6ab3f55efa56285fd98da979bf8489c7507c6cc791595b5427330e669c`.
See [dependency qualification](../../../contracts/distribution/published-mdcomposer.verification.md)
for separate adoption evidence. Keep documentation ancestry and configuration
adoption pending. No remote freshness, activation, publication or delivery is inferred.

## Regression boundary

The broad npm test run passed 1178 cases plus 16 isolated CLI cases.
The unreadable package input test skipped because the host could not enforce
that permission restriction. No case failed. Test discovery excludes ignored
verification copies after the first run discovered prior source snapshots.
During the broad run, the CLI mutation route was extracted, old journal
retirement and packet isolation were hardened, and the status finding was fixed.
Rechecked affected behavior separately on the integrated build. The package
and caller replay passed 87/87 after copying the missing VERSION and
CONTRIBUTING.md inputs into the disposable source tree. The final packet
guard case and all four completion and status cases passed. These overlapping
runs are separate evidence, not additive coverage.

## Verification correction before integration

The maintainer's follow-up d4525df2-4165-49d4-86ce-03ec9d2d5be5 identified
false passes on the preceding build. Reproduced through the public API on
both stores with verified A, dependent B and C waiting on B. A failed required
replay in results, a passed result with failed state, and a mixed array each
completed B and incorrectly cleared C. A single failed result refused.

Reopened only the foundation TASK. The correction uses the same assessment
for current work, stored completion and dependencies. The [verification
contract](../../../../../public/framework-cli.contract.md#reading-task-verification)
defines supported claims. Repeat the colocated completion and packet cases,
including historical reads before and after reopening. All twelve focused cases
passed after blocking edits that could otherwise revive old approval and
rejecting required checks marked excluded. Also check explicit applicability
against an inapplicable result. Preserve raw observations when completing by
request. The prior runtime identities and test counts above identify historical
runs. Use the subsequent reviewed event on the foundation TASK for the final
candidate and independent disposition. The separate dependency review continues
to bind its own sources and archive.
