# eng-03 - Recover proof and supersede safely

<!-- mdcomposer:meta
title: "Recover proof and supersede safely: Execution slice"
kind: execution-slice
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-12-26
-->

## Scope and authority

Lifecycle and recovery owns this increment under the [approved design](../../engineering-foundation-approval.decision.md) and [TASK](../../../../../../tasks/task-unify-native-engineering-work-and-documentation-90e9e26d94d4.recon.md). Follow the [verification contract](engineering-foundation.execution-plan.md#verification-contract) and [migration safeguards](engineering-foundation.execution-plan.md#migration-and-rollback). No execution authority accompanies this draft.

Require the integrated prerequisite revisions listed below and verify current inputs again.

## Contract to preserve

Prepare whole successor and pointer as a single reviewed operation. Test competing selection after preview and crash between journal writes. No graph rewrite, copied approval or change to the predecessor.

## Implementation boundary

Implement exact retained-byte recovery and checked successor selection in lifecycle and effects. Preserve historical claims. Map each slice to retained, superseded, pending or requalification with reviewed impact. Warn and cite the source before any AI mapping. Switch the same work pointer only after validation.

F01, F02, F29 governed by [the primary design](../../../../cli/work-management/evidence-continuity.design.md).

**Acceptance endpoint**

One active selection survives recovery. Missing original proof requires fresh qualification with an attributable new decision.

## Verification and recovery

- Recover independently retained originals. Compare exact byte hashes. Show why an editorial link change can retain proof while a changed mechanism stales dependent checks. Require new packet identity and applicable approvals.
- Inject stale scope, missing proof and interruption before and after pointer change. Replay a completed request with no writes. Refuse transformed guesses, blanket hash refresh and competing writers.
- Recovery. Resume or roll back the journal under original preconditions. Keep predecessor and intervening edits. Reverting a selection cannot restore stale approval.

### Source designs

- [engineering-foundation.design.md](<../../../../../contracts/framework/engineering-foundation.design.md>) — SHA-256: `e31d4a5a35ed26c47bdaf0ed0b1409255adbe62ebe3eea62474d409f2e55f940`
- [native-engineering-work.design.md](<../../../../cli/work-management/native-engineering-work.design.md>) — SHA-256: `9bdfbf14371b7895307e06d629e90702b63bea7236e6a1c806d13b88c0a28fd9`
- [tracker-interoperability.design.md](<../../../../cli/work-management/tracker-interoperability.design.md>) — SHA-256: `77120cdce9dabb2e5f05b2fa415a6dac9fc522ff0e234df06c53e5dbfcad849e`
- [story-retirement.design.md](<../../../../cli/planning/story-retirement.design.md>) — SHA-256: `9abe8b54be6e40c24663d3551d1a746ff7db2e62de410f2693ab48b8e8a15d7e`
- [work-context.design.md](<../../work-context.design.md>) — SHA-256: `4edc66adf05810d0ca4d9971dcb0fa68f7d20663254a6014c89ecd19785649ac`
- [capability-declarations.design.md](<../../../../../contracts/framework/capability-declarations.design.md>) — SHA-256: `2b6d943445b2801c349d509de8be80c9f58bbdb26eae4f1ab87be685b8c55063`
- [engineering-context.design.md](<../../../../../contracts/configuration/engineering-context.design.md>) — SHA-256: `14d401bc3b96febcb43050811fc534f5e5da4dfaddeb7ebf19c1757dc999bab1`
- [concept-resolution.design.md](<../../../../cli/philosophies/concept-resolution.design.md>) — SHA-256: `137cfa7de07e4dac2b7843e2b926ad943520a30f53f74b6cd7d768d94d0ef7ad`
- [document-integrity.design.md](<../../../../cli/markdown/document-integrity.design.md>) — SHA-256: `dceb1f25b6a064bebc8fc9d39abdee63b0208802f3ba12fa8cacacdedfa9c2e0`
- [evidence-continuity.design.md](<../../../../cli/work-management/evidence-continuity.design.md>) — SHA-256: `44a4be52a6b340618d11d33f0337b63f3823bd51289bc32cab141635b629cbd9`
- [operational-safeguards.design.md](<../../../../../contracts/distribution/operational-safeguards.design.md>) — SHA-256: `fd1c4687dfd0487db3f6131d586a7b9477f7fd02a47c5b79ef370ad120ba41c0`
- [foundation-qualification.test-plan.md](<../../../../../contracts/framework/foundation-qualification.test-plan.md>) — SHA-256: `af2023e6eed585f3dbd3c5a0c8c73d752ccab3cedd3534ac98de309508a72462`

Dependencies: [eng-02](<eng-02.execution-slice.md>)

## Result and evidence

Use the checked packet operation to record observations and review against the exact candidate. The planned check descriptions below are acceptance requirements.

<!-- stavel:execution
{
  "checks": [
    {
      "description": "Recover independently retained originals. Compare exact byte hashes. Show why an editorial link change can retain proof while a changed mechanism stales dependent checks. Require new packet identity and applicable approvals.",
      "evidence": "Recover independently retained originals. Compare exact byte hashes. Show why an editorial link change can retain proof while a changed mechanism stales dependent checks. Require new packet identity and applicable approvals.",
      "id": "check-1",
      "required": true,
      "state": "unavailable"
    },
    {
      "description": "Inject stale scope, missing proof and interruption before and after pointer change. Replay a completed request with no writes. Refuse transformed guesses, blanket hash refresh and competing writers.",
      "evidence": "Inject stale scope, missing proof and interruption before and after pointer change. Replay a completed request with no writes. Refuse transformed guesses, blanket hash refresh and competing writers.",
      "id": "check-2",
      "required": true,
      "state": "unavailable"
    },
    {
      "description": "Recovery. Resume or roll back the journal under original preconditions. Keep predecessor and intervening edits. Reverting a selection cannot restore stale approval.",
      "evidence": "Recovery. Resume or roll back the journal under original preconditions. Keep predecessor and intervening edits. Reverting a selection cannot restore stale approval.",
      "id": "check-3",
      "required": true,
      "state": "unavailable"
    }
  ],
  "evidence": [],
  "packetId": "engineering-foundation",
  "schemaVersion": 2,
  "sliceId": "eng-03",
  "status": "planned"
}
-->
