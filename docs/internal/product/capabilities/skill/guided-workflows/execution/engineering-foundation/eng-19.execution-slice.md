# eng-19 - Retire native story production

<!-- mdcomposer:meta
title: "Retire native story production: Execution slice"
kind: execution-slice
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-12-26
-->

## Scope and authority

Planning, distribution and skill guidance owns this increment under the [approved design](../../engineering-foundation-approval.decision.md) and [TASK](../../../../../../tasks/task-unify-native-engineering-work-and-documentation-90e9e26d94d4.recon.md). Follow the [verification contract](engineering-foundation.execution-plan.md#verification-contract) and [migration safeguards](engineering-foundation.execution-plan.md#migration-and-rollback). No execution authority accompanies this draft.

Require the integrated prerequisite revisions listed below and verify current inputs again.

## Contract to preserve

Replace the help boundary that searches for story wording before cutting producers. Verify retained historical roles cannot be requested through a generic renderer. Test false as a compatibility no-op. Preserve real external stories without generating replacements.

## Implementation boundary

Cut over catalog, packet planner, direct artifacts, configuration, prompts, questions, help and portable assets together. Keep historical readers and external story inputs. Support reviewed policy alignment and source-preserving migration in isolated fixtures.

F11, F12, F31, F33 governed by [the primary design](../../../../cli/planning/story-retirement.design.md).

**Acceptance endpoint**

No current route offers or creates native stories. Explicit incompatible legacy policy is actionable and preserved.

## Verification and recovery

- Exercise ask, ask-when-relevant, never, always, explicit false, true and storyContent in library, source, installed CLI and skill. Verify always requires explicit resolution and generation requests exit 1 without writes.
- Check old previews, mixed clients, recovery, custom templates, relocated roots and archived proofs. External inputs and historical associations survive. Verify no replacement work or implicit export.
- Recovery. Quarantine incompatible clients. Recover only the exact interrupted operation. Restore prior compatible configuration and readers together without re-enabling production on current paths.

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

Dependencies: [eng-13](<eng-13.execution-slice.md>), [eng-14](<eng-14.execution-slice.md>), [eng-18](<eng-18.execution-slice.md>)

## Result and evidence

Use the checked packet operation to record observations and review against the exact candidate. The planned check descriptions below are acceptance requirements.

<!-- stavel:execution
{
  "checks": [
    {
      "description": "Exercise ask, ask-when-relevant, never, always, explicit false, true and storyContent in library, source, installed CLI and skill. Verify always requires explicit resolution and generation requests exit 1 without writes.",
      "evidence": "Exercise ask, ask-when-relevant, never, always, explicit false, true and storyContent in library, source, installed CLI and skill. Verify always requires explicit resolution and generation requests exit 1 without writes.",
      "id": "check-1",
      "required": true,
      "state": "unavailable"
    },
    {
      "description": "Check old previews, mixed clients, recovery, custom templates, relocated roots and archived proofs. External inputs and historical associations survive. Verify no replacement work or implicit export.",
      "evidence": "Check old previews, mixed clients, recovery, custom templates, relocated roots and archived proofs. External inputs and historical associations survive. Verify no replacement work or implicit export.",
      "id": "check-2",
      "required": true,
      "state": "unavailable"
    },
    {
      "description": "Recovery. Quarantine incompatible clients. Recover only the exact interrupted operation. Restore prior compatible configuration and readers together without re-enabling production on current paths.",
      "evidence": "Recovery. Quarantine incompatible clients. Recover only the exact interrupted operation. Restore prior compatible configuration and readers together without re-enabling production on current paths.",
      "id": "check-3",
      "required": true,
      "state": "unavailable"
    }
  ],
  "evidence": [],
  "packetId": "engineering-foundation",
  "schemaVersion": 2,
  "sliceId": "eng-19",
  "status": "planned"
}
-->
