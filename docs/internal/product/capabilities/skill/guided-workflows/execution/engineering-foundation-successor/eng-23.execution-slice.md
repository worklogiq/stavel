# eng-23 implementation task

<!-- mdcomposer:meta
title: "Stavel first-adopter qualification: Execution slice"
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
      "description": "Compare source, packed CLI, relocated skill and actual agent trials across all matrix scenarios. Repeat the clean API/dashboard switch, explicit preset versus content-only and h6 closure. Require matching decisions and zero unintended effects.",
      "evidence": "docs/internal/product/capabilities/skill/guided-workflows/historical-reconciliation.verification.md",
      "id": "check-1",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Interrupt each selected adoption change in a disposable Stavel copy, restore and retry. Check stale pins, legacy archives, both work stores, negative controls and unchanged debt. Separate missing external evidence from local passes.",
      "evidence": "docs/internal/product/capabilities/skill/guided-workflows/first-adopter.verification.md",
      "id": "check-2",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Repeat A01–A26 against final artifacts. Exercise all focused, governing and general qualification scenarios and F01–F35 under actual packaging. Verify no private defaults in foreign use. Requalify activation and release routes after retirement or rebuild. Keep unsupported host and publication evidence outstanding.",
      "evidence": "docs/internal/product/capabilities/skill/guided-workflows/historical-reconciliation.verification.md",
      "id": "check-3",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Recovery. Discard isolated installations and restore the test checkout from its verified baseline. Hold any failed scope. Preserve qualification receipts. No publication, settings changes or downstream activation.",
      "evidence": "docs/internal/product/capabilities/skill/guided-workflows/first-adopter.verification.md",
      "id": "check-4",
      "required": true,
      "state": "passed"
    }
  ],
  "evidence": [
    "docs/internal/product/capabilities/skill/guided-workflows/first-adopter.verification.md",
    "docs/internal/product/capabilities/skill/guided-workflows/integrated-qualification.verification.md",
    "docs/internal/product/capabilities/cli/planning/historical-interpretations.decision.md",
    "docs/internal/product/capabilities/skill/guided-workflows/historical-reconciliation.verification.md"
  ],
  "packetId": "engineering-foundation-successor",
  "result": "The delegated amendment resolved exactly five historical findings through the checked carrier. All five approved links are managed, tracking and non-primary with unknown remote freshness. Local coverage complete. All 91 scenario rows requalified within the local contract. Independent semantic review passed. No provider, loaded host, activation, publication or TASK closure approval. Final local evidence SHA-256 4a8edd45fd014763d437b7a1a2706a0abbdf6ec11b9d8190a0c941bb01f5c570.",
  "review": {
    "source": "docs/internal/product/capabilities/skill/guided-workflows/historical-reconciliation.verification.md",
    "state": "passed"
  },
  "schemaVersion": 2,
  "sliceId": "eng-23",
  "sourceHashes": {
    "docs/internal/product/capabilities/cli/planning/historical-interpretations.decision.md": "dbd6c2a01abc1aa8d5111be0940c57c354a636a586fa4399d477cfacfc4b9deb",
    "docs/internal/product/capabilities/skill/guided-workflows/first-adopter.verification.md": "836877ea6d1d7e43fc42ddf012685bd045d7048c92d6a543e92bb92165bb331d",
    "docs/internal/product/capabilities/skill/guided-workflows/historical-reconciliation.verification.md": "4a8edd45fd014763d437b7a1a2706a0abbdf6ec11b9d8190a0c941bb01f5c570",
    "docs/internal/product/capabilities/skill/guided-workflows/integrated-qualification.verification.md": "76718b6b4f48fbb8c0ad2a9995278a8b6d1993c20a8d1bae34cdb516de6b0bbf"
  },
  "sourceReferences": {
    "docs/internal/product/capabilities/cli/planning/historical-interpretations.decision.md": {
      "kind": "object",
      "object": ".stavel-config/evidence/sha256/dbd6c2a01abc1aa8d5111be0940c57c354a636a586fa4399d477cfacfc4b9deb.bin",
      "path": "docs/internal/product/capabilities/cli/planning/historical-interpretations.decision.md",
      "schemaVersion": 1,
      "sha256": "dbd6c2a01abc1aa8d5111be0940c57c354a636a586fa4399d477cfacfc4b9deb"
    },
    "docs/internal/product/capabilities/skill/guided-workflows/first-adopter.verification.md": {
      "kind": "object",
      "object": ".stavel-config/evidence/sha256/836877ea6d1d7e43fc42ddf012685bd045d7048c92d6a543e92bb92165bb331d.bin",
      "path": "docs/internal/product/capabilities/skill/guided-workflows/first-adopter.verification.md",
      "schemaVersion": 1,
      "sha256": "836877ea6d1d7e43fc42ddf012685bd045d7048c92d6a543e92bb92165bb331d"
    },
    "docs/internal/product/capabilities/skill/guided-workflows/historical-reconciliation.verification.md": {
      "kind": "object",
      "object": ".stavel-config/evidence/sha256/4a8edd45fd014763d437b7a1a2706a0abbdf6ec11b9d8190a0c941bb01f5c570.bin",
      "path": "docs/internal/product/capabilities/skill/guided-workflows/historical-reconciliation.verification.md",
      "schemaVersion": 1,
      "sha256": "4a8edd45fd014763d437b7a1a2706a0abbdf6ec11b9d8190a0c941bb01f5c570"
    },
    "docs/internal/product/capabilities/skill/guided-workflows/integrated-qualification.verification.md": {
      "kind": "object",
      "object": ".stavel-config/evidence/sha256/76718b6b4f48fbb8c0ad2a9995278a8b6d1993c20a8d1bae34cdb516de6b0bbf.bin",
      "path": "docs/internal/product/capabilities/skill/guided-workflows/integrated-qualification.verification.md",
      "schemaVersion": 1,
      "sha256": "76718b6b4f48fbb8c0ad2a9995278a8b6d1993c20a8d1bae34cdb516de6b0bbf"
    }
  },
  "status": "complete"
}
-->

## Planned slice contract

Exercise the integrated candidate against Stavel itself and public disposable projects. Reconcile actual pointers, owner declarations, template delivery, CLI and skill guidance, disabled checks and existing debt. Preview repository adoption separately from any activation.

Coherent endpoint: An independent reviewer can reproduce the local adoption decision and residual gaps from the same candidate without credentials or consumer writes.

### Selected verification

- Compare source, packed CLI, relocated skill and actual agent trials across all matrix scenarios. Repeat the clean API/dashboard switch, explicit preset versus content-only and h6 closure. Require matching decisions and zero unintended effects.
- Interrupt each selected adoption change in a disposable Stavel copy, restore and retry. Check stale pins, legacy archives, both work stores, negative controls and unchanged debt. Separate missing external evidence from local passes.
- Repeat A01–A26 against final artifacts. Exercise all focused, governing and general qualification scenarios and F01–F35 under actual packaging. Verify no private defaults in foreign use. Requalify activation and release routes after retirement or rebuild. Keep unsupported host and publication evidence outstanding.
- Recovery. Discard isolated installations and restore the test checkout from its verified baseline. Hold any failed scope. Preserve qualification receipts. No publication, settings changes or downstream activation.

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

Dependencies: [eng-19](<eng-19.execution-slice.md>), [activation](<activation.execution-slice.md>), [review-persistence](<review-persistence.execution-slice.md>)
