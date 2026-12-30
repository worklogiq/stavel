# eng-17 implementation task

<!-- mdcomposer:meta
title: "Unified context and stage gates: Execution slice"
kind: execution-slice
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-12-27
-->



Mode: STRICT MODE. Branch/revision: Not selected (working tree); source design hashes are recorded in packet.manifest.json..

## Scope and authority

Link accepted requirement IDs, design/decisions, applicable philosophies, and relevant recon. State changed boundaries and explicit non-goals.

## Contract to preserve

List required behavior and defining mechanisms. Note routine assumptions separately from decisions that change the contract.

## Steps and verification

- Inspect relevant implementation and current user changes.
- Establish reproducing evidence for a defect when practical.
- Make the focused change.
- Run the agreed checks and review omissions/substitutions.
- Update affected canonical docs and report evidence.

## Result

COMPLETE / PARTIAL / BLOCKED. Link actual implementation, verification results, deviations, and remaining decisions. Do not treat planned steps as completed evidence.

<!-- stavel:execution
{
  "checks": [
    {
      "description": "Compare the R2/D2 exports fixture across direct API, CLI and installed bundle. A completed query returns 0 with stale design and missing public docs. The enforced transition refuses. Exercise checks-only and tracking off.",
      "evidence": "docs/internal/product/capabilities/skill/guided-workflows/context-exchange.verification.md",
      "id": "check-1",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Reject ambiguous numeric stages, stale cursors, partial checkout, concurrent edits and empty-diff substitution. Verify no cache writes or network. Check disabled rules and existing debt remain visible.",
      "evidence": "docs/internal/product/capabilities/skill/guided-workflows/context-exchange.verification.md",
      "id": "check-2",
      "required": true,
      "state": "passed"
    },
    {
      "description": "A07–A10 and A24. Return requiredness, applicability, answer validity and source support separately. Repeat I1/I2/I3 with no upgrade. Reject obsolete choices, contradicted exclusions and unsupported legacy writers. Preserve approved defaults. Exercise unavailable association, confirmation and verdict verifiers without optimistic gates.",
      "evidence": "docs/internal/product/capabilities/skill/guided-workflows/context-exchange.verification.md",
      "id": "check-3",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Recovery. Withdraw new views without rewriting policy. Preserve existing command codes and refuse gates when mandatory inventory is unavailable.",
      "evidence": "docs/internal/product/capabilities/skill/guided-workflows/context-exchange.verification.md",
      "id": "check-4",
      "required": true,
      "state": "passed"
    }
  ],
  "evidence": [
    "docs/internal/product/capabilities/skill/guided-workflows/context-exchange.verification.md"
  ],
  "packetId": "engineering-foundation-successor",
  "result": "Integrated context including historical priority and portable parity passed 10 independent checks and dual-platform qualification. Preserve explicit coverage holds.",
  "review": {
    "source": "docs/internal/product/capabilities/skill/guided-workflows/context-exchange.verification.md",
    "state": "passed"
  },
  "schemaVersion": 2,
  "sliceId": "eng-17",
  "sourceHashes": {
    "docs/internal/product/capabilities/skill/guided-workflows/context-exchange.verification.md": "612355f1850f2b4c42ba1507e99b871bbba1975ed04ca97fb420c0fda5154c05"
  },
  "sourceReferences": {
    "docs/internal/product/capabilities/skill/guided-workflows/context-exchange.verification.md": {
      "kind": "object",
      "object": ".stavel-config/evidence/sha256/612355f1850f2b4c42ba1507e99b871bbba1975ed04ca97fb420c0fda5154c05.bin",
      "path": "docs/internal/product/capabilities/skill/guided-workflows/context-exchange.verification.md",
      "schemaVersion": 1,
      "sha256": "612355f1850f2b4c42ba1507e99b871bbba1975ed04ca97fb420c0fda5154c05"
    }
  },
  "status": "complete"
}
-->

## Planned slice contract

Join resolver, work, packet, role and evidence views under one read-only CLI and library contract. Bind pagination and text reads to principal and digest. Resolve named stages and versioned legacy aliases. Keep inspection, authoring, design sufficiency, checks and authority distinct.

Coherent endpoint: Human and JSON views explain the same blockers and next action. An empty project may author its first design while execution stays unavailable.

### Selected verification

- Compare the R2/D2 exports fixture across direct API, CLI and installed bundle. A completed query returns 0 with stale design and missing public docs. The enforced transition refuses. Exercise checks-only and tracking off.
- Reject ambiguous numeric stages, stale cursors, partial checkout, concurrent edits and empty-diff substitution. Verify no cache writes or network. Check disabled rules and existing debt remain visible.
- A07–A10 and A24. Return requiredness, applicability, answer validity and source support separately. Repeat I1/I2/I3 with no upgrade. Reject obsolete choices, contradicted exclusions and unsupported legacy writers. Preserve approved defaults. Exercise unavailable association, confirmation and verdict verifiers without optimistic gates.
- Recovery. Withdraw new views without rewriting policy. Preserve existing command codes and refuse gates when mandatory inventory is unavailable.

### Source designs

- [engineering-foundation.design.md](<../../../../../contracts/framework/engineering-foundation.design.md>) — SHA-256: `5cab3c598801bd9d4ad70fbf21da293c11b17d31b48693d76e597e4194974d73`
- [native-engineering-work.design.md](<../../../../cli/work-management/native-engineering-work.design.md>) — SHA-256: `42abb2b911a946e321c3577746b608b859bc1e8499a91747e5699ae82192d22c`
- [tracker-interoperability.design.md](<../../../../cli/work-management/tracker-interoperability.design.md>) — SHA-256: `2ec2a603384eb7eb989dd92ea123aacecc295a00b010d4171cc8fe16e79fecfa`
- [story-retirement.design.md](<../../../../cli/planning/story-retirement.design.md>) — SHA-256: `9abe8b54be6e40c24663d3551d1a746ff7db2e62de410f2693ab48b8e8a15d7e`
- [work-context.design.md](<../../work-context.design.md>) — SHA-256: `e228c95c86ce08865b6daafc741087ae435e603b15f6491be9a08ce4cdf374f1`
- [capability-declarations.design.md](<../../../../../contracts/framework/capability-declarations.design.md>) — SHA-256: `2b6d943445b2801c349d509de8be80c9f58bbdb26eae4f1ab87be685b8c55063`
- [engineering-context.design.md](<../../../../../contracts/configuration/engineering-context.design.md>) — SHA-256: `dcb3e5a9ba7ed506477c67c2e23959d51069e3ecde9abe5d94c23de3e18ad2ad`
- [concept-resolution.design.md](<../../../../cli/philosophies/concept-resolution.design.md>) — SHA-256: `8acf516f1fff67ba393cb86866a833aa87305cfc00c317c66e4d5f14e2a50e8a`
- [document-integrity.design.md](<../../../../cli/markdown/document-integrity.design.md>) — SHA-256: `dceb1f25b6a064bebc8fc9d39abdee63b0208802f3ba12fa8cacacdedfa9c2e0`
- [evidence-continuity.design.md](<../../../../cli/work-management/evidence-continuity.design.md>) — SHA-256: `a54cc63c45f50dcc4a1789ceac71969fb50c31fe54c7226cf07e0b2fd82d4a6f`
- [operational-safeguards.design.md](<../../../../../contracts/distribution/operational-safeguards.design.md>) — SHA-256: `916fee969dfb5cbe3cb82363a0c235a74f1b6b6b80ddbe27f3402912e0fc072c`
- [foundation-qualification.test-plan.md](<../../../../../contracts/framework/foundation-qualification.test-plan.md>) — SHA-256: `ae68418d2b221f330bb9f0d841af58bb196e86c08ca12b6c6c98d15542e4b01f`
- [release-evolution.design.md](<../../../../../contracts/distribution/release-evolution.design.md>) — SHA-256: `9b138d72f1c53747093a718f6d84a28e3e90558f98d3e56254b9ea203d2786f6`
- [external-tools.design.md](<../../../../cli/work-management/external-tools.design.md>) — SHA-256: `44e1f2f6febe2eadaa5f9e2234bc420f048aa7374448c84d1deab22675d1f006`
- [tooling.philosophy.md](<../../../../../../philosophies/tooling.philosophy.md>) — SHA-256: `84666857006b2b8d1a3c9ce8439d3513a5bba8efe6f6d439c804904428ac1ad1`
- [stavel-governing.philosophy.md](<../../../../../../philosophies/stavel-governing.philosophy.md>) — SHA-256: `287ebc8a79159a1e1f3109bcb3ddc6c059a1d04bed82d986afd0b230d01f645f`
- [project-profile.overview.md](<../../../../../../dev/project-profile.overview.md>) — SHA-256: `b951b135e8e9e9dd783e052aa25b556f88c1348f4b3617a59f7466d650aefde5`
- [CONTRIBUTING.md](<../../../../../../../../CONTRIBUTING.md>) — SHA-256: `578cc2c707c5ce62e7c1381a38c4c9aceb4681933f27a5d864dd32af65dcfa64`
- [npm-release.design.md](<../../../../../contracts/distribution/npm-release.design.md>) — SHA-256: `c03f995451326022e9c881f30138624048e1155aa8050fb96aa8decd7d0d157f`
- [design.template.md](<../../../../../../templates/design/design.template.md>) — SHA-256: `ebd10f1421296cb4fb375a2532e4260a7786041778c705a4e76a52a811212c6b`
- [execution-plan.template.md](<../../../../../../templates/execution/execution-plan.template.md>) — SHA-256: `e242a73dd7fe5c73ee2df6ca223524b2c1e3691542c6d6449d8efbc6746d1e41`
- [successor-selection.execution-plan.md](<../../successor-selection.execution-plan.md>) — SHA-256: `ee773617cb0b97e2e6207d127a524bd064250407bf10e646499150d8b431b748`
- [consolidated-foundation.execution-plan.md](<../../consolidated-foundation.execution-plan.md>) — SHA-256: `ca568fe60caf1b375f7c2dfebee124df4190028d91ebaebb69a54b25d82adda8`

Dependencies: [eng-04](<eng-04.execution-slice.md>), [eng-08](<eng-08.execution-slice.md>), [eng-09](<eng-09.execution-slice.md>), [eng-11](<eng-11.execution-slice.md>), [eng-14](<eng-14.execution-slice.md>)
