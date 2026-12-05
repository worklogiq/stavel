# Deliver content-aware refresh and preserving managed removal

<!-- mdcomposer:meta
title: "Deliver content-aware refresh and preserving managed removal: Execution slice"
kind: execution-slice
state: complete
audience: internal
owner: "repository-maintainer"
updated: 2026-11-30
-->

Mode: STRICT MODE only after separate EXECUTE authorization. Source branch: docs/workflow-ideas-research, HEAD b6abbd6 plus uncommitted working-tree inputs.

## Scope and authority

Implement the explicit refresh/removal policy selected in skill-01 using the core receipt and checked operation. Compare old manifest ownership, current bytes and new complete export, including SKILL.md/frontmatter and adapter metadata. Update/remove only proven unchanged owned files, preserve user additions and changed/missing owned-file conflicts, and support interruption recovery. Global package updates remain separate from repository baseline migration and selected installed guard runtimes.

This is a planned slice selected from draft source designs. No accepted-review evidence, merged prerequisite or implementation result is inferred.

## Execution readiness

NOT YET IMPLEMENTATION-READY: require the named local predecessor complete and integrated, and the actual selected skill-01 contract. No future unmerged safety repair may be needed to make this endpoint coherent.

See [coordination and external gates](<../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/first-npm-release.execution-plan.md>). Packet read reports local dependency eligibility, not a semantic approval.

## Contract to preserve

Preserve accepted repository instructions, configuration/baseline pins, templates, source/capture identities and existing guard/refusal/recovery behavior. Keep the complete catalog-derived skill/runtime contract. No Git, external tracker, real host replacement or publication authority is created by PLAN.

## Coherent endpoint

A managed skill can be refreshed to the explicitly selected compatible package or removed through a reviewable operation with accurate outcomes, preserved custom content and safe retry/recovery. Same-version rebuilt content is detected. Removing the npm CLI alone is documented independently from retained standalone skills; no npm uninstall hook is assumed.

## Dependencies and integration

[skill-03-host-entrypoints](<./skill-03-host-entrypoints.execution-slice.md>)

External planned predecessors must be qualified through the named gate with actual canonical results, integrated revision and evidence hashes; do not fabricate completed prerequisiteEvidence. Serialize edits to shared CLI/tests/public interface owners with the integration owner.

## Steps and selected verification

Establish the selected baseline and reproduce any relevant defect, deliver the endpoint within its owning surfaces, then run and review the checks below. A required safety property ships with its implementation endpoint; later assurance is not a deferred repair.

1. Install an older fixture, update selected package bytes and refresh; independently compare the new managed export and receipt while confirming old project baselines, AGENTS, templates, work history and guard settings remain unchanged.

2. Exercise same-version changed content, custom additions, modified/deleted owned files, new asset collisions, missing/invalid manifests, unavailable source, explicit downgrade and incompatible versions; require the selected conflict/refusal outcomes.

3. Inject stale previews, concurrent writers and failure during activation/receipt update across multiple selected hosts; verify partial-effect reporting and safe recovery without reapplying completed destinations.

4. Remove an unchanged managed installation and one with custom/modified files; delete only proven unchanged owned files, preserve residual content and report it. Never recursively remove an entire host skill home or follow a link into an unrelated tree.

5. Change npm prefix/Node-version-manager path or remove the global CLI in isolated fixtures; retained complete exports and explicit cleanup behave according to the selected runtime/retention contract.

6. Verify read-only inspect/help/status paths diagnose freshness without applying updates, and npm install with ignored scripts retains a supported explicit recovery path.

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
      "description": "Install an older fixture, update selected package bytes and refresh; independently compare the new managed export and receipt while confirming old project baselines, AGENTS, templates, work history and guard settings remain unchanged.",
      "evidence": "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04.verification.md",
      "id": "check-1",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Exercise same-version changed content, custom additions, modified/deleted owned files, new asset collisions, missing/invalid manifests, unavailable source, explicit downgrade and incompatible versions; require the selected conflict/refusal outcomes.",
      "evidence": "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04.verification.md",
      "id": "check-2",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Inject stale previews, concurrent writers and failure during activation/receipt update across multiple selected hosts; verify partial-effect reporting and safe recovery without reapplying completed destinations.",
      "evidence": "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04.verification.md",
      "id": "check-3",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Remove an unchanged managed installation and one with custom/modified files; delete only proven unchanged owned files, preserve residual content and report it. Never recursively remove an entire host skill home or follow a link into an unrelated tree.",
      "evidence": "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04.verification.md",
      "id": "check-4",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Change npm prefix/Node-version-manager path or remove the global CLI in isolated fixtures; retained complete exports and explicit cleanup behave according to the selected runtime/retention contract.",
      "evidence": "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04.verification.md",
      "id": "check-5",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Verify read-only inspect/help/status paths diagnose freshness without applying updates, and npm install with ignored scripts retains a supported explicit recovery path.",
      "evidence": "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04.verification.md",
      "id": "check-6",
      "required": true,
      "state": "passed"
    }
  ],
  "evidence": [
    "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04.verification.md",
    "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04-review.verification.md",
    "docs/internal/_archive/verification/source-proof-originals/continued-platforms.verification.snapshot.txt"
  ],
  "packetId": "managed-skill-delivery",
  "referenceHistory": [
    {
      "changes": [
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
        }
      ],
      "kind": "archive-reference-rebase",
      "packetId": "managed-skill-delivery"
    },
    {
      "kind": "archive-reference-rebase",
      "packetId": "managed-skill-delivery",
      "changes": [
        {
          "from": {
            "path": "docs/internal/product/capabilities/skill/guided-workflows/execution/first-npm-release/continued-platforms.verification.md",
            "sha256": "5bbd834fb50be5a1efb582c8839d968e76a325f0bf71ff78ff698fa47ea31955"
          },
          "to": {
            "path": "docs/internal/_archive/verification/source-proof-originals/continued-platforms.verification.snapshot.txt",
            "sha256": "5bbd834fb50be5a1efb582c8839d968e76a325f0bf71ff78ff698fa47ea31955"
          }
        }
      ]
    }
  ],
  "result": "Explicit content-aware refresh, exact receipts, preserving multihost resume and selective removal qualified by controlled and actual full-package lifecycle trials, read-only freshness and ignored-scripts setup. Final integrated Windows/Linux suites and independent review pass. Actual host invocation remains incomplete under skill03/skill05.",
  "review": {
    "source": "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04-review.verification.md",
    "state": "passed"
  },
  "schemaVersion": 1,
  "sliceId": "skill-04-refresh-removal",
  "sourceHashes": {
    "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04-review.verification.md": "166c3bb5877e91bf00a5df10067b4d299e79e989855207fc480c1e20d03ec921",
    "docs/internal/_archive/product/capabilities/cli/skill-export/execution/managed-skill-delivery/skill-04.verification.md": "21db4878762906634bca83087a4b489e044087060c029722902ea4961f1d5a6f",
    "docs/internal/_archive/verification/source-proof-originals/continued-platforms.verification.snapshot.txt": "5bbd834fb50be5a1efb582c8839d968e76a325f0bf71ff78ff698fa47ea31955"
  },
  "status": "complete"
}
-->
