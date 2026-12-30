# Legacy reference inventory qualification

<!-- mdcomposer:meta
title: "Legacy reference inventory qualification"
kind: verification
state: draft
audience: internal
owner: repository-maintainer
updated: 2026-12-27
-->

[Execution plan](consolidated-foundation.execution-plan.md), TASK 90e9e26d94d4.
Same allocation, first two builds, policy and delegation as
[pack and defect verification](pack-defect.verification.md). Prior discovery
could not group resolved historical references across their different bases.
This inventory is advisory. No original was converted, edited or published.

## eng-13 reference preservation

F12, F31. Reproduce with legacy-inventory, legacy-references and resolution
CLI tests. Check original owner-relative and root-relative pointers, four
release criteria, indirect links, qualification proof and outstanding
publication authority. Compare API and CLI preview digests, inventory and
before/after snapshots on both stores. Preview emits no operations. Refuse
apply and stale input. Discard preview for recovery. Retain archive, receipt
and tombstone history without converting sources.

First correction bound missing tracked manifests, malformed issue and
tombstone lists, incomplete proof, conflicting identities, late references,
mixed locators and missing binary links. Preserve unrelated deletion handling.
Second correction separated equal GitLab project and issue numbers on distinct
hosts. Both original URLs survived the earlier grouping, but the reported
issue count was wrong. Include instance and object type in identity and
refuse conflicting locators. Provider-specific live semantics remain outside
this proof.

Independent review passed all three packet checks on Windows and Linux
with Node 20.19.6. Each ran 18 probes without skips on this build.

1. Both stores retained one source, one indirect GitHub issue in three
   locations, two separate GitLab instances and all four criteria. Compare
   work identity, qualification bytes and blocked publication before and
   after read-only mapping.
2. Refuse missing packets, inaccessible archive, deceptive host or query,
   uncertain owner, ambiguous base, duplicate identities, stale proof and
   unresolvable links including wrong case. Preserve sole-source narrative.
3. Compare snapshots and repeated digests after restoring fixture input.
   No emitted operations, provider calls or writes. Discarding the preview
   left original issue evidence intact.

| Input or output | SHA-256 |
| --- | --- |
| Integrated inventory | `19bebb741c55bf4fd5c7033e25fa08654699d94b9134c93a13d3c70c80c68680` |
| API | `16db3fa8721c1ee33f1d51d7f89ef8ca0c1de7ed95314e4427e7cb42766a1c49` |
| CLI | `8b78c507c596c04fc71c27353ba627fa2b0961102aba53b68e5755d59e036c82` |
| Runtime | `4c062c953df0e6872ca328ec69f2df0b9f2858ce742ece24325e72c34147c02e` |
| Independent probes | `813629371970a15ac2405daf920fe839eae70bd7f4141c66599794c7b99d841b` |
| Projected fixture | `6bc24aa591a20a375ecdc53fae12b8680f9a8d4f03423a9d8bca408a10815950` |
| Local legacy report | `657fe3b9a58916207adc9b63afe1869b4044154ea4ffcb3974bd1ae743a9e7c7` |

Run `npm test` (1,040 passed, one permission skip), `npm run check` (zero diagnostics, 40 existing
debt findings) and `git diff --check`. Repeat on Ubuntu with the staged
catalog and legacy suites above, assessment, defect, subject pins and
philosophies CLI. All 40 focused Linux checks passed. The private inventory
ends in review101213c.json. Historical approvals and predecessor unchanged.

Run `node dist/stavel.cli.cjs work legacy-inventory --json` before changing
the working set. Five groups, 32 work items, 13 issue keys. Five findings
prevent mapping here. The typed adapter task has two uncertain story bases
including history. Owner labels differ from the register for deferred API
adapter enforcement, version alias and configuration profile ecosystem cutover.
Preserve the sources. Do not deduce missing associations or authority from
these findings. Carry them to retirement and final review. Local work review
retains all three unresolved TASK criteria.
