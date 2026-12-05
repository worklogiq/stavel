# Verify packed multi-repository and supported-host skill delivery

<!-- mdcomposer:meta
title: "Verify packed multi-repository and supported-host skill delivery: Execution slice"
kind: execution-slice
state: complete
audience: internal
owner: "repository-maintainer"
updated: 2026-11-30
-->

Mode: STRICT MODE only after separate EXECUTE authorization. Source branch: docs/workflow-ideas-research, HEAD b6abbd6 plus uncommitted working-tree inputs.

## Scope and authority

Verify the final managed installation/refresh feature against NPM-01/02/04/05/08/09 using the exact selected candidate and integrated predecessors. Exercise the chosen local host/version/OS matrix, package and standalone distribution boundaries, customizations, recovery and optional project dependency. Supply evidence to the init-integration and release-candidate packets without claiming those separate packets are complete.

This is a planned slice selected from draft source designs. No accepted-review evidence, merged prerequisite or implementation result is inferred.

## Execution readiness

DEPENDENT: require prior local slices integrated and actual feature/host evidence. Consume the onb-03 full-suite finding resolution where necessary. This verifies a provisional feature artifact, not the final rel-03 release candidate.

See [coordination and external gates](<../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/first-npm-release.execution-plan.md>). Packet read reports local dependency eligibility, not a semantic approval.

## Contract to preserve

Preserve accepted repository instructions, configuration/baseline pins, templates, source/capture identities and existing guard/refusal/recovery behavior. Keep the complete catalog-derived skill/runtime contract. No Git, external tracker, real host replacement or publication authority is created by PLAN.

## Coherent endpoint

A feature verification record binds actual package/runtime/skill identities, host invocation results and preservation/refusal/recovery evidence to the candidate. Supported versus unverified surfaces, skips and failures are explicit. The managed-skill feature is suitable for consuming init integration only for its actually verified contract; no publication or release approval is implied.

## Dependencies and integration

[skill-04-refresh-removal](<./skill-04-refresh-removal.execution-slice.md>)

External planned predecessors must be qualified through the named gate with actual canonical results, integrated revision and evidence hashes; do not fabricate completed prerequisiteEvidence. Serialize edits to shared CLI/tests/public interface owners with the integration owner.

## Steps and selected verification

Establish the selected baseline and reproduce any relevant defect, deliver the endpoint within its owning surfaces, then run and review the checks below. A required safety property ships with its implementation endpoint; later assurance is not a deferred repair.

1. Build/pack the chosen revision and record its exact tarball and complete export digests; install under an isolated global npm prefix and use two unrelated repositories without creating project package.json/node_modules.

2. For each selected supported host/version/OS, prove discovery, correct same-name resolution, explicit invocation, resource reads and matching runtime execution from another repository; directory presence is not host evidence.

3. Exercise install, unchanged repeat, cross-version and same-version refresh, custom edit/addition conflicts, explicit local dependency selection, skipped install scripts, missing runtime and cleanup against the packed artifact.

4. Retain command-by-command stdout/stderr/exits and relevant before/after hashes for preview/refusal/recovery/no-write claims; review defining ownership and hash-binding properties as well as user-visible output.

5. Run npm test and npm run check at the integrated feature boundary and applicable real CLI/API/package/host cases. Preserve the known hook-init full-suite timeout/isolated-pass evidence until the owning diagnosis establishes an acceptable full-run result.

6. Hand verified source paths and digests to downstream packet gates. Do not create completed external prerequisite evidence for planned init, public onboarding or publication work.

## Source designs

- [managed-skill-installation.design.md](<../../../../../../../product/capabilities/cli/skill-export/managed-skill-installation.design.md>); SHA-256: 5ac24cdd8cb9b11f7e224f49a06d40f6c84e4ef8d3db8ec1047a133aad77d211
- [first-npm-release.requirements.md](<../../../../../../../product/contracts/framework/first-npm-release.requirements.md>); SHA-256: 8449b99c8145eb2300c82d766253901d39a76a256c4fd1a6f7c01ce802e6591b
- [first-npm-release.test-plan.md](<../../../../../../../product/contracts/framework/first-npm-release.test-plan.md>); SHA-256: 852fac17d8ccfe18340230f9c1900ca2766c34edb30d1c935207ee61a665179d
- [global-installation-and-skill-availability.recon.md](<../../../../../../../product/capabilities/skill/guided-workflows/global-installation-and-skill-availability.recon.md>); SHA-256: f3f7077f8afb9129c712e1da78e3935d0612a8e4751368c0be3e944d47047f88

## Result and handoff

PLANNED. Implementation has not started in this PLAN task; required checks are unavailable and evidence is empty. Record actual sources/results/checks/review through supported packet update operations when execution is authorized. Capability work remains the initiative-state owner.

<!-- stavel:execution
{
  "checks": [
    {
      "description": "Build/pack the chosen revision and record its exact tarball and complete export digests; install under an isolated global npm prefix and use two unrelated repositories without creating project package.json/node_modules.",
      "evidence": "docs/internal/product/capabilities/skill/guided-workflows/execution/first-npm-release/release-candidate-handoff.verification.md",
      "id": "check-1",
      "required": true,
      "state": "passed"
    },
    {
      "description": "For each selected supported host/version/OS, prove discovery, correct same-name resolution, explicit invocation, resource reads and matching runtime execution from another repository; directory presence is not host evidence.",
      "evidence": "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-03-adopter-feedback.verification.md",
      "id": "check-2",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Exercise install, unchanged repeat, cross-version and same-version refresh, custom edit/addition conflicts, explicit local dependency selection, skipped install scripts, missing runtime and cleanup against the packed artifact.",
      "evidence": "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04.verification.md",
      "id": "check-3",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Retain command-by-command stdout/stderr/exits and relevant before/after hashes for preview/refusal/recovery/no-write claims; review defining ownership and hash-binding properties as well as user-visible output.",
      "evidence": "docs/internal/product/capabilities/skill/guided-workflows/execution/first-npm-release/release-candidate-handoff.verification.md",
      "id": "check-4",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Run npm test and npm run check at the integrated feature boundary and applicable real CLI/API/package/host cases. Preserve the known hook-init full-suite timeout/isolated-pass evidence until the owning diagnosis establishes an acceptable full-run result.",
      "evidence": "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-05-closure.verification.md",
      "id": "check-5",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Hand verified source paths and digests to downstream packet gates. Do not create completed external prerequisite evidence for planned init, public onboarding or publication work.",
      "evidence": "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-05-closure.verification.md",
      "id": "check-6",
      "required": true,
      "state": "passed"
    }
  ],
  "evidence": [
    "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-03-adopter-feedback.verification.md",
    "docs/internal/product/capabilities/skill/guided-workflows/execution/first-npm-release/release-candidate-handoff.verification.md",
    "docs/internal/product/capabilities/skill/guided-workflows/execution/first-npm-release/npm-publication.verification.md",
    "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-05-closure.verification.md",
    "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04.verification.md",
    "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04-review.verification.md"
  ],
  "packetId": "managed-skill-delivery",
  "referenceHistory": [
    {
      "changes": [
        {
          "from": {
            "path": "docs/internal/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-03-adopter-feedback.verification.md",
            "sha256": "1f3f1344d18d490586614fad53aca89c18aa9d4cd70da1046305147f6ac7b455"
          },
          "to": {
            "path": "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-03-adopter-feedback.verification.md",
            "sha256": "c1c8fbc4d9d28ab80ad94581179227fd412c9c46b30417d48d4b362f7cbfa516"
          }
        },
        {
          "from": {
            "path": "docs/internal/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04-review.verification.md",
            "sha256": "c52a8049f35d8a91502658546d3da7171626765de192c6ea301420ad8bd584b5"
          },
          "to": {
            "path": "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04-review.verification.md",
            "sha256": "166c3bb5877e91bf00a5df10067b4d299e79e989855207fc480c1e20d03ec921"
          }
        },
        {
          "from": {
            "path": "docs/internal/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04.verification.md",
            "sha256": "25f988e5dfc06c0362f78157e5ecc5fe721aae0a359f50f369aa6b2c570fff0b"
          },
          "to": {
            "path": "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04.verification.md",
            "sha256": "21db4878762906634bca83087a4b489e044087060c029722902ea4961f1d5a6f"
          }
        },
        {
          "from": {
            "path": "docs/internal/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-05-closure.verification.md",
            "sha256": "e8ffff4420fc38d7958547857bb6eb303f55a83d74eef8b9bc2ca3de5cb0871d"
          },
          "to": {
            "path": "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-05-closure.verification.md",
            "sha256": "a68da9f3ab5a3f4d739ca48e077d5cf5816f94714a9c57ef8507d4ba123f75c3"
          }
        }
      ],
      "kind": "archive-reference-rebase",
      "packetId": "managed-skill-delivery"
    }
  ],
  "result": "Published managed-skill delivery qualified using exact-artifact clean hosted/package/lifecycle evidence, actual native Codex project runtime use and owner-confirmed published Claude user-scope invocation/references/runtime with sole-copy identity. Current invocation/export guidance is verified. Node24 executable cases passed across full run plus corrected npm package harness; raw failed Node20 timing and initial harness results remain explicit. No init/onboarding closure, universal host precedence or new publication is inferred.",
  "review": {
    "source": "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-05-closure.verification.md",
    "state": "passed"
  },
  "schemaVersion": 1,
  "sliceId": "skill-05-release-evidence",
  "sourceHashes": {
    "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-03-adopter-feedback.verification.md": "c1c8fbc4d9d28ab80ad94581179227fd412c9c46b30417d48d4b362f7cbfa516",
    "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04-review.verification.md": "166c3bb5877e91bf00a5df10067b4d299e79e989855207fc480c1e20d03ec921",
    "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04.verification.md": "21db4878762906634bca83087a4b489e044087060c029722902ea4961f1d5a6f",
    "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-05-closure.verification.md": "a68da9f3ab5a3f4d739ca48e077d5cf5816f94714a9c57ef8507d4ba123f75c3",
    "docs/internal/product/capabilities/skill/guided-workflows/execution/first-npm-release/npm-publication.verification.md": "0ed521d58ba952d63a2e6138fccb2aec9a04efb19a707b170ca4b765c40a9f53",
    "docs/internal/product/capabilities/skill/guided-workflows/execution/first-npm-release/release-candidate-handoff.verification.md": "3643b0e3c01cf17ee7774244ebd69e3e3c811577124cf26830e29c0da2aebd0e"
  },
  "status": "complete"
}
-->
