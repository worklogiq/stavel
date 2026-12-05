# Perform separately authorized publication and clean registry verification

<!-- mdcomposer:meta
title: "Perform separately authorized publication and clean registry verification: Execution slice"
kind: execution-slice
state: draft
audience: internal
owner: "repository-maintainer"
updated: 2026-11-30
-->

Mode: STRICT MODE only after separate EXECUTE authorization. Source branch: docs/workflow-ideas-research, HEAD b6abbd6 plus uncommitted working-tree inputs.

## Scope and authority

After rel-03, require a new concrete user publication instruction covering the reviewed version/tag/artifact and authenticated scope. Only then perform that exact publication and verify npm registry content plus clean explicit-version installs. If publication or network state is ambiguous, inspect registry state before retrying and preserve evidence; do not overwrite version bytes, move tags, unpublish or publish a correction automatically.

This is a planned slice selected from draft source designs. No accepted-review evidence, merged prerequisite or implementation result is inferred.

## Execution readiness

SEPARATE AUTHORITY REQUIRED: even after rel-03 acceptance, require a concrete future user instruction covering scope/version/tag/artifact and authenticated publishing. No prior PLAN, source commit or generic permission supplies this authority.

See [coordination and external gates](<../../../../capabilities/skill/guided-workflows/execution/first-npm-release/first-npm-release.execution-plan.md>). Packet read reports local dependency eligibility, not a semantic approval.

## Contract to preserve

Preserve accepted repository instructions, configuration/baseline pins, templates, source/capture identities and existing guard/refusal/recovery behavior. Keep the complete catalog-derived skill/runtime contract. No Git, external tracker, real host replacement or publication authority is created by PLAN.

## Coherent endpoint

With actual separate publication authority, the intended public version/artifact is available from the registry and clean global/local installations reproduce the accepted CLI/complete-skill/init/status experience. Otherwise this slice remains planned as an authorization-bound handoff. Source delivery or completion of this PLAN never authorizes an external write.

## Dependencies and integration

[rel-03](<rel-03.execution-slice.md>)

External planned predecessors must be qualified through the named gate with actual canonical results, integrated revision and evidence hashes; do not fabricate completed prerequisiteEvidence. Serialize edits to shared CLI/tests/public interface owners with the integration owner.

## Steps and selected verification

Establish the selected baseline and reproduce any relevant defect, deliver the endpoint within its owning surfaces, then run and review the checks below. A required safety property ships with its implementation endpoint; later assurance is not a deferred repair.

1. Require explicit current publication source plus exact scope/version/tag/candidate digest and access method. Missing authority is an unsatisfied execution gate, not permission inferred from prior planning or generic commit instructions.

2. Bind what is actually published to the accepted candidate; if CI rebuilds, compare bytes/provenance and verify any differences rather than assuming equivalence.

3. Inspect registry version/manifest/tarball and perform clean explicit-version global/local installations with documented CLI and selected host skill scenarios; retain command/exits and digests.

4. Record publication/post-publish verification failures honestly; any corrective version, tag move, deprecation or rollback requires its own authorized decision. Reconcile owner work/release docs only after actual evidence.

## Source designs

- [npm-release.design.md](<../../npm-release.design.md>); SHA-256: 87f6329a538ee6669ce7c548eac7a4979b798f6463ef7b163fcceec81a0144fc
- [first-npm-release.requirements.md](<../../../framework/first-npm-release.requirements.md>); SHA-256: 8449b99c8145eb2300c82d766253901d39a76a256c4fd1a6f7c01ce802e6591b
- [first-npm-release.test-plan.md](<../../../framework/first-npm-release.test-plan.md>); SHA-256: 852fac17d8ccfe18340230f9c1900ca2766c34edb30d1c935207ee61a665179d

## Result and handoff

The canonical execution block below records current state, qualified checks and unavailable gates. Capability work remains the initiative-state owner. Passed subchecks do not imply slice closure or authorize publication.

<!-- stavel:execution
{
  "checks": [
    {
      "description": "Require explicit current publication source plus exact scope/version/tag/candidate digest and access method. Missing authority is an unsatisfied execution gate, not permission inferred from prior planning or generic commit instructions.",
      "evidence": "docs/internal/product/contracts/distribution/scoped-package-name.decision.md",
      "id": "check-1",
      "required": true,
      "state": "unavailable"
    },
    {
      "description": "Bind what is actually published to the accepted candidate; if CI rebuilds, compare bytes/provenance and verify any differences rather than assuming equivalence.",
      "evidence": "Bind what is actually published to the accepted candidate; if CI rebuilds, compare bytes/provenance and verify any differences rather than assuming equivalence.",
      "id": "check-2",
      "required": true,
      "state": "unavailable"
    },
    {
      "description": "Inspect registry version/manifest/tarball and perform clean explicit-version global/local installations with documented CLI and selected host skill scenarios; retain command/exits and digests.",
      "evidence": "Inspect registry version/manifest/tarball and perform clean explicit-version global/local installations with documented CLI and selected host skill scenarios; retain command/exits and digests.",
      "id": "check-3",
      "required": true,
      "state": "unavailable"
    },
    {
      "description": "Record publication/post-publish verification failures honestly; any corrective version, tag move, deprecation or rollback requires its own authorized decision. Reconcile owner work/release docs only after actual evidence.",
      "evidence": "docs/internal/product/contracts/distribution/release-0-2-0-unscoped-candidate.verification.md",
      "id": "check-4",
      "required": true,
      "state": "passed"
    },
    {
      "description": "Qualify and hash-bind the restored @worklogiq/stavel candidate before publication; unscoped archive and its historical passing checks cannot substitute for the selected package identity.",
      "evidence": "docs/internal/product/contracts/distribution/scoped-package-name.decision.md",
      "id": "restored-scoped-candidate",
      "required": true,
      "state": "unavailable"
    }
  ],
  "evidence": [
    "docs/internal/product/capabilities/skill/guided-workflows/open-work-vibe.verification.md",
    "docs/internal/product/capabilities/cli/initialization/vibe-candidate.verification.md",
    "docs/internal/product/contracts/distribution/release-0-2-0-candidate.verification.md",
    "docs/internal/product/contracts/distribution/release-0-2-0-inputs.decision.md",
    "docs/internal/product/contracts/distribution/release-0-2-0-unscoped-candidate.verification.md",
    "docs/internal/product/contracts/distribution/unscoped-package-name.decision.md",
    "docs/internal/product/contracts/distribution/scoped-package-name.decision.md"
  ],
  "packetId": "first-npm-release-validation",
  "result": "Owner restored @worklogiq/stavel and canceled the unscoped migration/deprecation plan. The recorded unscoped rejection is preserved history. Qualify the restored exact scoped candidate before the remaining authorized publication/registry checks; no publication or registry mutation is claimed by this restoration.",
  "review": {
    "source": "docs/internal/product/contracts/distribution/scoped-package-name.decision.md",
    "state": "passed"
  },
  "schemaVersion": 1,
  "sliceId": "rel-04",
  "status": "in-progress"
}
-->
