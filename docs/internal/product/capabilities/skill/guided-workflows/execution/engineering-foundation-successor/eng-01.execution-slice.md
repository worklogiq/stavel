# eng-01 implementation task

<!-- mdcomposer:meta
title: "Bounded Markdown transport: Execution slice"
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
      "description": "Exercise direct helper versus wrapper on Windows and Linux with >3 MiB JSON, split UTF-8, noisy stderr and validation exit 1. Compare byte hashes, exit and channel order. Record the existing broad diagnostic set separately.",
      "evidence": "docs/internal/product/capabilities/skill/guided-workflows/markdown-transport.verification.md",
      "id": "check-1",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Remove the sibling and plant a checkout lookalike. Assert no launch. Inject denied spool, configured ceiling (64 MiB default), timeout, cancellation, broken pipe and invalid JSON. Verify bounded memory, no orphan or residue, and no second error appended.",
      "evidence": "docs/internal/product/capabilities/skill/guided-workflows/markdown-transport.verification.md",
      "id": "check-2",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Recovery. Revert dispatch and reinstall matching bundle. Keep broad generation suspended while transport is unreliable.",
      "evidence": "docs/internal/product/capabilities/skill/guided-workflows/markdown-transport.verification.md",
      "id": "check-3",
      "required": true,
      "state": "passed"
    }
  ],
  "evidence": [
    "docs/internal/product/capabilities/skill/guided-workflows/markdown-transport.verification.md"
  ],
  "packetId": "engineering-foundation-successor",
  "result": "Independent Windows and Linux transport, refusal, cancellation, cleanup and matched recovery passed after authorized Windows relay correction. Integrated CLI 254a105b.",
  "review": {
    "source": "docs/internal/product/capabilities/skill/guided-workflows/markdown-transport.verification.md",
    "state": "passed"
  },
  "schemaVersion": 2,
  "sliceId": "eng-01",
  "sourceHashes": {
    "docs/internal/product/capabilities/skill/guided-workflows/markdown-transport.verification.md": "0981a5e48e73709511f9672437d4218f968bfe232a608b90c40b577477f8b89b"
  },
  "sourceReferences": {
    "docs/internal/product/capabilities/skill/guided-workflows/markdown-transport.verification.md": {
      "kind": "object",
      "object": ".stavel-config/evidence/sha256/0981a5e48e73709511f9672437d4218f968bfe232a608b90c40b577477f8b89b.bin",
      "path": "docs/internal/product/capabilities/skill/guided-workflows/markdown-transport.verification.md",
      "schemaVersion": 1,
      "sha256": "0981a5e48e73709511f9672437d4218f968bfe232a608b90c40b577477f8b89b"
    }
  },
  "status": "complete"
}
-->

## Planned slice contract

In src/cli/stavel.cli.ts replace buffered docs dispatch and checkout fallback with a verified distribution helper. Stream human channels independently with backpressure. Spool JSON exclusively outside the inventory, validate before forwarding and drain bounded diagnostics concurrently. Preserve child bytes and status.

Coherent endpoint: Installed and source docs commands can report large successful and failing previews intact. Generation semantics stay unchanged.

### Selected verification

- Exercise direct helper versus wrapper on Windows and Linux with >3 MiB JSON, split UTF-8, noisy stderr and validation exit 1. Compare byte hashes, exit and channel order. Record the existing broad diagnostic set separately.
- Remove the sibling and plant a checkout lookalike. Assert no launch. Inject denied spool, configured ceiling (64 MiB default), timeout, cancellation, broken pipe and invalid JSON. Verify bounded memory, no orphan or residue, and no second error appended.
- Recovery. Revert dispatch and reinstall matching bundle. Keep broad generation suspended while transport is unreliable.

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

Dependencies: None declared
