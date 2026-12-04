# Release source byte-preservation repair

<!-- mdcomposer:meta
title: "Release source byte-preservation repair"
kind: verification
state: complete
audience: internal
owner: repository-maintainer
updated: 2026-12-02
-->

PASS for the selected raw-byte preservation and mechanical LF preparation. The integration owner routed the user's 2026-12-02 ready-to-publish roadmap instruction and explicitly selected this scoped repair after all eight local matrix cells passed. This record does not authorize staging, a commit, a main write, registry publication or tag changes. Those actions were not performed here.

AI-assisted migration or repair: the proposed changes involve nondeterministic agent judgment. Review the actual diff and verification; deterministic plan application does not prove the proposed changes are correct. The integration owner visibly warned before implementation. The retained plan records agent-assisted provenance and the actual user/integration-owner/audit source; it is not relabeled deterministic.

## Defining problem and selected boundary

The existing [Git attributes](../../../../../../../.gitattributes) default to LF storage and already preserve specified configuration and hash-bound history. The read-only audit used actual git check-attr and git hash-object --stdin --path without -w. Three active formal pins would fail if their current CRLF bytes were stored as LF:

| Pinned file | Current raw SHA-256 retained | Rejected LF SHA-256 |
| --- | --- | --- |
| INIT-00 (archived; see historical context), external prerequisite for managed refresh | 74fe9ea624dd79945313823b8398ee29c1351bf130673433830b71ef732c4179 | 2872b3297f2e411d3452fbdef0ad785152941f57f033b9ff408d1c035e515785 |
| skill-02 (archived; see historical context), external prerequisite for initialization preparation | 015d5baa80a9728fe5704ec5d09c38a58db0279e4574a884c12c04c75cc03703 | 9b143776509bf242f1e43dbf2d04b0c97866df3e3eca25a7b1e4d7b0379f84b0 |
| [Framework requirements](../../../framework/framework.requirements.md), completed skill-01 check source | e4fab3a5b3206e3d91a33f074196787c8f6b07e9a4948061f57ed8c2c0a48012 | 0b8fcdee0a68d08404e2a39ba4e46e748dd140ec460d3302e7f922ecf17c4d91 |

The integration owner selected exact -text exceptions for those three files, the other eight already-complete canonical slices and the historical guided-workflows-delivery.verification.md. There are twelve unique exceptions: all ten completed slices, the framework requirements and that historical closed verification. Existing attributes remain intact. No blanket exception for mutable owner documentation was introduced.

All selected/hash-bound source designs and closed verification evidence retain their raw bytes. Eighteen other unpinned mutable owning design documents received only CRLF-to-LF storage normalization under the existing LF policy. Two unpinned archived delivery prose files likewise received only newline normalization matching their already-canonical Git storage. No design wording, metadata value, semantic state or historical hash was revised. This distinction was explicitly clarified before those files changed.

## Checked application and actual verification

The agent prepared a reusable mutationPlan with all original audited source inputs, formal pins and preservation inputs bound to their actual hashes. Its reviewable preview contained 153 operations: one attributes update and 152 strictly UTF-8, nonbinary CRLF-to-LF conversions. Every proposed normalized file matched the independent audit's actual Git clean representation. Original idea captures, closed verification files, the selected configuration baseline and vendor archive were excluded from normalization.

The actual dry-run returned ok with 153 proposed changes and performed no application writes. Checked application completed all 153 operations under the existing owning migration journal. This uses recoverable filewise writes; it is not an atomic whole-repository swap. No proof checksum was refreshed to conceal a conversion.

Post-application observations passed:

- All 44 formal pin references across 30 unique files still match their original raw hashes. All four active packet readers validate their design, prerequisite and completed evidence inputs.
- All ten completed canonical slices and the selected closed verification evidence retain their original bytes. Canonical lifecycle/check values and existing proof sources were not rewritten.
- Parsed JSON values, original idea-capture bytes/identities, configuration baseline bytes and vendor archive bytes are unchanged.
- All 153 operation destinations match the reviewed plan's exact after hashes. Every audited source's working bytes equal the actual future Git clean representation under the new scoped attributes.
- The Git index hash is unchanged: nothing was staged. git diff --check passed. No commit, build, broad suite, npm publish or host installation was performed by this repair.

The initial post-application reporter called readExecutionPacket with the wrong argument signature after its other preservation checks. Application had already completed and the owning journal was complete. The reporter was corrected and verification resumed read-only from the validated journal, without replaying source effects. That reporting failure is retained explicitly; it was not a product failure or a reason to weaken any check.

## Retained identities and subsequent qualification

| Retained record | SHA-256 |
| --- | --- |
| .stavel/runtime/distribution-readiness/git-byte-preservation-audit.json | dd0773fe03c47382474099d0608c0a7b5bdaa335894776e6cd67625544e54245 |
| git-byte-preservation-repair.plan.json | 7c884360bb93f0ff99b7612e04c50c1f9c14e946ae9176f2e251bceac60b3cd6 |
| git-byte-preservation-repair.result.json | e8711b07672cd55c5d2284a701d83bbdce7c5f10ee643343f170b52054669fa9 |
| git-byte-preservation-repair.final-check.json | 8c4fc359b1edaf0d3db925467d4d4806c5410e0218171ef12b48784d90bb1dd3 |

The checked plan ID is d6a012332c2418494da95fea200552cd7af489cfc4a98187a1ca8139a0b8e2d8. Its owning journal is .stavel/journals/d6a012332c2418494da95fea200552cd7af489cfc4a98187a1ca8139a0b8e2d8.json. The ignored helper, before snapshots, preview/dry-run and complete after-identity receipt remain beside the audit. They distinguish current preservation from historical source inventories.

The eight-cell matrix retains its original 461-file fingerprint 84380e7c90cb41391a907bb55c0f68ff681821039acebed68ef67859848b1f5a as an actual pre-normalization snapshot. LF preparation changes later source/catalog/export content identities. The integration owner must qualify the final LF source, subsequent selected documentation edits and new candidate separately. The held emitted CLI e1421718bcc125d3d3e0ec8af28f025302469f3870f5e9572b970c3993f80221 was not rebuilt by this repair; its post-normalization identity is a subsequent build check, not a result invented here. Real host, exact-revision hosted CI and publication gates remain independent.

## Historical context (archived)

- [skill-02](../../../../../_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-02-managed-core.execution-slice.md)

- [INIT-00](../../../../../_archive/product/capabilities/cli/initialization/execution/release-init-integration/init-00.execution-slice.md)
