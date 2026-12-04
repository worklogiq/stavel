# Publish truthful onboarding for delivered CLI and workflow behavior

<!-- mdcomposer:meta
title: "Publish truthful onboarding for delivered CLI and workflow behavior: Execution slice"
kind: execution-slice
state: complete
audience: internal
owner: "repository-maintainer"
updated: 2026-11-30
-->

Mode: STRICT MODE only after separate EXECUTE authorization. Source branch: docs/workflow-ideas-research, HEAD b6abbd6 plus uncommitted working-tree inputs.

## Scope and authority

Satisfy the independent current-feature portion of NPM-06 and preserve NPM-05/NPM-11. Restructure README.md around purpose, checkout/packed setup, current init/doctor/status/idea commands and public/contributor navigation; create concise CONTRIBUTING.md and docs/public configuration/workflow/troubleshooting guidance, reusing canonical public contracts. Reconcile stale planned-command claims against actual help and source evidence. Account explicitly for CONTRIBUTING.md naming and its npm package inclusion when README links it. Do not claim registry publication, managed skill commands, host support, TASK mode or automatic baseline migration.

This is a planned slice selected from draft source designs. No accepted-review evidence, merged prerequisite or implementation result is inferred.

## Execution readiness

Independent scope for a future EXECUTE instruction. Verify the actual working-tree baseline and declared tool/source prerequisites before starting; no implementation is authorized by this PLAN.

See [coordination and external gates](<../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/first-npm-release.execution-plan.md>). Packet read reports local dependency eligibility, not a semantic approval.

## Contract to preserve

Preserve accepted repository instructions, configuration/baseline pins, templates, source/capture identities and existing guard/refusal/recovery behavior. Keep the complete catalog-derived skill/runtime contract. No Git, external tracker, real host replacement or publication authority is created by PLAN.

## Coherent endpoint

A newcomer can follow a short README into contributor setup and current public guides without reading private draft release records; every advertised command exists in the built/packed package, linked CONTRIBUTING.md and public guides survive packaging, and existing accepted policies/instructions remain intact. Future installer routes are clearly pending rather than fabricated.

## Dependencies and integration

No local dependency. Additional semantic gates still apply.

External planned predecessors must be qualified through the named gate with actual canonical results, integrated revision and evidence hashes; do not fabricate completed prerequisiteEvidence. Serialize edits to shared CLI/tests/public interface owners with the integration owner.

## Steps and selected verification

Establish the selected baseline and reproduce any relevant defect, deliver the endpoint within its owning surfaces, then run and review the checks below. A required safety property ships with its implementation endpoint; later assurance is not a deferred repair.

1. Compare each documented command with actual built CLI help; exercise representative inspect/init prerequisites, doctor/status/idea/work behavior in isolated fixtures without relying on a global installed binary.

2. Run npm run check and git diff --check; verify typed filename and audience rules, conventional CONTRIBUTING.md handling, anchors, README/public navigation, and absence of public links to internal release drafts/private profiles.

3. Run npm pack --dry-run and inspect the packed file list/extracted README links so a new CONTRIBUTING.md link resolves in the package; retain standalone-export catalog boundaries.

4. Review configuration/workflow/troubleshooting prose against existing public owners and source; document source observations separately from acceptance and preserve current publication limitations.

5. Run npm test at the integration boundary and retain actual failures/skips; do not add tests mirroring prose or call a failed full suite green.

## Source designs

- [public-onboarding.design.md](<../../../../../../../product/capabilities/skill/guided-workflows/public-onboarding.design.md>); SHA-256: d1fc6d3a263318cb3918329e45d40b7efdcaa98b395ae24e6f8ecd478082e38f
- [first-npm-release.requirements.md](<../../../../../../../product/contracts/framework/first-npm-release.requirements.md>); SHA-256: 8449b99c8145eb2300c82d766253901d39a76a256c4fd1a6f7c01ce802e6591b
- [first-npm-release.test-plan.md](<../../../../../../../product/contracts/framework/first-npm-release.test-plan.md>); SHA-256: 852fac17d8ccfe18340230f9c1900ca2766c34edb30d1c935207ee61a665179d

## Result and handoff

PLANNED. Implementation has not started in this PLAN task; required checks are unavailable and evidence is empty. Record actual sources/results/checks/review through supported packet update operations when execution is authorized. Capability work remains the initiative-state owner.

<!-- stavel:execution
{
  "checks": [
    {
      "description": "Compare each documented command with actual built CLI help; exercise representative inspect/init prerequisites, doctor/status/idea/work behavior in isolated fixtures without relying on a global installed binary.",
      "evidence": "docs/internal/_archive/product/capabilities/skill/guided-workflows/execution/release-onboarding/onb-01.verification.md",
      "id": "check-1",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Run npm run check and git diff --check; verify typed filename and audience rules, conventional CONTRIBUTING.md handling, anchors, README/public navigation, and absence of public links to internal release drafts/private profiles.",
      "evidence": "docs/internal/_archive/product/capabilities/skill/guided-workflows/execution/release-onboarding/onb-01.verification.md",
      "id": "check-2",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Run npm pack --dry-run and inspect the packed file list/extracted README links so a new CONTRIBUTING.md link resolves in the package; retain standalone-export catalog boundaries.",
      "evidence": "docs/internal/_archive/product/capabilities/skill/guided-workflows/execution/release-onboarding/onb-01.verification.md",
      "id": "check-3",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Review configuration/workflow/troubleshooting prose against existing public owners and source; document source observations separately from acceptance and preserve current publication limitations.",
      "evidence": "docs/internal/_archive/product/capabilities/skill/guided-workflows/execution/release-onboarding/onb-01.verification.md",
      "id": "check-4",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Run npm test at the integration boundary and retain actual failures/skips; do not add tests mirroring prose or call a failed full suite green.",
      "evidence": "docs/internal/_archive/product/capabilities/skill/guided-workflows/execution/release-onboarding/onb-01.verification.md",
      "id": "check-5",
      "required": true,
      "state": "passed"
    }
  ],
  "evidence": [
    "docs/internal/_archive/product/capabilities/skill/guided-workflows/execution/release-onboarding/onb-01.verification.md"
  ],
  "packetId": "release-onboarding",
  "referenceHistory": [
    {
      "changes": [
        {
          "from": {
            "path": "docs/internal/product/capabilities/skill/guided-workflows/execution/release-onboarding/onb-01.verification.md",
            "sha256": "ff35f84c36e87a48dd155f80ec1e2df05adf012c648dba89ba4d675e7444d72a"
          },
          "to": {
            "path": "docs/internal/_archive/product/capabilities/skill/guided-workflows/execution/release-onboarding/onb-01.verification.md",
            "sha256": "d4f2cae80eb151748a8bf6860718325fac2ea6cf41e2a5f6a1b002353b128404"
          }
        }
      ],
      "kind": "archive-reference-rebase",
      "packetId": "release-onboarding"
    }
  ],
  "result": "Delivered sparse truthful entrypoints, public guides, package inclusion and a separate portable adopter index; actual commands/adoption/relocation and final integrated tests pass. Final managed/init guide acceptance remains the separate onb-05 gate.",
  "review": {
    "source": "docs/internal/_archive/product/capabilities/skill/guided-workflows/execution/release-onboarding/onb-01.verification.md",
    "state": "passed"
  },
  "schemaVersion": 1,
  "sliceId": "onb-01",
  "sourceHashes": {
    "docs/internal/_archive/product/capabilities/skill/guided-workflows/execution/release-onboarding/onb-01.verification.md": "d4f2cae80eb151748a8bf6860718325fac2ea6cf41e2a5f6a1b002353b128404"
  },
  "status": "complete"
}
-->
