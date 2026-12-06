# Prepare the artifact and publication preflight procedure

<!-- mdcomposer:meta
title: "Prepare the artifact and publication preflight procedure: Execution slice"
kind: execution-slice
state: complete
audience: internal
owner: "repository-maintainer"
updated: 2026-11-30
-->

Mode: STRICT MODE only after separate EXECUTE authorization. Source branch: docs/workflow-ideas-research, HEAD b6abbd6 plus uncommitted working-tree inputs.

## Scope and authority

For NPM-08/NPM-10, document and locally verify the repeatable candidate inventory, package/dependency/license/provenance checks and authenticated publication preflight. Inspect current package.json/files/bin/library exports, scripts/build.tool.mjs, package.test.ts, CI and dependency-snapshots.contract.md. Keep package version/tag, declared Node/OS/host support, build snapshot versus released mdcomposer and publication method as explicit decisions. This slice prepares procedures and isolated fixtures; it does not publish, change remote tags, select unsupported hosts or infer npm organization access.

This is a planned slice selected from draft source designs. No accepted-review evidence, merged prerequisite or implementation result is inferred.

## Execution readiness

PREPARATION ONLY: inventory current artifact/procedure and record open inputs. Actual version/support/dependency/access facts must be selected/proven before later candidate or publication steps; this slice grants no external write.

See [coordination and external gates](<../../../../../../product/capabilities/skill/guided-workflows/execution/first-npm-release/first-npm-release.execution-plan.md>). Packet read reports local dependency eligibility, not a semantic approval.

## Contract to preserve

Preserve accepted repository instructions, configuration/baseline pins, templates, source/capture identities and existing guard/refusal/recovery behavior. Keep the complete catalog-derived skill/runtime contract. No Git, external tracker, real host replacement or publication authority is created by PLAN.

## Coherent endpoint

A concrete repository-owned candidate/preflight procedure identifies required inputs, exact tarball manifest/digest, dependency/notices review, read-only access checks, supported installation paths and missing-choice/refusal results. Source-only evidence remains distinct from registry/host evidence, and the procedure is usable without any future feature repair.

## Dependencies and integration

No local dependency. Additional semantic gates still apply.

External planned predecessors must be qualified through the named gate with actual canonical results, integrated revision and evidence hashes; do not fabricate completed prerequisiteEvidence. Serialize edits to shared CLI/tests/public interface owners with the integration owner.

## Steps and selected verification

Establish the selected baseline and reproduce any relevant defect, deliver the endpoint within its owning surfaces, then run and review the checks below. A required safety property ships with its implementation endpoint; later assurance is not a deferred repair.

1. Inspect a locally packed artifact and compare actual files/runtime/notices against the allowlist and export catalog; no private cache/test sources, sibling checkout or unavailable runtime build snapshot may be required.

2. Exercise isolated global and intentional local install smoke checks for currently implemented commands and record their exact artifact/source identity. Do not certify future installer/init behavior here.

3. Record unresolved version/stability/channel, support matrix, dependency arrangement and publishing access/method with actual source. Draft recommendations and environment credentials are not accepted proof.

4. Document dry-run/preflight/refusal and interrupted/ambiguous-publication handling; record the need for explicit future external-action authority. Do not run publication or tag-changing commands.

## Source designs

- [npm-release.design.md](<../../../../../../product/contracts/distribution/npm-release.design.md>); SHA-256: 87f6329a538ee6669ce7c548eac7a4979b798f6463ef7b163fcceec81a0144fc
- [first-npm-release.requirements.md](<../../../../../../product/contracts/framework/first-npm-release.requirements.md>); SHA-256: 8449b99c8145eb2300c82d766253901d39a76a256c4fd1a6f7c01ce802e6591b
- [first-npm-release.test-plan.md](<../../../../../../product/contracts/framework/first-npm-release.test-plan.md>); SHA-256: 852fac17d8ccfe18340230f9c1900ca2766c34edb30d1c935207ee61a665179d

## Result and handoff

PLANNED. Implementation has not started in this PLAN task; required checks are unavailable and evidence is empty. Record actual sources/results/checks/review through supported packet update operations when execution is authorized. Capability work remains the initiative-state owner.

<!-- stavel:execution
{
  "checks": [
    {
      "description": "Inspect a locally packed artifact and compare actual files/runtime/notices against the allowlist and export catalog; no private cache/test sources, sibling checkout or unavailable runtime build snapshot may be required.",
      "evidence": "docs/internal/_archive/product/contracts/distribution/execution/first-npm-release-validation/rel-01.verification.md",
      "id": "check-1",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Exercise isolated global and intentional local install smoke checks for currently implemented commands and record their exact artifact/source identity. Do not certify future installer/init behavior here.",
      "evidence": "docs/internal/_archive/product/contracts/distribution/execution/first-npm-release-validation/rel-01.verification.md",
      "id": "check-2",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Record unresolved version/stability/channel, support matrix, dependency arrangement and publishing access/method with actual source. Draft recommendations and environment credentials are not accepted proof.",
      "evidence": "docs/internal/_archive/product/contracts/distribution/execution/first-npm-release-validation/rel-01.verification.md",
      "id": "check-3",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Document dry-run/preflight/refusal and interrupted/ambiguous-publication handling; record the need for explicit future external-action authority. Do not run publication or tag-changing commands.",
      "evidence": "docs/internal/_archive/product/contracts/distribution/execution/first-npm-release-validation/rel-01.verification.md",
      "id": "check-4",
      "required": true,
      "state": "passed"
    }
  ],
  "evidence": [
    "docs/internal/_archive/product/contracts/distribution/execution/first-npm-release-validation/rel-01.verification.md",
    "docs/internal/_archive/product/contracts/distribution/execution/first-npm-release-validation/rel-01.runbook.md",
    "docs/internal/_archive/product/contracts/distribution/execution/first-npm-release-validation/rel-01.artifact-inventory.json"
  ],
  "packetId": "first-npm-release-validation",
  "referenceHistory": [
    {
      "changes": [
        {
          "from": {
            "path": "docs/internal/product/contracts/distribution/execution/first-npm-release-validation/rel-01.artifact-inventory.json",
            "sha256": "58b58b640da94e736bbd954ae0f619459f503f0879284b78618f825d71ab7b21"
          },
          "to": {
            "path": "docs/internal/_archive/product/contracts/distribution/execution/first-npm-release-validation/rel-01.artifact-inventory.json",
            "sha256": "58b58b640da94e736bbd954ae0f619459f503f0879284b78618f825d71ab7b21"
          }
        },
        {
          "from": {
            "path": "docs/internal/product/contracts/distribution/execution/first-npm-release-validation/rel-01.runbook.md",
            "sha256": "692655312af07fc60373eff32327b4a50f79836c2babe3300ec4305ebd3f7c3c"
          },
          "to": {
            "path": "docs/internal/_archive/product/contracts/distribution/execution/first-npm-release-validation/rel-01.runbook.md",
            "sha256": "08c4eabae76a74f5d9972cb7445eb6d3dee93e404c7a6774770ac3f65f4b1f25"
          }
        },
        {
          "from": {
            "path": "docs/internal/product/contracts/distribution/execution/first-npm-release-validation/rel-01.verification.md",
            "sha256": "172e41998f7b5677642633137f439462154819888fd7b45af086e94975de0e3e"
          },
          "to": {
            "path": "docs/internal/_archive/product/contracts/distribution/execution/first-npm-release-validation/rel-01.verification.md",
            "sha256": "151d3e62237bbde58fe631b3c1c31071d6d8cbf3409cbe949642fbb16663f859"
          }
        }
      ],
      "kind": "archive-reference-rebase",
      "packetId": "first-npm-release-validation"
    }
  ],
  "result": "Prepared reviewed artifact/publication preflight and exact provisional tarball inventory. Nineteen isolated process checks passed with expected refusal; unresolved version/support/dependency/access remain explicit. No publication or final candidate acceptance.",
  "review": {
    "source": "docs/internal/_archive/product/contracts/distribution/execution/first-npm-release-validation/rel-01.verification.md",
    "state": "passed"
  },
  "schemaVersion": 1,
  "sliceId": "rel-01",
  "sourceHashes": {
    "docs/internal/_archive/product/contracts/distribution/execution/first-npm-release-validation/rel-01.artifact-inventory.json": "58b58b640da94e736bbd954ae0f619459f503f0879284b78618f825d71ab7b21",
    "docs/internal/_archive/product/contracts/distribution/execution/first-npm-release-validation/rel-01.runbook.md": "08c4eabae76a74f5d9972cb7445eb6d3dee93e404c7a6774770ac3f65f4b1f25",
    "docs/internal/_archive/product/contracts/distribution/execution/first-npm-release-validation/rel-01.verification.md": "151d3e62237bbde58fe631b3c1c31071d6d8cbf3409cbe949642fbb16663f859"
  },
  "status": "complete"
}
-->
