# Context and protected exchange qualification

<!-- mdcomposer:meta
title: "Context and protected exchange qualification"
kind: verification
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-27
-->

[Plan](consolidated-foundation.execution-plan.md), TASK 90e9e26d94d4.
Eng-17 covers F08, F13 and F19. Eng-16 covers F27 and issue 27.
The context owner independently reviewed exchange. The distribution
reviewer independently checked context. The coordinator integrated CLI,
library, configuration writer protection, historical packet handling,
help, public and portable documentation. The exchange owner used an
isolated copy until staged probes passed. No shared builds by workers.

| Identity | SHA-256 |
| --- | --- |
| Context allocation | `d565bca18f011dec121861f39863f701eee6171d87b8fe29ac4f4686571c37af` |
| Exchange allocation | `dea4e3962c4fc76a37c58ddab3660c4a44b312e32ba839ca85ee643d120cf957` |
| Context parity correction | `0ea1b31364b408f9521628d9784bab71b72c4400e80e5e1691f4b9f07d311ff0` |
| Staged exchange review bundle | `5928660e0e43961c4563217c4a8fa40ee0ac209c2091bac6a162dd422813b75d` |
| Integrated inventory | `e70ee2328e67903509a001b46d4b1c2b0b20d7a4e5f75ba1dbc97f6d2518fb23` |
| CLI | `ae89ce68cf436834ab5475922d347b670bd9674114534970bae29ce163331f24` |
| API | `beaf74451572a366d2ec03d1432c810550f56839a3ce8695e6a03ca20529628e` |
| Runtime | `cfe61793832d31be8e89a9b0cfbd872eaaefc8824959cce4723184918d75102a` |
| Configuration explanation | `e6fc514b7e0ef355df1261985b3abbe372fd48cafe49f75a5585735926ffb6ff` |
| Offline tarball | `74067d1d7700ea88761d60426cdf33bb49da3facd8ec4cc8df41645336909227` |

## Context acceptance

1. The eng-14 build rejected context and required separate artifact and
   concept reads. Repeat R2/D2 from engineering-context.service.test.ts.
   Design is stale, public documentation missing and TASK-103 visible.
   Inspection exits 0. Enforced check exits 1 with the same blockers.
   No implied authority. The first offline package and exported skill
   differed only in asset catalog serialization. Bind canonical catalog
   content in engineering context. Keep exact package identity separate.
   On the same target the API, CLI and relocated skill now agree. Changing
   delivery meaning invalidates the digest. A first design remains authorable.
2. Refuse unbound numeric stages, stale text, changed principal or scope,
   hidden configuration, partial history, concurrent edits and empty review
   substitutions. Include both ends of moves and all Git layers. Preserve
   index and repository snapshots. Keep disabled rules and debt visible.
   No network, generated cache or setup writes.
3. A07 through A10 and A24. Exercise checks-only and disabled tracking.
   I1 to I2 to I3 changes intent without adoption. Reopen the UI decision
   and contradicted exclusions, distinguish obsolete answers from unknown
   history and preserve explicit defaults. Inspect optionality, applicability,
   validity and support separately. Independent review found the planner
   dropped metadata on unchanged v1 decisions. Preserve extended records,
   refuse incompatible replacement or deletion and refuse unsupported v2
   inputs. Existing authority remains mandatory when a verifier is absent.
4. Withdrawal leaves configuration intact. Incomplete required work blocks.
   The first-npm-release archive exposed a false live blocker. An implicit
   terminal packet now reports historical diagnostics without contributing
   current proof. Reopening, active or paused shared use and explicit selection
   still require strict verification. Run `node dist/stavel.cli.cjs context
   --stage design --json` in this candidate, then repeat with `--input
   docs/internal/_archive/product/contracts/distribution/execution/first-npm-release-validation/packet.manifest.json`.
   The first reports observed planning, warning, effective stavel.intent,
   34 findings and partial associations. The second blocks for changed design.
   No archive repair or exemption. Retain missing role, alignment and
   [offline association](offline-associations.verification.md) findings.
   The confirmation and verdict readers remain eng-20 and eng-21 obligations.

## Exchange acceptance

1. The prior callback produced two synthetic creates across promotion.
   The protected writer binds native identity to destination independently
   of workflow. Race two requests and count one dispatch. Deny a middle
   batch row and preserve previous results without attempting later rows.
   Persist the verified receipt before linking. Reject stale drafts and
   include superseded approvals in the reviewed preparation so editing A to
   B to A cannot revive the first grant.
2. Lose the response, receipt write or claim persistence. Require durable
   custody and independent event verification. No retries, redirect or
   second writer. A missing or ambiguous observation leaves one claim held.
3. Replay the marked issue example. Refuse removed or duplicate markers,
   rewritten content, unqualified routes, stale classifications, unsupported
   carriers and missing history. A supplied observation requires complete
   inventory and independent corroboration. Deny closing syntax and private
   links in outbound text. Manual release remains pending until verified.
4. Recheck policy before link repair even after confirmed creation.
   Retain legacy receipt reads and reconciliation. Refuse legacy dispatch.
   Require verified custody continuity and resolution of earlier claims
   before handover. Recovery never creates or deletes provider objects.
   The permanent tests and independent probes cover the corrected approval,
   evidence, draft and policy findings. Controlled adapters only. Live
   provider guarantees, ledger provisioning and actual handover remain
   outside local verification.

## Verification and adoption

Run `npm test` (1,096 passed, one Windows filesystem permissions skip), `npm run check` (zero diagnostics and
40 existing debt findings) and `git diff --check`. Follow the
[import projection procedure](reviewed-import.verification.md) with
context CLI, context-changes, context-page, engineering-context,
context-decisions, configuration-files, issue-policy, issue-exchange,
tracking CLI, associations, issue-tracking and both issue-export suites.
Ubuntu 22.04, Node 20.19.6, 59 passed without skips. Repeat R2/D2, missing
writer refusal and help against the offline package and portable skill.
Independent exchange review passed 33/33 per platform before integration.
Integrated exchange review passed 28/28 on each platform. Context review
passed 10/10 including cancelled history, explicit selection, shared packets
and deep equality with the exported CLI. Independent projection and probes
used these hashes in order.

- `79a331d6c2cb233b157b631efc554c4b67d80e29031a3db570b83368d955f8d7`
- `9d3bfcf03ea83dba6e07ecf9fe94dfb406530cb4f9c4965108442907c7dac2b1`
- `ac9cad10776d3508c27cdac60bdab94737196094afaad1be19fce6f5679cbba4`

Private inventories end in review1517b.json and review1617a.json.
Cleaned verified projection, package and staging copies.

Release discovery must expose the optional context policy and explicit gates,
writer compatibility and metadata holds, protected submission requirements,
retirement of fresh legacy dispatch and preservation of receipts. Recheck
alignment and applicability on the final candidate. No release or adoption.
