# Diagnose and resolve the hook-init full-suite timing failure

<!-- mdcomposer:meta
title: "Diagnose and resolve the hook-init full-suite timing failure: Execution slice"
kind: execution-slice
state: complete
audience: internal
owner: "repository-maintainer"
updated: 2026-11-30
-->

Mode: STRICT MODE only after separate EXECUTE authorization. Source branch: docs/workflow-ideas-research, HEAD b6abbd6 plus uncommitted working-tree inputs.

## Scope and authority

Address the current NPM-09 release-readiness finding using src/stavel.cli.test.ts and the init/guided/guard owners. Preserve the recorded 401-test result (399 passed, one hook-init timeout failure and one skip) and the isolated passing rerun from first-npm-release-preparation.verification.md. Reproduce under measured full-suite conditions, inspect subprocess timeout/error/output and root cause, and make only a justified runtime or test-isolation/harness correction. Do not disable guards, relax required assertions, blindly extend timeouts or replace expectations merely to obtain green results.

This is a planned slice selected from draft source designs. No accepted-review evidence, merged prerequisite or implementation result is inferred.

## Execution readiness

Independent scope for a future EXECUTE instruction. Verify the actual working-tree baseline and declared tool/source prerequisites before starting; no implementation is authorized by this PLAN.

See [coordination and external gates](<../../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/first-npm-release.execution-plan.md>). Packet read reports local dependency eligibility, not a semantic approval.

## Contract to preserve

Preserve accepted repository instructions, configuration/baseline pins, templates, source/capture identities and existing guard/refusal/recovery behavior. Keep the complete catalog-derived skill/runtime contract. No Git, external tracker, real host replacement or publication authority is created by PLAN.

## Coherent endpoint

The failure mechanism and correction are evidenced, the isolated actual guard-init case still exercises protected commit/push refusals and permitted task operations, and the unchanged acceptance succeeds in an integrated full-suite run with skips/limits explicit. If reproducibility or cause remains unresolved, report PARTIAL/BLOCKED rather than closing the finding.

## Dependencies and integration

No local dependency. Additional semantic gates still apply.

External planned predecessors must be qualified through the named gate with actual canonical results, integrated revision and evidence hashes; do not fabricate completed prerequisiteEvidence. Serialize edits to shared CLI/tests/public interface owners with the integration owner.

## Steps and selected verification

Establish the selected baseline and reproduce any relevant defect, deliver the endpoint within its owning surfaces, then run and review the checks below. A required safety property ships with its implementation endpoint; later assurance is not a deferred repair.

1. Retain the existing durable failure summary and local logs when available; record runtime/OS, concurrent load, subprocess duration/status/error (including ETIMEDOUT), stdout/stderr and fixture boundaries for the reproduced case.

2. Exercise the same hook-init case both in isolation and under representative full-suite conditions; compare measurements before choosing a fix.

3. When code changes, add focused tests beside the changed owning source; when harness/isolation changes, prove the original commit/push refusal and preservation assertions still run and retain a bounded failure timeout.

4. Run npm test and npm run check on the integrated source; record full counts, actual failures/skips, source revision and limitations rather than treating a filtered rerun as a passing full suite.

5. Reconcile the first-npm-release work blocker and shared verification record only from actual new evidence; leave broader non-guard damaged-setup reconstruction outside this slice.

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
      "description": "Retain the existing durable failure summary and local logs when available; record runtime/OS, concurrent load, subprocess duration/status/error (including ETIMEDOUT), stdout/stderr and fixture boundaries for the reproduced case.",
      "evidence": "docs/internal/_archive/verification/source-proof-originals/onb-03-resume.verification.snapshot.txt",
      "id": "check-1",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Exercise the same hook-init case both in isolation and under representative full-suite conditions; compare measurements before choosing a fix.",
      "evidence": "docs/internal/_archive/verification/source-proof-originals/onb-03-resume.verification.snapshot.txt",
      "id": "check-2",
      "required": true,
      "state": "passed"
    },
    {
      "description": "When code changes, add focused tests beside the changed owning source; when harness/isolation changes, prove the original commit/push refusal and preservation assertions still run and retain a bounded failure timeout.",
      "evidence": "docs/internal/_archive/verification/source-proof-originals/onb-03-resume.verification.snapshot.txt",
      "id": "check-3",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Run npm test and npm run check on the integrated source; record full counts, actual failures/skips, source revision and limitations rather than treating a filtered rerun as a passing full suite.",
      "evidence": "docs/internal/_archive/verification/source-proof-originals/onb-03-resume.verification.snapshot.txt",
      "id": "check-4",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Reconcile the first-npm-release work blocker and shared verification record only from actual new evidence; leave broader non-guard damaged-setup reconstruction outside this slice.",
      "evidence": "docs/internal/_archive/verification/source-proof-originals/onb-03-resume.verification.snapshot.txt",
      "id": "check-5",
      "required": true,
      "state": "passed"
    }
  ],
  "evidence": [
    "docs/internal/_archive/verification/source-proof-originals/onb-03-resume.verification.snapshot.txt",
    "docs/internal/_archive/verification/source-proof-originals/continued-platforms.verification.snapshot.txt"
  ],
  "packetId": "release-onboarding",
  "result": "Reproduced current guard-init timeout class under measured load; corrected repeated Git observations while preserving fresh effect boundaries, guards and original45s assertions. Selected validated local file-worker budget and final rebuilt Windows/Linux suites pass. Historical mixed-suite scheduling remains unrecoverable and explicitly bounded; no host/release acceptance inferred.",
  "review": {
    "source": "docs/internal/_archive/verification/source-proof-originals/onb-03-resume.verification.snapshot.txt",
    "state": "passed"
  },
  "schemaVersion": 1,
  "sliceId": "onb-03",
  "sourceHashes": {
    "docs/internal/_archive/verification/source-proof-originals/continued-platforms.verification.snapshot.txt": "5bbd834fb50be5a1efb582c8839d968e76a325f0bf71ff78ff698fa47ea31955",
    "docs/internal/_archive/verification/source-proof-originals/onb-03-resume.verification.snapshot.txt": "57d3f54fb261f8363afc5133645e170a635e861e0b96799f6d22c9f13aba83f9"
  },
  "status": "complete",
  "referenceHistory": [
    {
      "kind": "archive-reference-rebase",
      "packetId": "release-onboarding",
      "changes": [
        {
          "from": {
            "path": "docs/internal/product/capabilities/skill/guided-workflows/execution/release-onboarding/onb-03-resume.verification.md",
            "sha256": "57d3f54fb261f8363afc5133645e170a635e861e0b96799f6d22c9f13aba83f9"
          },
          "to": {
            "path": "docs/internal/_archive/verification/source-proof-originals/onb-03-resume.verification.snapshot.txt",
            "sha256": "57d3f54fb261f8363afc5133645e170a635e861e0b96799f6d22c9f13aba83f9"
          }
        },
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
  ]
}
-->
